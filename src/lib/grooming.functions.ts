import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const serviceType = z.enum(["bath", "haircut", "nail_trim", "ear_clean", "full_grooming", "other"]);
const status = z.enum(["booked", "in_progress", "completed", "cancelled"]);

const input = z.object({
  pet_id: z.string().uuid(),
  owner_id: z.string().uuid(),
  scheduled_date: z.string().min(1),
  scheduled_time: z.string().nullish().or(z.literal("")),
  status: status.default("booked"),
  notes: z.string().nullish().or(z.literal("")),
  items: z.array(z.object({
    service_type: serviceType,
    price: z.coerce.number(),
  })).min(1),
});

export const listGrooming = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("grooming_services")
      .select("*, pets(name), owners(name, phone), grooming_service_items(id, service_type, price)")
      .order("scheduled_date", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  });

export const createGrooming = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data, context }) => {
    const total = data.items.reduce((s, i) => s + i.price, 0);
    const { data: g, error } = await context.supabase.from("grooming_services").insert({
      pet_id: data.pet_id, owner_id: data.owner_id,
      scheduled_date: data.scheduled_date,
      scheduled_time: data.scheduled_time || null,
      status: data.status, notes: data.notes || null,
      total_amount: total,
    }).select().single();
    if (error) throw new Error(error.message);
    const { error: e2 } = await context.supabase.from("grooming_service_items").insert(
      data.items.map((i) => ({ grooming_service_id: g.id, service_type: i.service_type, price: i.price }))
    );
    if (e2) throw new Error(e2.message);
    return { ok: true };
  });

export const updateGroomingStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), status }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("grooming_services").update({ status: data.status }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteGrooming = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("grooming_services").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
