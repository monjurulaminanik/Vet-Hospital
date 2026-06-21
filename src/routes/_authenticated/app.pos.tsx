import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, NewButton, Field, DataCard, EmptyRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/page-helpers";
import { listSales, createSale } from "@/lib/pos.functions";
import { listInventory } from "@/lib/inventory.functions";
import { listOwners } from "@/lib/owners.functions";

export const Route = createFileRoute("/_authenticated/app/pos")({ component: Page });
const METHODS = ["cash", "card", "bkash", "nagad", "credit"] as const;

function Page() {
  const list = useServerFn(listSales);
  const { data, isLoading } = useQuery({ queryKey: ["sales"], queryFn: () => list() });
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-4">
      <PageHeader title="POS" description="Point of sale — products & sundries." action={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><NewButton onClick={() => setOpen(true)} label="New sale" /></DialogTrigger>
          <SaleDialog onDone={() => setOpen(false)} />
        </Dialog>
      } />
      <DataCard>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Date</TableHead><TableHead>Customer</TableHead>
            <TableHead>Items</TableHead><TableHead>Total</TableHead><TableHead>Method</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading && <EmptyRow cols={5} message="Loading…" />}
            {!isLoading && data?.length === 0 && <EmptyRow cols={5} />}
            {(data as any[])?.map((s) => (
              <TableRow key={s.id}>
                <TableCell>{new Date(s.sale_date).toLocaleString()}</TableCell>
                <TableCell>{s.owners?.name ?? "Walk-in"}</TableCell>
                <TableCell className="text-sm">{s.pos_sale_items?.map((i: any) => `${i.product_name} ×${i.qty}`).join(", ")}</TableCell>
                <TableCell className="font-medium">৳ {Number(s.total_amount).toFixed(0)}</TableCell>
                <TableCell className="capitalize">{s.payment_method}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>
    </div>
  );
}

function SaleDialog({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const create = useServerFn(createSale);
  const inv = useServerFn(listInventory);
  const own = useServerFn(listOwners);
  const invQ = useQuery({ queryKey: ["inventory"], queryFn: () => inv() });
  const ownQ = useQuery({ queryKey: ["owners"], queryFn: () => own() });
  const [customer, setCustomer] = useState("");
  const [method, setMethod] = useState("cash");
  const [discount, setDiscount] = useState("0");
  const [items, setItems] = useState<{ inventory_id: string; product_name: string; qty: string; unit_price: string }[]>([{ inventory_id: "", product_name: "", qty: "1", unit_price: "0" }]);
  const total = items.reduce((s, i) => s + Number(i.qty) * Number(i.unit_price), 0) - Number(discount || 0);
  const mut = useMutation({
    mutationFn: () => create({ data: {
      customer_id: customer, payment_method: method as any, discount: Number(discount),
      items: items.filter((i) => i.product_name).map((i) => ({
        inventory_id: i.inventory_id || "", product_name: i.product_name,
        qty: Number(i.qty), unit_price: Number(i.unit_price), discount: 0,
      })),
    } as never }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["sales"] }); qc.invalidateQueries({ queryKey: ["inventory"] }); toast.success("Sold"); onDone(); },
    onError: (e) => toast.error((e as Error).message),
  });
  function pickInventory(idx: number, id: string) {
    const item = (invQ.data as any[])?.find((x) => x.id === id);
    const c = [...items];
    c[idx] = { ...c[idx], inventory_id: id, product_name: item?.name ?? c[idx].product_name, unit_price: String(item?.selling_price ?? c[idx].unit_price) };
    setItems(c);
  }
  return (
    <DialogContent className="max-w-2xl">
      <DialogHeader><DialogTitle>New sale</DialogTitle></DialogHeader>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!items.some(i => i.product_name)) return toast.error("Add items"); mut.mutate(); }}>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Customer">
            <Select value={customer} onValueChange={setCustomer}>
              <SelectTrigger><SelectValue placeholder="Walk-in" /></SelectTrigger>
              <SelectContent>{(ownQ.data as any[])?.map((o) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Payment method" required>
            <Select value={method} onValueChange={setMethod}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{METHODS.map((m) => <SelectItem key={m} value={m} className="capitalize">{m}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Order discount"><Input type="number" value={discount} onChange={(e) => setDiscount(e.target.value)} /></Field>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Field label="Items" required><span /></Field>
            <Button type="button" size="sm" variant="outline" onClick={() => setItems([...items, { inventory_id: "", product_name: "", qty: "1", unit_price: "0" }])}><Plus className="h-3 w-3 mr-1" /> Add</Button>
          </div>
          {items.map((it, i) => (
            <div key={i} className="grid grid-cols-[1fr_70px_100px_30px] gap-2">
              <Select value={it.inventory_id} onValueChange={(v) => pickInventory(i, v)}>
                <SelectTrigger><SelectValue placeholder="Pick product" /></SelectTrigger>
                <SelectContent>{(invQ.data as any[])?.map((x) => <SelectItem key={x.id} value={x.id}>{x.name} (৳{Number(x.selling_price).toFixed(0)})</SelectItem>)}</SelectContent>
              </Select>
              <Input type="number" min={1} value={it.qty} onChange={(e) => { const c = [...items]; c[i].qty = e.target.value; setItems(c); }} />
              <Input type="number" step="0.01" value={it.unit_price} onChange={(e) => { const c = [...items]; c[i].unit_price = e.target.value; setItems(c); }} />
              <Button type="button" size="icon" variant="ghost" onClick={() => setItems(items.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          <p className="text-right font-medium">Total: ৳ {total.toFixed(0)}</p>
        </div>
        <DialogFooter><Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Complete sale"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}
