import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const paymentMethod = z.enum(["cash", "card", "bkash", "nagad", "credit"]);
const paymentStatus = z.enum(["paid", "partial", "due"]);
const sourceType = z.enum(["consultation", "surgery", "vaccination", "lab", "admission", "grooming", "pos"]);

const input = z.object({
  source_type: sourceType,
  source_id: z.string().uuid().nullish().or(z.literal("")),
  pet_id: z.string().uuid().nullish().or(z.literal("")),
  owner_id: z.string().uuid().nullish().or(z.literal("")),
  discount_total: z.coerce.number().default(0),
  tax: z.coerce.number().default(0),
  payment_method: paymentMethod.nullish(),
  payment_status: paymentStatus.default("due"),
  paid_amount: z.coerce.number().default(0),
  items: z.array(z.object({
    description: z.string().min(1),
    qty: z.coerce.number().min(1),
    unit_price: z.coerce.number(),
    discount: z.coerce.number().default(0),
  })).min(1),
});

export const listInvoices = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("invoices")
      .select("*, owners(name, phone), pets(name)")
      .order("created_at", { ascending: false }).limit(200);
    if (error) throw new Error(error.message);
    return data;
  });

export const getInvoice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: inv, error } = await context.supabase
      .from("invoices")
      .select("*, owners(name, phone, address), pets(name, species), invoice_items(*)")
      .eq("id", data.id).single();
    if (error) throw new Error(error.message);
    return inv;
  });

export const createInvoice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data, context }) => {
    const items = data.items.map((i) => ({
      ...i, subtotal: i.qty * i.unit_price - (i.discount || 0),
    }));
    const subtotal = items.reduce((s, i) => s + i.subtotal, 0);
    const grand = subtotal - (data.discount_total || 0) + (data.tax || 0);
    const due = grand - (data.paid_amount || 0);
    const status = due <= 0 ? "paid" : data.paid_amount > 0 ? "partial" : "due";
    const { data: inv, error } = await context.supabase.from("invoices").insert({
      source_type: data.source_type,
      source_id: data.source_id || null,
      pet_id: data.pet_id || null,
      owner_id: data.owner_id || null,
      subtotal, discount_total: data.discount_total, tax: data.tax,
      grand_total: grand, paid_amount: data.paid_amount, due_amount: Math.max(0, due),
      payment_method: data.payment_method ?? null,
      payment_status: status,
      paid_at: status === "paid" ? new Date().toISOString() : null,
    }).select().single();
    if (error) throw new Error(error.message);
    const { error: e2 } = await context.supabase.from("invoice_items").insert(
      items.map((i) => ({ invoice_id: inv.id, ...i }))
    );
    if (e2) throw new Error(e2.message);
    return { ok: true, id: inv.id };
  });

export const recordPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    id: z.string().uuid(),
    amount: z.coerce.number().min(0),
    payment_method: paymentMethod,
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: inv, error: e1 } = await context.supabase.from("invoices").select("grand_total, paid_amount").eq("id", data.id).single();
    if (e1) throw new Error(e1.message);
    const newPaid = Number(inv.paid_amount) + data.amount;
    const due = Number(inv.grand_total) - newPaid;
    const status = due <= 0 ? "paid" : newPaid > 0 ? "partial" : "due";
    const { error } = await context.supabase.from("invoices").update({
      paid_amount: newPaid, due_amount: Math.max(0, due),
      payment_method: data.payment_method, payment_status: status,
      paid_at: status === "paid" ? new Date().toISOString() : null,
    }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteInvoice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await context.supabase.from("invoice_items").delete().eq("invoice_id", data.id);
    const { error } = await context.supabase.from("invoices").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
