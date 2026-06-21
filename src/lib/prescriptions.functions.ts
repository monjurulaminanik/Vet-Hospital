import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const itemSchema = z.object({
  medicine_name: z.string().min(1),
  inventory_id: z.string().uuid().nullish().or(z.literal("")),
  dose: z.string().nullish().or(z.literal("")),
  frequency: z.string().nullish().or(z.literal("")),
  duration: z.string().nullish().or(z.literal("")),
  instructions: z.string().nullish().or(z.literal("")),
});

const input = z.object({
  pet_id: z.string().uuid(),
  consultation_id: z.string().uuid().nullish().or(z.literal("")),
  doctor_id: z.string().uuid().nullish().or(z.literal("")),
  date: z.string().min(1),
  notes: z.string().nullish().or(z.literal("")),
  items: z.array(itemSchema).min(1),
});

export const listPrescriptions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("prescriptions")
      .select("*, pets(name, owners(name)), prescription_items(*)")
      .order("date", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  });

export const createPrescription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data, context }) => {
    const { data: p, error } = await context.supabase.from("prescriptions").insert({
      pet_id: data.pet_id,
      consultation_id: data.consultation_id || null,
      doctor_id: data.doctor_id || null,
      date: data.date,
      notes: data.notes || null,
    }).select().single();
    if (error) throw new Error(error.message);
    const { error: e2 } = await context.supabase.from("prescription_items").insert(
      data.items.map((i) => ({
        prescription_id: p.id,
        medicine_name: i.medicine_name,
        inventory_id: i.inventory_id || null,
        dose: i.dose || null,
        frequency: i.frequency || null,
        duration: i.duration || null,
        instructions: i.instructions || null,
      }))
    );
    if (e2) throw new Error(e2.message);
    return { ok: true, id: p.id };
  });

export const updatePrescription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    id: z.string().uuid(),
    date: z.string().min(1),
    notes: z.string().nullish().or(z.literal("")),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("prescriptions").update({
      date: data.date, notes: data.notes || null,
    }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deletePrescription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("prescriptions").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
