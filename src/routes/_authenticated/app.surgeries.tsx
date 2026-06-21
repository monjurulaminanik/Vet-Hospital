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
import { listSurgeries, createSurgery, updateSurgery, deleteSurgery } from "@/lib/surgeries.functions";
import { listPets } from "@/lib/pets.functions";

export const Route = createFileRoute("/_authenticated/app/surgeries")({ component: Page });
const STATUSES = ["scheduled", "in_progress", "completed", "cancelled"] as const;

function Page() {
  const list = useServerFn(listSurgeries);
  const { data, isLoading } = useQuery({ queryKey: ["surgeries"], queryFn: () => list() });
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-4">
      <PageHeader title="Surgeries" description="Scheduled and completed surgical procedures." action={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><NewButton onClick={() => setOpen(true)} label="Schedule surgery" /></DialogTrigger>
          <FormDialog onDone={() => setOpen(false)} />
        </Dialog>
      } />
      <DataCard>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Scheduled</TableHead><TableHead>Pet</TableHead><TableHead>Type</TableHead>
            <TableHead>Status</TableHead><TableHead>Anesthesia</TableHead>
            <TableHead className="w-44 text-right">Actions</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading && <EmptyRow cols={6} message="Loading…" />}
            {!isLoading && data?.length === 0 && <EmptyRow cols={6} />}
            {(data as any[])?.map((s) => <Row key={s.id} s={s} />)}
          </TableBody>
        </Table>
      </DataCard>
    </div>
  );
}

function Row({ s }: { s: any }) {
  const qc = useQueryClient();
  const update = useServerFn(updateSurgery);
  const del = useServerFn(deleteSurgery);
  const mut = useMutation({ mutationFn: (status: string) => update({ data: { ...s, status, lead_surgeon_id: s.lead_surgeon_id ?? "" } as never }), onSuccess: () => qc.invalidateQueries({ queryKey: ["surgeries"] }) });
  const dmut = useMutation({ mutationFn: () => del({ data: { id: s.id } }), onSuccess: () => { qc.invalidateQueries({ queryKey: ["surgeries"] }); toast.success("Deleted"); } });
  return (
    <TableRow>
      <TableCell>{new Date(s.scheduled_date).toLocaleString()}</TableCell>
      <TableCell className="font-medium">{s.pets?.name}<div className="text-xs text-muted-foreground">{s.pets?.owners?.name}</div></TableCell>
      <TableCell>{s.surgery_type}</TableCell>
      <TableCell><Badge variant="outline" className="capitalize">{s.status.replace("_", " ")}</Badge></TableCell>
      <TableCell className="text-sm">{s.anesthesia_type ?? "—"}</TableCell>
      <TableCell className="text-right">
        <div className="flex justify-end gap-1">
          <Select value={s.status} onValueChange={(v) => mut.mutate(v)}>
            <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
            <SelectContent>{STATUSES.map((x) => <SelectItem key={x} value={x} className="capitalize">{x.replace("_", " ")}</SelectItem>)}</SelectContent>
          </Select>
          <Button size="icon" variant="ghost" onClick={() => { if (confirm("Delete?")) dmut.mutate(); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

function FormDialog({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const create = useServerFn(createSurgery);
  const pets = useServerFn(listPets);
  const petsQ = useQuery({ queryKey: ["pets"], queryFn: () => pets() });
  const [form, setForm] = useState({
    pet_id: "", surgery_type: "",
    scheduled_date: new Date().toISOString().slice(0, 16),
    duration_min: "", anesthesia_type: "", pre_op_notes: "",
  });
  const mut = useMutation({
    mutationFn: () => create({ data: {
      pet_id: form.pet_id, lead_surgeon_id: "",
      surgery_type: form.surgery_type,
      scheduled_date: new Date(form.scheduled_date).toISOString(),
      actual_date: "",
      duration_min: form.duration_min === "" ? null : Number(form.duration_min),
      status: "scheduled", pre_op_notes: form.pre_op_notes,
      post_op_notes: "", anesthesia_type: form.anesthesia_type, complications: "",
    } as never }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["surgeries"] }); toast.success("Scheduled"); onDone(); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <DialogContent>
      <DialogHeader><DialogTitle>Schedule surgery</DialogTitle></DialogHeader>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!form.pet_id) return toast.error("Select a pet"); mut.mutate(); }}>
        <Field label="Pet" required>
          <Select value={form.pet_id} onValueChange={(v) => setForm({ ...form, pet_id: v })}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>{(petsQ.data as any[])?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} — {p.owners?.name}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Surgery type" required><Input required value={form.surgery_type} onChange={(e) => setForm({ ...form, surgery_type: e.target.value })} /></Field>
          <Field label="Scheduled" required><Input type="datetime-local" required value={form.scheduled_date} onChange={(e) => setForm({ ...form, scheduled_date: e.target.value })} /></Field>
          <Field label="Duration (min)"><Input type="number" value={form.duration_min} onChange={(e) => setForm({ ...form, duration_min: e.target.value })} /></Field>
          <Field label="Anesthesia"><Input value={form.anesthesia_type} onChange={(e) => setForm({ ...form, anesthesia_type: e.target.value })} /></Field>
        </div>
        <Field label="Pre-op notes"><Textarea value={form.pre_op_notes} onChange={(e) => setForm({ ...form, pre_op_notes: e.target.value })} /></Field>
        <DialogFooter><Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Schedule"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}
