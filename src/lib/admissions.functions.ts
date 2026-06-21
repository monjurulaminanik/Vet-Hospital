import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const status = z.enum(["admitted", "discharged", "transferred", "deceased"]);

const input = z.object({
  pet_id: z.string().uuid(),
  owner_id: z.string().uuid(),
  assigned_doctor_id: z.string().uuid().nullish().or(z.literal("")),
  cage_no: z.string().nullish().or(z.literal("")),
  admission_date: z.string().min(1),
  reason: z.string().nullish().or(z.literal("")),
  status: status.default("admitted"),
  discharge_date: z.string().nullish().or(z.literal("")),
  discharge_summary: z.string().nullish().or(z.literal("")),
});

const norm = (d: z.infer<typeof input>) => ({
  pet_id: d.pet_id, owner_id: d.owner_id,
  assigned_doctor_id: d.assigned_doctor_id || null,
  cage_no: d.cage_no || null,
  admission_date: d.admission_date,
  reason: d.reason || null,
  status: d.status,
  discharge_date: d.discharge_date || null,
  discharge_summary: d.discharge_summary || null,
});

export const listAdmissions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("admissions").select("*, pets(name, species), owners(name, phone)")
      .order("admission_date", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  });

export const createAdmission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("admissions").insert(norm(data));
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateAdmission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.extend({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { id, ...rest } = data;
    const { error } = await context.supabase.from("admissions").update(norm(rest)).eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteAdmission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("admissions").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const logInput = z.object({
  admission_id: z.string().uuid(),
  log_date: z.string().min(1),
  weight: z.coerce.number().nullish(),
  temperature: z.coerce.number().nullish(),
  condition: z.string().nullish().or(z.literal("")),
  treatment: z.string().nullish().or(z.literal("")),
  feeding: z.string().nullish().or(z.literal("")),
  notes: z.string().nullish().or(z.literal("")),
});

export const listDailyLogs = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ admission_id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("admission_daily_logs").select("*").eq("admission_id", data.admission_id)
      .order("log_date", { ascending: false });
    if (error) throw new Error(error.message);
    return rows;
  });

export const addDailyLog = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => logInput.parse(d))
  .handler(async ({ data, context }) => {
    const { data: staff } = await context.supabase.from("staff").select("id").eq("user_id", context.userId).maybeSingle();
    const { error } = await context.supabase.from("admission_daily_logs").insert({
      admission_id: data.admission_id, log_date: data.log_date,
      weight: data.weight ?? null, temperature: data.temperature ?? null,
      condition: data.condition || null, treatment: data.treatment || null,
      feeding: data.feeding || null, notes: data.notes || null,
      logged_by: staff?.id ?? null,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Discharge + auto-invoice
const dischargeInput = z.object({
  id: z.string().uuid(),
  discharge_date: z.string().min(1),
  discharge_summary: z.string().nullish().or(z.literal("")),
  items: z.array(z.object({
    description: z.string().min(1),
    qty: z.coerce.number().min(1),
    unit_price: z.coerce.number(),
    discount: z.coerce.number().default(0),
  })).default([]),
});

export const dischargeAdmission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => dischargeInput.parse(d))
  .handler(async ({ data, context }) => {
    const { data: adm, error: e0 } = await context.supabase
      .from("admissions").select("pet_id, owner_id").eq("id", data.id).single();
    if (e0) throw new Error(e0.message);

    let invoiceId: string | null = null;
    if (data.items.length > 0) {
      const items = data.items.map((i) => ({
        ...i, subtotal: i.qty * i.unit_price - (i.discount || 0),
      }));
      const subtotal = items.reduce((s, i) => s + i.subtotal, 0);
      const { data: inv, error: ei } = await context.supabase.from("invoices").insert({
        source_type: "admission", source_id: data.id,
        pet_id: adm.pet_id, owner_id: adm.owner_id,
        subtotal, discount_total: 0, tax: 0,
        grand_total: subtotal, paid_amount: 0, due_amount: subtotal,
        payment_status: "due",
      }).select().single();
      if (ei) throw new Error(ei.message);
      invoiceId = inv.id;
      const { error: eit } = await context.supabase.from("invoice_items").insert(
        items.map((i) => ({ invoice_id: inv.id, ...i }))
      );
      if (eit) throw new Error(eit.message);
    }

    const { error } = await context.supabase.from("admissions").update({
      status: "discharged",
      discharge_date: data.discharge_date,
      discharge_summary: data.discharge_summary || null,
      invoice_id: invoiceId,
    }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true, invoice_id: invoiceId };
  });
