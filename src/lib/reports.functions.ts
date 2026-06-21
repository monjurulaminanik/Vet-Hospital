import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const range = z.object({
  from: z.string(),
  to: z.string(),
});

export const getRevenueReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => range.parse(d))
  .handler(async ({ data, context }) => {
    const s = context.supabase;
    const [invoices, sales] = await Promise.all([
      s.from("invoices")
        .select("id, invoice_no, created_at, grand_total, paid_amount, due_amount, payment_status")
        .gte("created_at", `${data.from}T00:00:00Z`)
        .lte("created_at", `${data.to}T23:59:59Z`),
      s.from("pos_sales")
        .select("id, created_at, total_amount")
        .gte("created_at", `${data.from}T00:00:00Z`)
        .lte("created_at", `${data.to}T23:59:59Z`),
    ]);

    const invList = invoices.data ?? [];
    const salesList = sales.data ?? [];

    const byDay = new Map<string, { day: string; invoice: number; pos: number }>();
    for (const i of invList) {
      const d = i.created_at.slice(0, 10);
      const r = byDay.get(d) ?? { day: d, invoice: 0, pos: 0 };
      r.invoice += Number(i.grand_total || 0);
      byDay.set(d, r);
    }
    for (const i of salesList) {
      const d = i.created_at.slice(0, 10);
      const r = byDay.get(d) ?? { day: d, invoice: 0, pos: 0 };
      r.pos += Number(i.total_amount || 0);
      byDay.set(d, r);
    }
    const daily = [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));

    const invoiceTotal = invList.reduce((s, i) => s + Number(i.grand_total || 0), 0);
    const paidTotal = invList.reduce((s, i) => s + Number(i.paid_amount || 0), 0);
    const dueTotal = invList.reduce((s, i) => s + Number(i.due_amount || 0), 0);
    const posTotal = salesList.reduce((s, i) => s + Number(i.total_amount || 0), 0);

    return {
      invoiceCount: invList.length,
      salesCount: salesList.length,
      invoiceTotal,
      paidTotal,
      dueTotal,
      posTotal,
      grandTotal: invoiceTotal + posTotal,
      daily,
    };
  });

export const getInventoryReport = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("inventory")
      .select("id, name, category, stock_qty, reorder_level, selling_price, purchase_price, expiry_date");
    if (error) throw new Error(error.message);
    const items = data ?? [];
    const low = items.filter((i) => Number(i.stock_qty) <= Number(i.reorder_level));
    const today = new Date().toISOString().slice(0, 10);
    const soon = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const expiring = items.filter((i) => i.expiry_date && i.expiry_date >= today && i.expiry_date <= soon);
    const totalValue = items.reduce((s, i) => s + Number(i.stock_qty) * Number(i.selling_price || 0), 0);
    return { items, low, expiring, totalValue };
  });

export const getActivityReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => range.parse(d))
  .handler(async ({ data, context }) => {
    const s = context.supabase;
    const [appts, consults, vacc, surg, admits, labs, presc] = await Promise.all([
      s.from("appointments").select("id", { count: "exact", head: true }).gte("date", data.from).lte("date", data.to),
      s.from("consultations").select("id", { count: "exact", head: true }).gte("visit_date", data.from).lte("visit_date", data.to),
      s.from("vaccinations").select("id", { count: "exact", head: true }).gte("given_date", data.from).lte("given_date", data.to),
      s.from("surgeries").select("id", { count: "exact", head: true }).gte("scheduled_date", data.from).lte("scheduled_date", data.to),
      s.from("admissions").select("id", { count: "exact", head: true }).gte("admission_date", data.from).lte("admission_date", data.to),
      s.from("lab_orders").select("id", { count: "exact", head: true }).gte("created_at", `${data.from}T00:00:00Z`).lte("created_at", `${data.to}T23:59:59Z`),
      s.from("prescriptions").select("id", { count: "exact", head: true }).gte("date", data.from).lte("date", data.to),
    ]);
    return {
      appointments: appts.count ?? 0,
      consultations: consults.count ?? 0,
      vaccinations: vacc.count ?? 0,
      surgeries: surg.count ?? 0,
      admissions: admits.count ?? 0,
      labOrders: labs.count ?? 0,
      prescriptions: presc.count ?? 0,
    };
  });
