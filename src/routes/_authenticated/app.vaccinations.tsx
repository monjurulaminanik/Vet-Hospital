import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, NewButton, Field, DataCard, EmptyRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/page-helpers";
import { listVaccinations, createVaccination, deleteVaccination } from "@/lib/vaccinations.functions";
import { listPets } from "@/lib/pets.functions";

export const Route = createFileRoute("/_authenticated/app/vaccinations")({ component: Page });

function Page() {
  const list = useServerFn(listVaccinations);
  const { data, isLoading } = useQuery({ queryKey: ["vaccinations"], queryFn: () => list() });
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-4">
      <PageHeader title="Vaccinations" description="Vaccination history and due reminders." action={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><NewButton onClick={() => setOpen(true)} label="Record vaccine" /></DialogTrigger>
          <FormDialog onDone={() => setOpen(false)} />
        </Dialog>
      } />
      <DataCard>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Given</TableHead><TableHead>Pet</TableHead><TableHead>Vaccine</TableHead>
            <TableHead>Batch</TableHead><TableHead>Next due</TableHead>
            <TableHead className="w-20 text-right">Actions</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading && <EmptyRow cols={6} message="Loading…" />}
            {!isLoading && data?.length === 0 && <EmptyRow cols={6} />}
            {(data as any[])?.map((v) => <Row key={v.id} v={v} />)}
          </TableBody>
        </Table>
      </DataCard>
    </div>
  );
}

function Row({ v }: { v: any }) {
  const qc = useQueryClient();
  const del = useServerFn(deleteVaccination);
  const mut = useMutation({ mutationFn: () => del({ data: { id: v.id } }), onSuccess: () => { qc.invalidateQueries({ queryKey: ["vaccinations"] }); toast.success("Deleted"); } });
  return (
    <TableRow>
      <TableCell>{v.given_date}</TableCell>
      <TableCell className="font-medium">{v.pets?.name}<div className="text-xs text-muted-foreground">{v.pets?.owners?.name}</div></TableCell>
      <TableCell>{v.vaccine_name}<div className="text-xs text-muted-foreground">{v.vaccine_type}</div></TableCell>
      <TableCell className="text-sm">{v.batch_no ?? "—"}</TableCell>
      <TableCell className="text-sm">{v.next_due_date ?? "—"}</TableCell>
      <TableCell className="text-right"><Button size="icon" variant="ghost" onClick={() => { if (confirm("Delete?")) mut.mutate(); }}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell>
    </TableRow>
  );
}

function FormDialog({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const create = useServerFn(createVaccination);
  const pets = useServerFn(listPets);
  const petsQ = useQuery({ queryKey: ["pets"], queryFn: () => pets() });
  const [form, setForm] = useState({
    pet_id: "", vaccine_name: "", vaccine_type: "",
    batch_no: "", given_date: new Date().toISOString().slice(0, 10), next_due_date: "", notes: "",
  });
  const mut = useMutation({
    mutationFn: () => create({ data: { ...form, doctor_id: "" } as never }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["vaccinations"] }); toast.success("Recorded"); onDone(); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <DialogContent>
      <DialogHeader><DialogTitle>Record vaccine</DialogTitle></DialogHeader>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!form.pet_id) return toast.error("Select a pet"); mut.mutate(); }}>
        <Field label="Pet" required>
          <Select value={form.pet_id} onValueChange={(v) => setForm({ ...form, pet_id: v })}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>{(petsQ.data as any[])?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} — {p.owners?.name}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Vaccine name" required><Input required value={form.vaccine_name} onChange={(e) => setForm({ ...form, vaccine_name: e.target.value })} /></Field>
          <Field label="Type"><Input value={form.vaccine_type} placeholder="Rabies, DHPP…" onChange={(e) => setForm({ ...form, vaccine_type: e.target.value })} /></Field>
          <Field label="Batch no"><Input value={form.batch_no} onChange={(e) => setForm({ ...form, batch_no: e.target.value })} /></Field>
          <Field label="Given date" required><Input type="date" required value={form.given_date} onChange={(e) => setForm({ ...form, given_date: e.target.value })} /></Field>
          <Field label="Next due"><Input type="date" value={form.next_due_date} onChange={(e) => setForm({ ...form, next_due_date: e.target.value })} /></Field>
        </div>
        <Field label="Notes"><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
        <DialogFooter><Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Save"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}
