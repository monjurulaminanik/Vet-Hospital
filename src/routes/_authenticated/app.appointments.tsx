import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, NewButton, Field, DataCard, EmptyRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/page-helpers";
import { listAppointments, createAppointment, updateAppointment, deleteAppointment } from "@/lib/appointments.functions";
import { listPets } from "@/lib/pets.functions";

export const Route = createFileRoute("/_authenticated/app/appointments")({ component: Page });

const TYPES = ["consultation", "surgery", "vaccination", "followup"] as const;
const STATUSES = ["scheduled", "completed", "cancelled", "no_show"] as const;

function Page() {
  const list = useServerFn(listAppointments);
  const { data, isLoading } = useQuery({ queryKey: ["appointments"], queryFn: () => list() });
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-4">
      <PageHeader title="Appointments" description="Scheduled visits across consultations, surgeries, vaccinations, follow-ups." action={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><NewButton onClick={() => setOpen(true)} label="New appointment" /></DialogTrigger>
          <FormDialog onDone={() => setOpen(false)} />
        </Dialog>
      } />
      <DataCard>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Date / Time</TableHead><TableHead>Pet</TableHead><TableHead>Owner</TableHead>
            <TableHead>Type</TableHead><TableHead>Status</TableHead><TableHead>Complaint</TableHead>
            <TableHead className="w-32 text-right">Actions</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading && <EmptyRow cols={7} message="Loading…" />}
            {!isLoading && data?.length === 0 && <EmptyRow cols={7} />}
            {(data as any[])?.map((a) => (
              <TableRow key={a.id}>
                <TableCell>{a.date} {a.time && <span className="text-muted-foreground">{a.time}</span>}</TableCell>
                <TableCell className="font-medium capitalize">{a.pets?.name}</TableCell>
                <TableCell className="text-sm">{a.owners?.name}<div className="text-xs text-muted-foreground">{a.owners?.phone}</div></TableCell>
                <TableCell className="capitalize">{a.type}</TableCell>
                <TableCell><StatusBadge value={a.status} /></TableCell>
                <TableCell className="max-w-xs truncate text-sm text-muted-foreground">{a.chief_complaint ?? "—"}</TableCell>
                <TableCell className="text-right"><RowActions row={a} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>
    </div>
  );
}

function StatusBadge({ value }: { value: string }) {
  const v: Record<string, "default" | "secondary" | "destructive" | "outline"> = { scheduled: "default", completed: "secondary", cancelled: "destructive", no_show: "outline" };
  return <Badge variant={v[value] ?? "default"} className="capitalize">{value.replace("_", " ")}</Badge>;
}

function RowActions({ row }: { row: any }) {
  const qc = useQueryClient();
  const update = useServerFn(updateAppointment);
  const del = useServerFn(deleteAppointment);
  const mut = useMutation({ mutationFn: (status: string) => update({ data: { ...row, status, doctor_id: row.doctor_id ?? "" } as never }), onSuccess: () => { qc.invalidateQueries({ queryKey: ["appointments"] }); toast.success("Updated"); } });
  const dmut = useMutation({ mutationFn: () => del({ data: { id: row.id } }), onSuccess: () => { qc.invalidateQueries({ queryKey: ["appointments"] }); toast.success("Deleted"); } });
  return (
    <div className="flex justify-end gap-1">
      <Select value={row.status} onValueChange={(v) => mut.mutate(v)}>
        <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
        <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s.replace("_", " ")}</SelectItem>)}</SelectContent>
      </Select>
      <Button size="icon" variant="ghost" onClick={() => { if (confirm("Delete?")) dmut.mutate(); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
    </div>
  );
}

function FormDialog({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const create = useServerFn(createAppointment);
  const pets = useServerFn(listPets);
  const petsQ = useQuery({ queryKey: ["pets"], queryFn: () => pets() });
  const [form, setForm] = useState({ pet_id: "", type: "consultation", date: new Date().toISOString().slice(0, 10), time: "", chief_complaint: "", notes: "" });
  const selectedPet = (petsQ.data as any[])?.find((p) => p.id === form.pet_id);
  const mut = useMutation({
    mutationFn: () => create({ data: {
      pet_id: form.pet_id, owner_id: selectedPet?.owner_id, doctor_id: "",
      type: form.type as any, date: form.date, time: form.time,
      status: "scheduled", chief_complaint: form.chief_complaint, notes: form.notes,
    } as never }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["appointments"] }); toast.success("Created"); onDone(); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <DialogContent>
      <DialogHeader><DialogTitle>New appointment</DialogTitle></DialogHeader>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!form.pet_id) return toast.error("Select a pet"); mut.mutate(); }}>
        <Field label="Pet" required>
          <Select value={form.pet_id} onValueChange={(v) => setForm({ ...form, pet_id: v })}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>{(petsQ.data as any[])?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} — {p.owners?.name}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Type" required>
            <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{TYPES.map((t) => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Date" required><Input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
          <Field label="Time"><Input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></Field>
        </div>
        <Field label="Chief complaint"><Textarea value={form.chief_complaint} onChange={(e) => setForm({ ...form, chief_complaint: e.target.value })} /></Field>
        <Field label="Notes"><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
        <DialogFooter><Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Create"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}
