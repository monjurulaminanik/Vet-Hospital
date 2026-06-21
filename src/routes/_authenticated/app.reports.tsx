import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { getActivityReport, getInventoryReport, getRevenueReport } from "@/lib/reports.functions";
import { useRealtimeInvalidate } from "@/hooks/use-realtime";

export const Route = createFileRoute("/_authenticated/app/reports")({
  component: ReportsPage,
});

function isoDaysAgo(n: number) {
  return new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
}

function ReportsPage() {
  const [from, setFrom] = useState(isoDaysAgo(30));
  const [to, setTo] = useState(isoDaysAgo(0));

  useRealtimeInvalidate([
    { table: "invoices", keys: [["report-revenue"], ["report-activity"]] },
    { table: "pos_sales", keys: [["report-revenue"]] },
    { table: "inventory", keys: [["report-inventory"]] },
  ]);

  const revFn = useServerFn(getRevenueReport);
  const invFn = useServerFn(getInventoryReport);
  const actFn = useServerFn(getActivityReport);

  const rev = useQuery({
    queryKey: ["report-revenue", from, to],
    queryFn: () => revFn({ data: { from, to } }),
  });
  const inv = useQuery({ queryKey: ["report-inventory"], queryFn: () => invFn() });
  const act = useQuery({
    queryKey: ["report-activity", from, to],
    queryFn: () => actFn({ data: { from, to } }),
  });

  const maxDaily = useMemo(
    () => Math.max(1, ...((rev.data?.daily ?? []).map((d) => d.invoice + d.pos))),
    [rev.data],
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Reports</h2>
        <p className="text-sm text-muted-foreground">Revenue, activity, and inventory snapshots.</p>
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label>From</Label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>To</Label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="flex gap-2 ml-auto">
            {[7, 30, 90].map((n) => (
              <button
                key={n}
                className="text-xs px-3 py-1.5 rounded-md border hover:bg-accent"
                onClick={() => { setFrom(isoDaysAgo(n)); setTo(isoDaysAgo(0)); }}
              >
                Last {n}d
              </button>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Revenue (Invoices)" value={`৳ ${(rev.data?.invoiceTotal ?? 0).toFixed(0)}`} />
        <Stat label="Revenue (POS)" value={`৳ ${(rev.data?.posTotal ?? 0).toFixed(0)}`} />
        <Stat label="Outstanding due" value={`৳ ${(rev.data?.dueTotal ?? 0).toFixed(0)}`} accent="destructive" />
        <Stat label="Total turnover" value={`৳ ${(rev.data?.grandTotal ?? 0).toFixed(0)}`} accent="default" />
      </div>

      <Card className="p-4">
        <h3 className="font-semibold mb-3">Daily turnover</h3>
        {rev.data?.daily?.length ? (
          <div className="space-y-1.5">
            {rev.data.daily.map((d) => {
              const total = d.invoice + d.pos;
              return (
                <div key={d.day} className="flex items-center gap-3 text-xs">
                  <span className="w-24 text-muted-foreground">{d.day}</span>
                  <div className="flex-1 h-5 bg-muted rounded overflow-hidden flex">
                    <div className="bg-primary" style={{ width: `${(d.invoice / maxDaily) * 100}%` }} />
                    <div className="bg-accent" style={{ width: `${(d.pos / maxDaily) * 100}%` }} />
                  </div>
                  <span className="w-24 text-right font-medium">৳ {total.toFixed(0)}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No revenue in this period.</p>
        )}
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-4">
          <h3 className="font-semibold mb-3">Clinical activity</h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <Row k="Appointments" v={act.data?.appointments} />
            <Row k="Consultations" v={act.data?.consultations} />
            <Row k="Prescriptions" v={act.data?.prescriptions} />
            <Row k="Vaccinations" v={act.data?.vaccinations} />
            <Row k="Surgeries" v={act.data?.surgeries} />
            <Row k="Admissions" v={act.data?.admissions} />
            <Row k="Lab orders" v={act.data?.labOrders} />
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="font-semibold mb-3">Inventory</h3>
          <div className="grid grid-cols-3 gap-2 text-sm mb-3">
            <Row k="Items" v={inv.data?.items?.length} />
            <Row k="Low stock" v={inv.data?.low?.length} />
            <Row k="Expiring 30d" v={inv.data?.expiring?.length} />
          </div>
          <div className="text-xs text-muted-foreground">
            Stock value: ৳ {(inv.data?.totalValue ?? 0).toFixed(0)}
          </div>
        </Card>
      </div>

      {!!inv.data?.low?.length && (
        <Card className="p-0 overflow-hidden">
          <div className="p-4 border-b">
            <h3 className="font-semibold">Reorder needed</h3>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Reorder at</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inv.data.low.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell className="font-medium">{i.name}</TableCell>
                    <TableCell className="text-muted-foreground">{i.category ?? "—"}</TableCell>
                    <TableCell><Badge variant="destructive">{i.stock_qty}</Badge></TableCell>
                    <TableCell>{i.reorder_level}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: "destructive" | "default" }) {
  return (
    <Card className="p-4">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className={`mt-2 text-2xl font-semibold ${accent === "destructive" ? "text-destructive" : ""}`}>{value}</div>
    </Card>
  );
}

function Row({ k, v }: { k: string; v: number | undefined }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-medium">{v ?? "—"}</span>
    </div>
  );
}
