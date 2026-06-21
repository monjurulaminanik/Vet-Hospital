import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, BedDouble, Wallet, AlertTriangle, FlaskConical, Syringe } from "lucide-react";
import { getDashboardKpis } from "@/lib/dashboard.functions";
import { useRealtimeInvalidate } from "@/hooks/use-realtime";

export const Route = createFileRoute("/_authenticated/app/")({
  component: Dashboard,
});

function Stat({ icon: Icon, label, value, hint }: { icon: any; label: string; value: string | number; hint?: string }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="mt-2 text-2xl font-semibold">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </Card>
  );
}

function Dashboard() {
  const fn = useServerFn(getDashboardKpis);
  const { data } = useQuery({ queryKey: ["dashboard"], queryFn: () => fn() });
  useRealtimeInvalidate([
    { table: "appointments", keys: [["dashboard"]] },
    { table: "admissions", keys: [["dashboard"]] },
    { table: "invoices", keys: [["dashboard"]] },
    { table: "pos_sales", keys: [["dashboard"]] },
    { table: "inventory", keys: [["dashboard"]] },
  ]);
  const k = data;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Dashboard</h2>
        <p className="text-sm text-muted-foreground">Today at Sylhet Pet Care.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <Stat icon={CalendarDays} label="Appointments today" value={k?.appointmentsToday ?? "—"} />
        <Stat icon={BedDouble} label="Admitted" value={k?.admittedCount ?? "—"} />
        <Stat icon={Wallet} label="Revenue today" value={`৳ ${(k?.revenueToday ?? 0).toFixed(0)}`} />
        <Stat icon={AlertTriangle} label="Low stock" value={k?.lowStockCount ?? "—"} />
        <Stat icon={FlaskConical} label="Pending labs" value={k?.pendingLabTests ?? "—"} />
        <Stat icon={Syringe} label="Vaccines due 7d" value={k?.dueVaccines?.length ?? "—"} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-4">
          <h3 className="font-semibold mb-3">Low stock items</h3>
          {k?.lowStockItems?.length ? (
            <ul className="space-y-2 text-sm">
              {k.lowStockItems.map((i: any) => (
                <li key={i.id} className="flex justify-between">
                  <span>{i.name}</span>
                  <Badge variant="destructive">{Number(i.stock_qty)} left</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">All stocked up.</p>
          )}
        </Card>
        <Card className="p-4">
          <h3 className="font-semibold mb-3">Vaccines due this week</h3>
          {k?.dueVaccines?.length ? (
            <ul className="space-y-2 text-sm">
              {k.dueVaccines.map((v: any) => (
                <li key={v.id} className="flex justify-between">
                  <span>{v.pets?.name} — {v.vaccine_name}</span>
                  <span className="text-muted-foreground">{v.next_due_date}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Nothing due.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
