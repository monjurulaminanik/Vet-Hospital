import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Trash2, FileText, LogOut, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, NewButton, Field, DataCard, EmptyRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/page-helpers";
import { listAdmissions, createAdmission, updateAdmission, deleteAdmission, listDailyLogs, addDailyLog, dischargeAdmission } from "@/lib/admissions.functions";
import { listPets } from "@/lib/pets.functions";

export const Route = createFileRoute("/_authenticated/app/admissions")({ component: Page });
const STATUSES = ["admitted", "discharged", "transferred", "deceased"] as const;

function Page() {
  const list = useServerFn(listAdmissions);
  const { data, isLoading } = useQuery({ queryKey: ["admissions"], queryFn: () => list() });
  const [open, setOpen] = useState(false);
  const [logsFor, setLogsFor] = useState<any | null>(null);
  const [dischargeFor, setDischargeFor] = useState<any | null>(null);
  return (
    <div className="space-y-4">
      <PageHeader title="Admissions" description="In-patient care, daily logs, discharge." action={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><NewButton onClick={() => setOpen(true)} label="New admission" /></DialogTrigger>
          <FormDialog onDone={() => setOpen(false)} />
        </Dialog>
      } />
      <DataCard>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Admitted</TableHead><TableHead>Pet</TableHead><TableHead>Cage</TableHead>
            <TableHead>Reason</TableHead><TableHead>Status</TableHead>
            <TableHead className="w-72 text-right">Actions</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading && <EmptyRow cols={6} message="Loading…" />}
            {!isLoading && data?.length === 0 && <EmptyRow cols={6} />}
            {(data as any[])?.map((a) => <Row key={a.id} a={a} onLogs={() => setLogsFor(a)} onDischarge={() => setDischargeFor(a)} />)}
          </TableBody>
        </Table>
      </DataCard>
      <Dialog open={!!logsFor} onOpenChange={(o) => !o && setLogsFor(null)}>
        {logsFor && <LogsDialog admission={logsFor} />}
      </Dialog>
      <Dialog open={!!dischargeFor} onOpenChange={(o) => !o && setDischargeFor(null)}>
        {dischargeFor && <DischargeDialog admission={dischargeFor} onDone={() => setDischargeFor(null)} />}
      </Dialog>
    </div>
  );
}

function Row({ a, onLogs, onDischarge }: { a: any; onLogs: () => void; onDischarge: () => void }) {
  const qc = useQueryClient();
  const update = useServerFn(updateAdmission);
  const del = useServerFn(deleteAdmission);
  const mut = useMutation({ mutationFn: (status: string) => update({ data: { ...a, status, assigned_doctor_id: a.assigned_doctor_id ?? "" } as never }), onSuccess: () => qc.invalidateQueries({ queryKey: ["admissions"] }) });
  const dmut = useMutation({ mutationFn: () => del({ data: { id: a.id } }), onSuccess: () => qc.invalidateQueries({ queryKey: ["admissions"] }) });
  return (
    <TableRow>
      <TableCell>{new Date(a.admission_date).toLocaleDateString()}</TableCell>
      <TableCell className="font-medium">{a.pets?.name}<div className="text-xs text-muted-foreground">{a.owners?.name}</div></TableCell>
      <TableCell>{a.cage_no ?? "—"}</TableCell>
      <TableCell className="max-w-xs truncate text-sm">{a.reason ?? "—"}</TableCell>
      <TableCell><Badge variant={a.status === "admitted" ? "default" : "secondary"} className="capitalize">{a.status}</Badge></TableCell>
      <TableCell className="text-right">
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="outline" onClick={onLogs}><FileText className="h-3 w-3 mr-1" /> Logs</Button>
          {a.status === "admitted" && <Button size="sm" variant="outline" onClick={onDischarge}><LogOut className="h-3 w-3 mr-1" /> Discharge</Button>}
          <Select value={a.status} onValueChange={(v) => mut.mutate(v)}>
            <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
            <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
          </Select>
          <Button size="icon" variant="ghost" onClick={() => { if (confirm("Delete?")) dmut.mutate(); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

function DischargeDialog({ admission, onDone }: { admission: any; onDone: () => void }) {
  const qc = useQueryClient();
  const discharge = useServerFn(dischargeAdmission);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [summary, setSummary] = useState("");
  const [items, setItems] = useState([{ description: "Bed charge", qty: 1, unit_price: 0, discount: 0 }]);
  const total = items.reduce((s, i) => s + (Number(i.qty) * Number(i.unit_price) - Number(i.discount || 0)), 0);
  const mut = useMutation({
    mutationFn: () => discharge({ data: {
      id: admission.id, discharge_date: date, discharge_summary: summary,
      items: items.filter((i) => i.description && i.unit_price > 0),
    } as never }),
    onSuccess: (r: any) => { qc.invalidateQueries({ queryKey: ["admissions"] }); toast.success(r?.invoice_id ? "Discharged + invoice created" : "Discharged"); onDone(); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <DialogContent className="max-w-2xl">
      <DialogHeader><DialogTitle>Discharge — {admission.pets?.name}</DialogTitle></DialogHeader>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Discharge date" required><Input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Total"><div className="text-lg font-semibold">৳ {total.toFixed(2)}</div></Field>
        </div>
        <Field label="Discharge summary"><Textarea value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Condition at discharge, instructions, follow-up…" rows={4} /></Field>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="text-sm font-medium">Invoice items (optional)</div>
            <Button type="button" size="sm" variant="outline" onClick={() => setItems([...items, { description: "", qty: 1, unit_price: 0, discount: 0 }])}><Plus className="h-3 w-3 mr-1" /> Add</Button>
          </div>
          {items.map((it, i) => (
            <div key={i} className="grid grid-cols-12 gap-2">
              <Input className="col-span-5" placeholder="Description" value={it.description} onChange={(e) => { const c = [...items]; c[i].description = e.target.value; setItems(c); }} />
              <Input className="col-span-2" type="number" placeholder="Qty" value={it.qty} onChange={(e) => { const c = [...items]; c[i].qty = Number(e.target.value); setItems(c); }} />
              <Input className="col-span-2" type="number" placeholder="Price" value={it.unit_price} onChange={(e) => { const c = [...items]; c[i].unit_price = Number(e.target.value); setItems(c); }} />
              <Input className="col-span-2" type="number" placeholder="Disc" value={it.discount} onChange={(e) => { const c = [...items]; c[i].discount = Number(e.target.value); setItems(c); }} />
              <Button type="button" size="icon" variant="ghost" className="col-span-1" onClick={() => setItems(items.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
        <DialogFooter><Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Discharge"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}

function FormDialog({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const create = useServerFn(createAdmission);
  const pets = useServerFn(listPets);
  const petsQ = useQuery({ queryKey: ["pets"], queryFn: () => pets() });
  const [form, setForm] = useState({
    pet_id: "", cage_no: "", admission_date: new Date().toISOString().slice(0, 16), reason: "",
  });
  const selectedPet = (petsQ.data as any[])?.find((p) => p.id === form.pet_id);
  const mut = useMutation({
    mutationFn: () => create({ data: {
      pet_id: form.pet_id, owner_id: selectedPet?.owner_id,
      assigned_doctor_id: "", cage_no: form.cage_no,
      admission_date: new Date(form.admission_date).toISOString(),
      reason: form.reason, status: "admitted",
      discharge_date: "", discharge_summary: "",
    } as never }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admissions"] }); toast.success("Admitted"); onDone(); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <DialogContent>
      <DialogHeader><DialogTitle>New admission</DialogTitle></DialogHeader>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!form.pet_id) return toast.error("Select a pet"); mut.mutate(); }}>
        <Field label="Pet" required>
          <Select value={form.pet_id} onValueChange={(v) => setForm({ ...form, pet_id: v })}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>{(petsQ.data as any[])?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} — {p.owners?.name}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Cage no"><Input value={form.cage_no} onChange={(e) => setForm({ ...form, cage_no: e.target.value })} /></Field>
          <Field label="Admission date" required><Input type="datetime-local" required value={form.admission_date} onChange={(e) => setForm({ ...form, admission_date: e.target.value })} /></Field>
        </div>
        <Field label="Reason"><Textarea value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field>
        <DialogFooter><Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Admit"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}

function LogsDialog({ admission }: { admission: any }) {
  const qc = useQueryClient();
  const list = useServerFn(listDailyLogs);
  const add = useServerFn(addDailyLog);
  const { data } = useQuery({ queryKey: ["logs", admission.id], queryFn: () => list({ data: { admission_id: admission.id } }) });
  const [form, setForm] = useState({
    log_date: new Date().toISOString().slice(0, 10),
    weight: "", temperature: "", condition: "", treatment: "", feeding: "", notes: "",
  });
  const mut = useMutation({
    mutationFn: () => add({ data: {
      admission_id: admission.id, log_date: form.log_date,
      weight: form.weight === "" ? null : Number(form.weight),
      temperature: form.temperature === "" ? null : Number(form.temperature),
      condition: form.condition, treatment: form.treatment, feeding: form.feeding, notes: form.notes,
    } as never }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["logs", admission.id] }); toast.success("Logged"); setForm({ ...form, condition: "", treatment: "", feeding: "", notes: "" }); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <DialogContent className="max-w-2xl">
      <DialogHeader><DialogTitle>Daily logs — {admission.pets?.name} (Cage {admission.cage_no ?? "—"})</DialogTitle></DialogHeader>
      <div className="space-y-4 max-h-[60vh] overflow-y-auto">
        <form className="rounded border p-3 space-y-2" onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Date"><Input type="date" value={form.log_date} onChange={(e) => setForm({ ...form, log_date: e.target.value })} /></Field>
            <Field label="Weight"><Input type="number" step="0.1" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} /></Field>
            <Field label="Temp"><Input type="number" step="0.1" value={form.temperature} onChange={(e) => setForm({ ...form, temperature: e.target.value })} /></Field>
          </div>
          <Field label="Condition"><Input value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })} /></Field>
          <Field label="Treatment"><Input value={form.treatment} onChange={(e) => setForm({ ...form, treatment: e.target.value })} /></Field>
          <Field label="Feeding"><Input value={form.feeding} onChange={(e) => setForm({ ...form, feeding: e.target.value })} /></Field>
          <Field label="Notes"><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <Button type="submit" size="sm" disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Add log"}</Button>
        </form>
        <div className="space-y-2">
          {(data as any[])?.length === 0 && <p className="text-sm text-muted-foreground">No logs yet.</p>}
          {(data as any[])?.map((l) => (
            <div key={l.id} className="rounded border p-3 text-sm">
              <div className="flex justify-between font-medium"><span>{l.log_date}</span><span className="text-muted-foreground">{l.weight ?? "—"}kg · {l.temperature ?? "—"}°C</span></div>
              {l.condition && <div><b>Condition:</b> {l.condition}</div>}
              {l.treatment && <div><b>Treatment:</b> {l.treatment}</div>}
              {l.feeding && <div><b>Feeding:</b> {l.feeding}</div>}
              {l.notes && <div className="text-muted-foreground">{l.notes}</div>}
            </div>
          ))}
        </div>
      </div>
    </DialogContent>
  );
}
