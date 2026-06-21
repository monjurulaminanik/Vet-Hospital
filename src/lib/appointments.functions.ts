import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const type = z.enum(["consultation", "surgery", "vaccination", "followup"]);
const status = z.enum(["scheduled", "completed", "cancelled", "no_show"]);

const input = z.object({
  pet_id: z.string().uuid(),
  owner_id: z.string().uuid(),
  doctor_id: z.string().uuid().nullish().or(z.literal("")),
  type,
  date: z.string().min(1),
  time: z.string().nullish().or(z.literal("")),
  status: status.default("scheduled"),
  chief_complaint: z.string().nullish().or(z.literal("")),
  notes: z.string().nullish().or(z.literal("")),
});

const norm = (d: z.infer<typeof input>) => ({
  pet_id: d.pet_id, owner_id: d.owner_id,
  doctor_id: d.doctor_id || null,
  type: d.type, date: d.date, time: d.time || null,
  status: d.status, chief_complaint: d.chief_complaint || null, notes: d.notes || null,
});

export const listAppointments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("appointments")
      .select("*, pets(name, species), owners(name, phone)")
      .order("date", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  });

export const createAppointment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("appointments").insert(norm(data));
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateAppointment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.extend({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { id, ...rest } = data;
    const { error } = await context.supabase.from("appointments").update(norm(rest)).eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteAppointment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("appointments").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
