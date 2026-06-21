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
import { listConsultations, createConsultation, deleteConsultation } from "@/lib/consultations.functions";
import { listPets } from "@/lib/pets.functions";

export const Route = createFileRoute("/_authenticated/app/consultations")({ component: Page });

function Page() {
  const list = useServerFn(listConsultations);
  const { data, isLoading } = useQuery({ queryKey: ["consultations"], queryFn: () => list() });
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-4">
      <PageHeader title="Consultations" description="Clinical visits, symptoms, diagnosis, follow-up." action={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><NewButton onClick={() => setOpen(true)} label="New consultation" /></DialogTrigger>
          <FormDialog onDone={() => setOpen(false)} />
        </Dialog>
      } />
      <DataCard>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Date</TableHead><TableHead>Pet</TableHead>
            <TableHead>Symptoms</TableHead><TableHead>Diagnosis</TableHead>
            <TableHead>Follow-up</TableHead>
            <TableHead className="w-20 text-right">Actions</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading && <EmptyRow cols={6} message="Loading…" />}
            {!isLoading && data?.length === 0 && <EmptyRow cols={6} />}
            {(data as any[])?.map((c) => <Row key={c.id} c={c} />)}
          </TableBody>
        </Table>
      </DataCard>
    </div>
  );
}

function Row({ c }: { c: any }) {
  const qc = useQueryClient();
  const del = useServerFn(deleteConsultation);
  const mut = useMutation({ mutationFn: () => del({ data: { id: c.id } }), onSuccess: () => { qc.invalidateQueries({ queryKey: ["consultations"] }); toast.success("Deleted"); } });
  return (
    <TableRow>
      <TableCell>{c.visit_date}</TableCell>
      <TableCell className="font-medium">{c.pets?.name}<div className="text-xs text-muted-foreground">{c.pets?.owners?.name}</div></TableCell>
      <TableCell className="text-sm">{(c.symptoms ?? []).join(", ") || "—"}</TableCell>
      <TableCell className="max-w-xs truncate text-sm">{c.diagnosis ?? "—"}</TableCell>
      <TableCell className="text-sm text-muted-foreground">{c.follow_up_date ?? "—"}</TableCell>
      <TableCell className="text-right"><Button size="icon" variant="ghost" onClick={() => { if (confirm("Delete?")) mut.mutate(); }}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell>
    </TableRow>
  );
}

function FormDialog({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const create = useServerFn(createConsultation);
  const pets = useServerFn(listPets);
  const petsQ = useQuery({ queryKey: ["pets"], queryFn: () => pets() });
  const [form, setForm] = useState({
    pet_id: "", visit_date: new Date().toISOString().slice(0, 10),
    weight: "", temperature: "", symptoms: "", diagnosis: "", clinical_notes: "", follow_up_date: "",
  });
  const mut = useMutation({
    mutationFn: () => create({ data: {
      pet_id: form.pet_id, appointment_id: "", doctor_id: "",
      visit_date: form.visit_date,
      weight: form.weight === "" ? null : Number(form.weight),
      temperature: form.temperature === "" ? null : Number(form.temperature),
      symptoms: form.symptoms.split(",").map((s) => s.trim()).filter(Boolean),
      diagnosis: form.diagnosis, clinical_notes: form.clinical_notes, follow_up_date: form.follow_up_date,
    } as never }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["consultations"] }); toast.success("Created"); onDone(); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <DialogContent className="max-w-xl">
      <DialogHeader><DialogTitle>New consultation</DialogTitle></DialogHeader>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!form.pet_id) return toast.error("Select a pet"); mut.mutate(); }}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Pet" required>
            <Select value={form.pet_id} onValueChange={(v) => setForm({ ...form, pet_id: v })}>
              <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>{(petsQ.data as any[])?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} — {p.owners?.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Visit date" required><Input type="date" required value={form.visit_date} onChange={(e) => setForm({ ...form, visit_date: e.target.value })} /></Field>
          <Field label="Weight (kg)"><Input type="number" step="0.1" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} /></Field>
          <Field label="Temperature (°C)"><Input type="number" step="0.1" value={form.temperature} onChange={(e) => setForm({ ...form, temperature: e.target.value })} /></Field>
        </div>
        <Field label="Symptoms (comma-separated)"><Input value={form.symptoms} onChange={(e) => setForm({ ...form, symptoms: e.target.value })} /></Field>
        <Field label="Diagnosis"><Textarea value={form.diagnosis} onChange={(e) => setForm({ ...form, diagnosis: e.target.value })} /></Field>
        <Field label="Clinical notes"><Textarea value={form.clinical_notes} onChange={(e) => setForm({ ...form, clinical_notes: e.target.value })} /></Field>
        <Field label="Follow-up date"><Input type="date" value={form.follow_up_date} onChange={(e) => setForm({ ...form, follow_up_date: e.target.value })} /></Field>
        <DialogFooter><Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Create"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}
