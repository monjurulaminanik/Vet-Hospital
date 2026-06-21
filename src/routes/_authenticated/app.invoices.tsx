import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Trash2, Eye, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, NewButton, Field, DataCard, EmptyRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/page-helpers";
import { SearchInput, useTextFilter } from "@/components/data-toolbar";
import { listInvoices, createInvoice, getInvoice, recordPayment, deleteInvoice } from "@/lib/invoices.functions";
import { listOwners } from "@/lib/owners.functions";
import { listPets } from "@/lib/pets.functions";
import { downloadInvoicePdf } from "@/lib/invoice-pdf";

export const Route = createFileRoute("/_authenticated/app/invoices")({ component: Page });
const SOURCES = ["consultation", "surgery", "vaccination", "lab", "admission", "grooming", "pos"] as const;
const METHODS = ["cash", "card", "bkash", "nagad", "credit"] as const;

function Page() {
  const list = useServerFn(listInvoices);
  const del = useServerFn(deleteInvoice);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["invoices"], queryFn: () => list() });
  const [open, setOpen] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [paying, setPaying] = useState<any | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { q, setQ, filtered } = useTextFilter<any>(data as any[] | undefined, (i) =>
    `${i.invoice_no ?? ""} ${i.owners?.name ?? ""} ${i.source_type} ${i.payment_status}`);
  const delMut = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["invoices"] }); toast.success("Invoice deleted"); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <div className="space-y-4">
      <PageHeader title="Invoices" description="Billing across all hospital services." action={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><NewButton onClick={() => setOpen(true)} label="New invoice" /></DialogTrigger>
          <FormDialog onDone={() => setOpen(false)} />
        </Dialog>
      } />
      <SearchInput value={q} onChange={setQ} placeholder="Search by #, owner, status…" />
      <DataCard>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Invoice #</TableHead><TableHead>Date</TableHead><TableHead>Source</TableHead>
            <TableHead>Owner</TableHead><TableHead>Total</TableHead><TableHead>Due</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-44 text-right">Actions</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading && <EmptyRow cols={8} message="Loading…" />}
            {!isLoading && filtered.length === 0 && <EmptyRow cols={8} />}
            {filtered.map((i) => (
              <TableRow key={i.id}>
                <TableCell className="font-mono text-xs">{i.invoice_no}</TableCell>
                <TableCell>{new Date(i.created_at).toLocaleDateString()}</TableCell>
                <TableCell className="capitalize">{i.source_type}</TableCell>
                <TableCell className="text-sm">{i.owners?.name ?? "—"}</TableCell>
                <TableCell>৳ {Number(i.grand_total).toFixed(0)}</TableCell>
                <TableCell className={Number(i.due_amount) > 0 ? "text-destructive font-medium" : ""}>৳ {Number(i.due_amount).toFixed(0)}</TableCell>
                <TableCell><StatusBadge value={i.payment_status} /></TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    {Number(i.due_amount) > 0 && <Button size="sm" variant="outline" onClick={() => setPaying(i)}>Pay</Button>}
                    <Button size="icon" variant="ghost" title="View" onClick={() => setViewing(i.id)}><Eye className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" title="PDF" onClick={async () => {
                      const fn = (await import("@/lib/invoices.functions")).getInvoice;
                      const full = await fn({ data: { id: i.id } });
                      downloadInvoicePdf(full as Parameters<typeof downloadInvoicePdf>[0]);
                    }}><Download className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" title="Delete" onClick={() => { if (confirm(`Delete invoice ${i.invoice_no}?`)) delMut.mutate(i.id); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>
      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        {viewing && <ViewDialog id={viewing} />}
      </Dialog>
      <Dialog open={!!paying} onOpenChange={(o) => !o && setPaying(null)}>
        {paying && <PaymentDialog invoice={paying} onDone={() => setPaying(null)} />}
      </Dialog>
    </div>
  );
}

function StatusBadge({ value }: { value: string }) {
  const v: Record<string, "default" | "secondary" | "destructive"> = { paid: "secondary", partial: "default", due: "destructive" };
  return <Badge variant={v[value]} className="capitalize">{value}</Badge>;
}

function PaymentDialog({ invoice, onDone }: { invoice: any; onDone: () => void }) {
  const qc = useQueryClient();
  const fn = useServerFn(recordPayment);
  const [amount, setAmount] = useState(String(invoice.due_amount));
  const [method, setMethod] = useState("cash");
  const mut = useMutation({
    mutationFn: () => fn({ data: { id: invoice.id, amount: Number(amount), payment_method: method as any } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["invoices"] }); toast.success("Payment recorded"); onDone(); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <DialogContent>
      <DialogHeader><DialogTitle>Record payment — {invoice.invoice_no}</DialogTitle></DialogHeader>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}>
        <Field label="Amount" required><Input type="number" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <Field label="Method" required>
          <Select value={method} onValueChange={setMethod}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{METHODS.map((m) => <SelectItem key={m} value={m} className="capitalize">{m}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        <DialogFooter><Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Record"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}

function ViewDialog({ id }: { id: string }) {
  const fn = useServerFn(getInvoice);
  const { data: inv } = useQuery({ queryKey: ["invoice", id], queryFn: () => fn({ data: { id } }) });
  if (!inv) return <DialogContent><DialogHeader><DialogTitle>Loading…</DialogTitle></DialogHeader></DialogContent>;
  return (
    <DialogContent className="max-w-2xl">
      <DialogHeader><DialogTitle>{inv.invoice_no} — {inv.owners?.name ?? "—"}</DialogTitle></DialogHeader>
      <div className="space-y-4 text-sm">
        <div className="flex justify-between text-muted-foreground">
          <span>{inv.pets?.name && `Pet: ${inv.pets.name}`}</span>
          <span>{new Date(inv.created_at).toLocaleString()}</span>
        </div>
        <Table>
          <TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Qty</TableHead><TableHead>Price</TableHead><TableHead className="text-right">Subtotal</TableHead></TableRow></TableHeader>
          <TableBody>
            {(inv.invoice_items as any[])?.map((it) => (
              <TableRow key={it.id}>
                <TableCell>{it.description}</TableCell>
                <TableCell>{Number(it.qty)}</TableCell>
                <TableCell>৳ {Number(it.unit_price).toFixed(0)}</TableCell>
                <TableCell className="text-right">৳ {Number(it.subtotal).toFixed(0)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="space-y-1 text-right">
          <div>Subtotal: ৳ {Number(inv.subtotal).toFixed(0)}</div>
          <div>Discount: ৳ {Number(inv.discount_total).toFixed(0)}</div>
          <div>Tax: ৳ {Number(inv.tax).toFixed(0)}</div>
          <div className="text-lg font-semibold">Grand: ৳ {Number(inv.grand_total).toFixed(0)}</div>
          <div>Paid: ৳ {Number(inv.paid_amount).toFixed(0)}</div>
          <div className={Number(inv.due_amount) > 0 ? "text-destructive font-medium" : ""}>Due: ৳ {Number(inv.due_amount).toFixed(0)}</div>
        </div>
        <Button onClick={() => window.print()}>Print</Button>
      </div>
    </DialogContent>
  );
}

function FormDialog({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const create = useServerFn(createInvoice);
  const own = useServerFn(listOwners);
  const pet = useServerFn(listPets);
  const ownQ = useQuery({ queryKey: ["owners"], queryFn: () => own() });
  const petQ = useQuery({ queryKey: ["pets"], queryFn: () => pet() });
  const [form, setForm] = useState({
    source_type: "consultation", owner_id: "", pet_id: "",
    discount_total: "0", tax: "0", paid_amount: "0", payment_method: "",
  });
  const [items, setItems] = useState<{ description: string; qty: string; unit_price: string; discount: string }[]>([{ description: "", qty: "1", unit_price: "0", discount: "0" }]);
  const subtotal = items.reduce((s, i) => s + Number(i.qty) * Number(i.unit_price) - Number(i.discount || 0), 0);
  const grand = subtotal - Number(form.discount_total || 0) + Number(form.tax || 0);
  const mut = useMutation({
    mutationFn: () => create({ data: {
      source_type: form.source_type as any, source_id: "",
      pet_id: form.pet_id, owner_id: form.owner_id,
      discount_total: Number(form.discount_total), tax: Number(form.tax),
      payment_method: (form.payment_method || null) as any,
      payment_status: Number(form.paid_amount) >= grand ? "paid" : Number(form.paid_amount) > 0 ? "partial" : "due",
      paid_amount: Number(form.paid_amount),
      items: items.filter((i) => i.description).map((i) => ({
        description: i.description, qty: Number(i.qty), unit_price: Number(i.unit_price), discount: Number(i.discount),
      })),
    } as never }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["invoices"] }); toast.success("Invoice created"); onDone(); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <DialogContent className="max-w-2xl">
      <DialogHeader><DialogTitle>New invoice</DialogTitle></DialogHeader>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!items.some(i => i.description)) return toast.error("Add items"); mut.mutate(); }}>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Source" required>
            <Select value={form.source_type} onValueChange={(v) => setForm({ ...form, source_type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{SOURCES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Owner">
            <Select value={form.owner_id} onValueChange={(v) => setForm({ ...form, owner_id: v })}>
              <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
              <SelectContent>{(ownQ.data as any[])?.map((o) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Pet">
            <Select value={form.pet_id} onValueChange={(v) => setForm({ ...form, pet_id: v })}>
              <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
              <SelectContent>{(petQ.data as any[])?.filter((p) => !form.owner_id || p.owner_id === form.owner_id).map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Field label="Items" required><span /></Field>
            <Button type="button" size="sm" variant="outline" onClick={() => setItems([...items, { description: "", qty: "1", unit_price: "0", discount: "0" }])}><Plus className="h-3 w-3 mr-1" /> Add</Button>
          </div>
          {items.map((it, i) => (
            <div key={i} className="grid grid-cols-[1fr_70px_100px_70px_30px] gap-2">
              <Input placeholder="Description" value={it.description} onChange={(e) => { const c = [...items]; c[i].description = e.target.value; setItems(c); }} />
              <Input type="number" value={it.qty} onChange={(e) => { const c = [...items]; c[i].qty = e.target.value; setItems(c); }} />
              <Input type="number" step="0.01" value={it.unit_price} onChange={(e) => { const c = [...items]; c[i].unit_price = e.target.value; setItems(c); }} />
              <Input type="number" value={it.discount} onChange={(e) => { const c = [...items]; c[i].discount = e.target.value; setItems(c); }} />
              <Button type="button" size="icon" variant="ghost" onClick={() => setItems(items.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-4 gap-3">
          <Field label="Order discount"><Input type="number" value={form.discount_total} onChange={(e) => setForm({ ...form, discount_total: e.target.value })} /></Field>
          <Field label="Tax"><Input type="number" value={form.tax} onChange={(e) => setForm({ ...form, tax: e.target.value })} /></Field>
          <Field label="Paid amount"><Input type="number" value={form.paid_amount} onChange={(e) => setForm({ ...form, paid_amount: e.target.value })} /></Field>
          <Field label="Method">
            <Select value={form.payment_method} onValueChange={(v) => setForm({ ...form, payment_method: v })}>
              <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
              <SelectContent>{METHODS.map((m) => <SelectItem key={m} value={m} className="capitalize">{m}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
        </div>
        <p className="text-right text-lg font-semibold">Grand total: ৳ {grand.toFixed(0)}</p>
        <DialogFooter><Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Create invoice"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}
