import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const paymentMethod = z.enum(["cash", "card", "bkash", "nagad", "credit"]);

const input = z.object({
  customer_id: z.string().uuid().nullish().or(z.literal("")),
  payment_method: paymentMethod,
  discount: z.coerce.number().default(0),
  items: z.array(z.object({
    inventory_id: z.string().uuid().nullish().or(z.literal("")),
    product_name: z.string().min(1),
    qty: z.coerce.number().min(1),
    unit_price: z.coerce.number(),
    discount: z.coerce.number().default(0),
  })).min(1),
});

export const listSales = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("pos_sales")
      .select("*, owners(name, phone), pos_sale_items(id, product_name, qty, unit_price, subtotal)")
      .order("sale_date", { ascending: false }).limit(100);
    if (error) throw new Error(error.message);
    return data;
  });

export const createSale = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data, context }) => {
    const { data: staff } = await context.supabase.from("staff").select("id").eq("user_id", context.userId).maybeSingle();
    const itemsWithSubtotal = data.items.map((i) => ({
      ...i, subtotal: i.qty * i.unit_price - (i.discount || 0),
    }));
    const total = itemsWithSubtotal.reduce((s, i) => s + i.subtotal, 0) - (data.discount || 0);
    const { data: sale, error } = await context.supabase.from("pos_sales").insert({
      customer_id: data.customer_id || null,
      payment_method: data.payment_method,
      discount: data.discount,
      total_amount: total,
      paid_amount: total,
      sold_by: staff?.id ?? null,
    }).select().single();
    if (error) throw new Error(error.message);
    const { error: e2 } = await context.supabase.from("pos_sale_items").insert(
      itemsWithSubtotal.map((i) => ({
        pos_sale_id: sale.id,
        inventory_id: i.inventory_id || null,
        product_name: i.product_name,
        qty: i.qty, unit_price: i.unit_price,
        discount: i.discount, subtotal: i.subtotal,
      }))
    );
    if (e2) throw new Error(e2.message);
    // decrement stock
    for (const i of itemsWithSubtotal) {
      if (i.inventory_id) {
        const { data: inv } = await context.supabase.from("inventory").select("stock_qty").eq("id", i.inventory_id).single();
        if (inv) {
          await context.supabase.from("inventory").update({ stock_qty: Number(inv.stock_qty) - i.qty }).eq("id", i.inventory_id);
        }
      }
    }
    return { ok: true, id: sale.id };
  });

export const deleteSale = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: items } = await context.supabase.from("pos_sale_items").select("inventory_id, qty").eq("pos_sale_id", data.id);
    for (const i of items ?? []) {
      if (i.inventory_id) {
        const { data: inv } = await context.supabase.from("inventory").select("stock_qty").eq("id", i.inventory_id).single();
        if (inv) await context.supabase.from("inventory").update({ stock_qty: Number(inv.stock_qty) + Number(i.qty) }).eq("id", i.inventory_id);
      }
    }
    await context.supabase.from("pos_sale_items").delete().eq("pos_sale_id", data.id);
    const { error } = await context.supabase.from("pos_sales").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
