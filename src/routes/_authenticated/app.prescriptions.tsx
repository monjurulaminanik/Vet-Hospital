import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Trash2, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, NewButton, Field, DataCard, EmptyRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/page-helpers";
import { listPrescriptions, createPrescription, deletePrescription } from "@/lib/prescriptions.functions";
import { listPets } from "@/lib/pets.functions";

export const Route = createFileRoute("/_authenticated/app/prescriptions")({ component: Page });

function Page() {
  const list = useServerFn(listPrescriptions);
  const { data, isLoading } = useQuery({ queryKey: ["prescriptions"], queryFn: () => list() });
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-4">
      <PageHeader title="Prescriptions" description="Medicines, dosage, instructions." action={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><NewButton onClick={() => setOpen(true)} label="New prescription" /></DialogTrigger>
          <FormDialog onDone={() => setOpen(false)} />
        </Dialog>
      } />
      <DataCard>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Date</TableHead><TableHead>Pet</TableHead>
            <TableHead>Items</TableHead><TableHead>Notes</TableHead>
            <TableHead className="w-32 text-right">Actions</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading && <EmptyRow cols={5} message="Loading…" />}
            {!isLoading && data?.length === 0 && <EmptyRow cols={5} />}
            {(data as any[])?.map((p) => <Row key={p.id} p={p} />)}
          </TableBody>
        </Table>
      </DataCard>
    </div>
  );
}

function Row({ p }: { p: any }) {
  const qc = useQueryClient();
  const del = useServerFn(deletePrescription);
  const mut = useMutation({ mutationFn: () => del({ data: { id: p.id } }), onSuccess: () => { qc.invalidateQueries({ queryKey: ["prescriptions"] }); toast.success("Deleted"); } });
  function printRx() {
    const w = window.open("", "_blank");
    if (!w) return;
    const items = (p.prescription_items ?? []).map((i: any) =>
      `<tr><td>${i.medicine_name}</td><td>${i.dose ?? ""}</td><td>${i.frequency ?? ""}</td><td>${i.duration ?? ""}</td><td>${i.instructions ?? ""}</td></tr>`
    ).join("");
    w.document.write(`<html><head><title>Rx</title><style>body{font-family:system-ui;padding:32px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #ccc;padding:8px;text-align:left;font-size:14px}h1{margin:0}small{color:#666}</style></head><body><h1>Sylhet Pet Care — Prescription</h1><small>${p.date} · Pet: ${p.pets?.name ?? ""} · Owner: ${p.pets?.owners?.name ?? ""}</small><table><thead><tr><th>Medicine</th><th>Dose</th><th>Frequency</th><th>Duration</th><th>Instructions</th></tr></thead><tbody>${items}</tbody></table>${p.notes ? `<p style="margin-top:16px"><b>Notes:</b> ${p.notes}</p>` : ""}<script>window.print()</script></body></html>`);
    w.document.close();
  }
  return (
    <TableRow>
      <TableCell>{p.date}</TableCell>
      <TableCell className="font-medium">{p.pets?.name}<div className="text-xs text-muted-foreground">{p.pets?.owners?.name}</div></TableCell>
      <TableCell className="text-sm">
        {(p.prescription_items ?? []).map((i: any) => (
          <div key={i.id}><b>{i.medicine_name}</b> {i.dose && `— ${i.dose}`} {i.frequency && `· ${i.frequency}`} {i.duration && `· ${i.duration}`}</div>
        ))}
      </TableCell>
      <TableCell className="max-w-xs truncate text-sm text-muted-foreground">{p.notes ?? "—"}</TableCell>
      <TableCell className="text-right">
        <Button size="icon" variant="ghost" onClick={printRx}><Printer className="h-4 w-4" /></Button>
        <Button size="icon" variant="ghost" onClick={() => { if (confirm("Delete?")) mut.mutate(); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
      </TableCell>
    </TableRow>
  );
}

function FormDialog({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const create = useServerFn(createPrescription);
  const pets = useServerFn(listPets);
  const petsQ = useQuery({ queryKey: ["pets"], queryFn: () => pets() });
  const [petId, setPetId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState([{ medicine_name: "", dose: "", frequency: "", duration: "", instructions: "" }]);
  const mut = useMutation({
    mutationFn: () => create({ data: {
      pet_id: petId, consultation_id: "", doctor_id: "", date, notes,
      items: items.filter((i) => i.medicine_name).map((i) => ({ ...i, inventory_id: "" })),
    } as never }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["prescriptions"] }); toast.success("Created"); onDone(); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <DialogContent className="max-w-2xl">
      <DialogHeader><DialogTitle>New prescription</DialogTitle></DialogHeader>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!petId) return toast.error("Select a pet"); if (!items.some(i => i.medicine_name)) return toast.error("Add a medicine"); mut.mutate(); }}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Pet" required>
            <Select value={petId} onValueChange={setPetId}>
              <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>{(petsQ.data as any[])?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} — {p.owners?.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Date" required><Input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Field label="Medicines" required><span /></Field>
            <Button type="button" size="sm" variant="outline" onClick={() => setItems([...items, { medicine_name: "", dose: "", frequency: "", duration: "", instructions: "" }])}><Plus className="h-3 w-3 mr-1" /> Add</Button>
          </div>
          {items.map((it, i) => (
            <div key={i} className="grid grid-cols-12 gap-2 rounded border p-2">
              <Input className="col-span-4" placeholder="Medicine" value={it.medicine_name} onChange={(e) => { const c = [...items]; c[i].medicine_name = e.target.value; setItems(c); }} />
              <Input className="col-span-2" placeholder="Dose" value={it.dose} onChange={(e) => { const c = [...items]; c[i].dose = e.target.value; setItems(c); }} />
              <Input className="col-span-2" placeholder="Frequency" value={it.frequency} onChange={(e) => { const c = [...items]; c[i].frequency = e.target.value; setItems(c); }} />
              <Input className="col-span-2" placeholder="Duration" value={it.duration} onChange={(e) => { const c = [...items]; c[i].duration = e.target.value; setItems(c); }} />
              <Input className="col-span-2" placeholder="Instructions" value={it.instructions} onChange={(e) => { const c = [...items]; c[i].instructions = e.target.value; setItems(c); }} />
              <Button type="button" size="icon" variant="ghost" className="col-span-12 justify-self-end" onClick={() => setItems(items.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
        <Field label="Notes"><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
        <DialogFooter><Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Create"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}
