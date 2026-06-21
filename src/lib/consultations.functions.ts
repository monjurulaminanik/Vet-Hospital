import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const input = z.object({
  pet_id: z.string().uuid(),
  appointment_id: z.string().uuid().nullish().or(z.literal("")),
  doctor_id: z.string().uuid().nullish().or(z.literal("")),
  visit_date: z.string().min(1),
  weight: z.coerce.number().nullish(),
  temperature: z.coerce.number().nullish(),
  symptoms: z.array(z.string()).default([]),
  diagnosis: z.string().nullish().or(z.literal("")),
  clinical_notes: z.string().nullish().or(z.literal("")),
  follow_up_date: z.string().nullish().or(z.literal("")),
});

const norm = (d: z.infer<typeof input>) => ({
  pet_id: d.pet_id,
  appointment_id: d.appointment_id || null,
  doctor_id: d.doctor_id || null,
  visit_date: d.visit_date,
  weight: d.weight ?? null,
  temperature: d.temperature ?? null,
  symptoms: d.symptoms,
  diagnosis: d.diagnosis || null,
  clinical_notes: d.clinical_notes || null,
  follow_up_date: d.follow_up_date || null,
});

export const listConsultations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("consultations").select("*, pets(name, species, owners(name))")
      .order("visit_date", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  });

export const createConsultation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("consultations").insert(norm(data));
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateConsultation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.extend({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { id, ...rest } = data;
    const { error } = await context.supabase.from("consultations").update(norm(rest)).eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteConsultation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("consultations").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
