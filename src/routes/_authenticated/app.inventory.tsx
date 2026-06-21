import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, NewButton, Field, DataCard, EmptyRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/page-helpers";
import { listInventory, createInventory, updateInventory, deleteInventory } from "@/lib/inventory.functions";

export const Route = createFileRoute("/_authenticated/app/inventory")({ component: InventoryPage });

const TYPES = ["medicine", "grooming_product", "pet_food", "accessory", "surgical_supply", "service", "test", "fee"] as const;
const UNITS = ["piece", "ml", "mg", "kg", "strip"] as const;
type Row = { id: string; name: string; type: typeof TYPES[number]; unit: typeof UNITS[number]; sku: string | null; category: string | null; brand: string | null; purchase_price: number; selling_price: number; stock_qty: number; reorder_level: number; expiry_date: string | null; batch_no: string | null; supplier: string | null };

function InventoryPage() {
  const list = useServerFn(listInventory);
  const { data, isLoading } = useQuery({ queryKey: ["inventory"], queryFn: () => list() });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  return (
    <div className="space-y-4">
      <PageHeader title="Inventory" description="Medicines, food, accessories, supplies." action={
        <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setEditing(null); }}>
          <DialogTrigger asChild><NewButton onClick={() => setEditing(null)} label="New item" /></DialogTrigger>
          <FormDialog initial={editing} onDone={() => { setOpen(false); setEditing(null); }} />
        </Dialog>
      } />
      <DataCard>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Name</TableHead><TableHead>Type</TableHead><TableHead>Stock</TableHead>
            <TableHead>Price</TableHead><TableHead>Expiry</TableHead>
            <TableHead className="w-24 text-right">Actions</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading && <EmptyRow cols={6} message="Loading…" />}
            {!isLoading && data?.length === 0 && <EmptyRow cols={6} />}
            {(data as Row[] | undefined)?.map((r) => {
              const low = Number(r.stock_qty) <= Number(r.reorder_level);
              return (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.name} <span className="text-xs text-muted-foreground">{r.brand}</span></TableCell>
                  <TableCell className="capitalize text-sm">{r.type.replace("_", " ")}</TableCell>
                  <TableCell>{low ? <Badge variant="destructive">{Number(r.stock_qty)} {r.unit}</Badge> : <span>{Number(r.stock_qty)} {r.unit}</span>}</TableCell>
                  <TableCell>৳ {Number(r.selling_price).toFixed(0)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{r.expiry_date ?? "—"}</TableCell>
                  <TableCell className="text-right"><RowActions row={r} onEdit={() => { setEditing(r); setOpen(true); }} /></TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </DataCard>
    </div>
  );
}

function RowActions({ row, onEdit }: { row: Row; onEdit: () => void }) {
  const qc = useQueryClient();
  const del = useServerFn(deleteInventory);
  const mut = useMutation({ mutationFn: (id: string) => del({ data: { id } }), onSuccess: () => { qc.invalidateQueries({ queryKey: ["inventory"] }); toast.success("Deleted"); }, onError: (e) => toast.error((e as Error).message) });
  return (
    <div className="flex justify-end gap-1">
      <Button size="icon" variant="ghost" onClick={onEdit}><Pencil className="h-4 w-4" /></Button>
      <Button size="icon" variant="ghost" onClick={() => { if (confirm(`Delete ${row.name}?`)) mut.mutate(row.id); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
    </div>
  );
}

function FormDialog({ initial, onDone }: { initial: Row | null; onDone: () => void }) {
  const qc = useQueryClient();
  const create = useServerFn(createInventory);
  const update = useServerFn(updateInventory);
  const [form, setForm] = useState({
    name: initial?.name ?? "", type: initial?.type ?? "medicine", unit: initial?.unit ?? "piece",
    sku: initial?.sku ?? "", category: initial?.category ?? "", brand: initial?.brand ?? "",
    purchase_price: initial?.purchase_price?.toString() ?? "0",
    selling_price: initial?.selling_price?.toString() ?? "0",
    stock_qty: initial?.stock_qty?.toString() ?? "0",
    reorder_level: initial?.reorder_level?.toString() ?? "0",
    expiry_date: initial?.expiry_date ?? "", batch_no: initial?.batch_no ?? "", supplier: initial?.supplier ?? "",
  });
  useEffect(() => {
    setForm({
      name: initial?.name ?? "", type: initial?.type ?? "medicine", unit: initial?.unit ?? "piece",
      sku: initial?.sku ?? "", category: initial?.category ?? "", brand: initial?.brand ?? "",
      purchase_price: initial?.purchase_price?.toString() ?? "0",
      selling_price: initial?.selling_price?.toString() ?? "0",
      stock_qty: initial?.stock_qty?.toString() ?? "0",
      reorder_level: initial?.reorder_level?.toString() ?? "0",
      expiry_date: initial?.expiry_date ?? "", batch_no: initial?.batch_no ?? "", supplier: initial?.supplier ?? "",
    });
  }, [initial]);
  const mut = useMutation({
    mutationFn: async () => {
      const p = { ...form,
        purchase_price: Number(form.purchase_price), selling_price: Number(form.selling_price),
        stock_qty: Number(form.stock_qty), reorder_level: Number(form.reorder_level),
      };
      if (initial) return update({ data: { id: initial.id, ...p } as never });
      return create({ data: p as never });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["inventory"] }); toast.success(initial ? "Updated" : "Created"); onDone(); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <DialogContent className="max-w-2xl">
      <DialogHeader><DialogTitle>{initial ? "Edit item" : "New item"}</DialogTitle></DialogHeader>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Name" required><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Type" required>
            <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as any })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{TYPES.map((t) => <SelectItem key={t} value={t} className="capitalize">{t.replace("_", " ")}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Unit" required>
            <Select value={form.unit} onValueChange={(v) => setForm({ ...form, unit: v as any })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{UNITS.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="SKU"><Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></Field>
          <Field label="Brand"><Input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} /></Field>
          <Field label="Category"><Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></Field>
          <Field label="Purchase price"><Input type="number" step="0.01" value={form.purchase_price} onChange={(e) => setForm({ ...form, purchase_price: e.target.value })} /></Field>
          <Field label="Selling price"><Input type="number" step="0.01" value={form.selling_price} onChange={(e) => setForm({ ...form, selling_price: e.target.value })} /></Field>
          <Field label="Stock qty"><Input type="number" value={form.stock_qty} onChange={(e) => setForm({ ...form, stock_qty: e.target.value })} /></Field>
          <Field label="Reorder level"><Input type="number" value={form.reorder_level} onChange={(e) => setForm({ ...form, reorder_level: e.target.value })} /></Field>
          <Field label="Expiry"><Input type="date" value={form.expiry_date} onChange={(e) => setForm({ ...form, expiry_date: e.target.value })} /></Field>
          <Field label="Batch no"><Input value={form.batch_no} onChange={(e) => setForm({ ...form, batch_no: e.target.value })} /></Field>
          <Field label="Supplier"><Input value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} /></Field>
        </div>
        <DialogFooter><Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Save"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}
