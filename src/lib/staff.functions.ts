import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const input = z.object({
  name: z.string().min(1),
  staff_role: z.string().min(1),
  phone: z.string().nullish().or(z.literal("")),
  email: z.string().nullish().or(z.literal("")),
  specialization: z.string().nullish().or(z.literal("")),
  joining_date: z.string().nullish().or(z.literal("")),
  salary: z.coerce.number().nullish(),
  is_active: z.boolean().default(true),
});

const norm = (d: z.infer<typeof input>) => ({
  name: d.name,
  staff_role: d.staff_role,
  phone: d.phone || null,
  email: d.email || null,
  specialization: d.specialization || null,
  joining_date: d.joining_date || null,
  salary: d.salary ?? null,
  is_active: d.is_active,
});

export const listStaff = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("staff").select("*").order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  });

export const createStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("staff").insert(norm(data));
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.extend({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { id, ...rest } = data;
    const { error } = await context.supabase.from("staff").update(norm(rest)).eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("staff").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
