import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const ownerInput = z.object({
  name: z.string().min(1),
  phone: z.string().min(1),
  email: z.string().email().nullish().or(z.literal("")),
  address: z.string().nullish().or(z.literal("")),
  nid: z.string().nullish().or(z.literal("")),
});

export const listOwners = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("owners")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  });

export const createOwner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => ownerInput.parse(d))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("owners")
      .insert({
        name: data.name,
        phone: data.phone,
        email: data.email || null,
        address: data.address || null,
        nid: data.nid || null,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const updateOwner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => ownerInput.extend({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { id, ...rest } = data;
    const { data: row, error } = await context.supabase
      .from("owners")
      .update({
        name: rest.name,
        phone: rest.phone,
        email: rest.email || null,
        address: rest.address || null,
        nid: rest.nid || null,
      })
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const deleteOwner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("owners").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getOwnerProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const [owner, pets, invoices] = await Promise.all([
      context.supabase.from("owners").select("*").eq("id", data.id).single(),
      context.supabase.from("pets").select("*").eq("owner_id", data.id).order("created_at", { ascending: false }),
      context.supabase.from("invoices").select("id, invoice_no, created_at, grand_total, due_amount, payment_status, source_type").eq("owner_id", data.id).order("created_at", { ascending: false }).limit(50),
    ]);
    if (owner.error) throw new Error(owner.error.message);
    return { owner: owner.data, pets: pets.data ?? [], invoices: invoices.data ?? [] };
  });
