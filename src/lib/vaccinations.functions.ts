import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const input = z.object({
  pet_id: z.string().uuid(),
  doctor_id: z.string().uuid().nullish().or(z.literal("")),
  vaccine_name: z.string().min(1),
  vaccine_type: z.string().nullish().or(z.literal("")),
  batch_no: z.string().nullish().or(z.literal("")),
  given_date: z.string().min(1),
  next_due_date: z.string().nullish().or(z.literal("")),
  notes: z.string().nullish().or(z.literal("")),
});

const norm = (d: z.infer<typeof input>) => ({
  pet_id: d.pet_id, doctor_id: d.doctor_id || null,
  vaccine_name: d.vaccine_name, vaccine_type: d.vaccine_type || null,
  batch_no: d.batch_no || null, given_date: d.given_date,
  next_due_date: d.next_due_date || null, notes: d.notes || null,
});

export const listVaccinations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("vaccinations").select("*, pets(name, owners(name, phone))")
      .order("given_date", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  });

export const createVaccination = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("vaccinations").insert(norm(data));
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateVaccination = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.extend({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { id, ...rest } = data;
    const { error } = await context.supabase.from("vaccinations").update(norm(rest)).eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteVaccination = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("vaccinations").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
