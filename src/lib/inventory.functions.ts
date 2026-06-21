import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const type = z.enum(["medicine", "grooming_product", "pet_food", "accessory", "surgical_supply"]);
const unit = z.enum(["piece", "ml", "mg", "kg", "strip"]);

const input = z.object({
  name: z.string().min(1),
  type,
  unit,
  sku: z.string().nullish().or(z.literal("")),
  category: z.string().nullish().or(z.literal("")),
  brand: z.string().nullish().or(z.literal("")),
  purchase_price: z.coerce.number().default(0),
  selling_price: z.coerce.number().default(0),
  stock_qty: z.coerce.number().default(0),
  reorder_level: z.coerce.number().default(0),
  expiry_date: z.string().nullish().or(z.literal("")),
  batch_no: z.string().nullish().or(z.literal("")),
  supplier: z.string().nullish().or(z.literal("")),
});

const norm = (d: z.infer<typeof input>) => ({
  name: d.name, type: d.type, unit: d.unit,
  sku: d.sku || null, category: d.category || null, brand: d.brand || null,
  purchase_price: d.purchase_price, selling_price: d.selling_price,
  stock_qty: d.stock_qty, reorder_level: d.reorder_level,
  expiry_date: d.expiry_date || null, batch_no: d.batch_no || null, supplier: d.supplier || null,
});

export const listInventory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("inventory").select("*").order("name");
    if (error) throw new Error(error.message);
    return data;
  });

export const createInventory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("inventory").insert(norm(data));
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateInventory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.extend({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { id, ...rest } = data;
    const { error } = await context.supabase.from("inventory").update(norm(rest)).eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteInventory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("inventory").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
