import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getDashboardKpis = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const today = new Date().toISOString().slice(0, 10);
    const weekAhead = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().slice(0, 10);

    const [apptToday, admitted, invoicesToday, posSalesToday, inventory, pendingTests, vaccDue] = await Promise.all([
      context.supabase.from("appointments").select("id", { count: "exact", head: true }).eq("date", today),
      context.supabase.from("admissions").select("id", { count: "exact", head: true }).eq("status", "admitted"),
      context.supabase.from("invoices").select("grand_total").gte("created_at", `${today}T00:00:00Z`),
      context.supabase.from("pos_sales").select("total_amount").gte("created_at", `${today}T00:00:00Z`),
      context.supabase.from("inventory").select("id, name, stock_qty, reorder_level"),
      context.supabase.from("lab_order_tests").select("id", { count: "exact", head: true }).in("status", ["pending", "sample_collected", "processing"]),
      context.supabase.from("vaccinations").select("id, vaccine_name, next_due_date, pets(name)").gte("next_due_date", today).lte("next_due_date", weekAhead),
    ]);

    const invoiceTotal = (invoicesToday.data ?? []).reduce((s, i) => s + Number(i.grand_total || 0), 0);
    const posTotal = (posSalesToday.data ?? []).reduce((s, i) => s + Number(i.total_amount || 0), 0);
    const revenueToday = invoiceTotal + posTotal;
    const lowStock = (inventory.data ?? []).filter((i) => Number(i.stock_qty) <= Number(i.reorder_level));

    return {
      appointmentsToday: apptToday.count ?? 0,
      admittedCount: admitted.count ?? 0,
      revenueToday,
      lowStockCount: lowStock.length,
      lowStockItems: lowStock.slice(0, 5),
      pendingLabTests: pendingTests.count ?? 0,
      dueVaccines: vaccDue.data ?? [],
    };
  });
