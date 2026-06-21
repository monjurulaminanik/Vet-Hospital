import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const status = z.enum(["scheduled", "in_progress", "completed", "cancelled"]);

const input = z.object({
  pet_id: z.string().uuid(),
  lead_surgeon_id: z.string().uuid().nullish().or(z.literal("")),
  surgery_type: z.string().min(1),
  scheduled_date: z.string().min(1),
  actual_date: z.string().nullish().or(z.literal("")),
  duration_min: z.coerce.number().nullish(),
  status: status.default("scheduled"),
  pre_op_notes: z.string().nullish().or(z.literal("")),
  post_op_notes: z.string().nullish().or(z.literal("")),
  anesthesia_type: z.string().nullish().or(z.literal("")),
  complications: z.string().nullish().or(z.literal("")),
});

const norm = (d: z.infer<typeof input>) => ({
  pet_id: d.pet_id,
  lead_surgeon_id: d.lead_surgeon_id || null,
  surgery_type: d.surgery_type,
  scheduled_date: d.scheduled_date,
  actual_date: d.actual_date || null,
  duration_min: d.duration_min ?? null,
  status: d.status,
  pre_op_notes: d.pre_op_notes || null,
  post_op_notes: d.post_op_notes || null,
  anesthesia_type: d.anesthesia_type || null,
  complications: d.complications || null,
});

export const listSurgeries = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("surgeries").select("*, pets(name, owners(name))")
      .order("scheduled_date", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  });

export const createSurgery = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("surgeries").insert(norm(data));
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateSurgery = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.extend({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { id, ...rest } = data;
    const { error } = await context.supabase.from("surgeries").update(norm(rest)).eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteSurgery = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("surgeries").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
