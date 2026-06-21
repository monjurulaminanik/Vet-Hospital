import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, NewButton, Field, DataCard, EmptyRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/page-helpers";
import { listGrooming, createGrooming, updateGroomingStatus, deleteGrooming } from "@/lib/grooming.functions";
import { listPets } from "@/lib/pets.functions";

export const Route = createFileRoute("/_authenticated/app/services")({ component: Page });
const SERVICE_TYPES = ["bath", "haircut", "nail_trim", "ear_clean", "full_grooming", "other"] as const;
const STATUSES = ["booked", "in_progress", "completed", "cancelled"] as const;

function Page() {
  const list = useServerFn(listGrooming);
  const { data, isLoading } = useQuery({ queryKey: ["grooming"], queryFn: () => list() });
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-4">
      <PageHeader title="Grooming" description="GF — bath, haircut, nail trim, full grooming." action={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><NewButton onClick={() => setOpen(true)} label="Book grooming" /></DialogTrigger>
          <FormDialog onDone={() => setOpen(false)} />
        </Dialog>
      } />
      <DataCard>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Scheduled</TableHead><TableHead>Pet</TableHead>
            <TableHead>Services</TableHead><TableHead>Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-44 text-right">Actions</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading && <EmptyRow cols={6} message="Loading…" />}
            {!isLoading && data?.length === 0 && <EmptyRow cols={6} />}
            {(data as any[])?.map((g) => <Row key={g.id} g={g} />)}
          </TableBody>
        </Table>
      </DataCard>
    </div>
  );
}

function Row({ g }: { g: any }) {
  const qc = useQueryClient();
  const upd = useServerFn(updateGroomingStatus);
  const del = useServerFn(deleteGrooming);
  const mut = useMutation({ mutationFn: (status: any) => upd({ data: { id: g.id, status } }), onSuccess: () => qc.invalidateQueries({ queryKey: ["grooming"] }) });
  const dmut = useMutation({ mutationFn: () => del({ data: { id: g.id } }), onSuccess: () => qc.invalidateQueries({ queryKey: ["grooming"] }) });
  return (
    <TableRow>
      <TableCell>{g.scheduled_date} {g.scheduled_time && <span className="text-muted-foreground">{g.scheduled_time}</span>}</TableCell>
      <TableCell className="font-medium">{g.pets?.name}<div className="text-xs text-muted-foreground">{g.owners?.name}</div></TableCell>
      <TableCell className="space-x-1">{g.grooming_service_items?.map((i: any) => <Badge key={i.id} variant="outline" className="capitalize">{i.service_type.replace("_", " ")}</Badge>)}</TableCell>
      <TableCell>৳ {Number(g.total_amount).toFixed(0)}</TableCell>
      <TableCell><Badge variant="secondary" className="capitalize">{g.status.replace("_", " ")}</Badge></TableCell>
      <TableCell className="text-right">
        <div className="flex justify-end gap-1">
          <Select value={g.status} onValueChange={(v) => mut.mutate(v)}>
            <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
            <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s.replace("_", " ")}</SelectItem>)}</SelectContent>
          </Select>
          <Button size="icon" variant="ghost" onClick={() => { if (confirm("Delete?")) dmut.mutate(); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

function FormDialog({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const create = useServerFn(createGrooming);
  const pets = useServerFn(listPets);
  const petsQ = useQuery({ queryKey: ["pets"], queryFn: () => pets() });
  const [petId, setPetId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState("");
  const [items, setItems] = useState<{ service_type: string; price: string }[]>([{ service_type: "bath", price: "500" }]);
  const selectedPet = (petsQ.data as any[])?.find((p) => p.id === petId);
  const mut = useMutation({
    mutationFn: () => create({ data: {
      pet_id: petId, owner_id: selectedPet?.owner_id,
      scheduled_date: date, scheduled_time: time,
      status: "booked", notes: "",
      items: items.map((i) => ({ service_type: i.service_type as any, price: Number(i.price) })),
    } as never }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["grooming"] }); toast.success("Booked"); onDone(); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <DialogContent className="max-w-xl">
      <DialogHeader><DialogTitle>Book grooming</DialogTitle></DialogHeader>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!petId) return toast.error("Select a pet"); mut.mutate(); }}>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Pet" required>
            <Select value={petId} onValueChange={setPetId}>
              <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>{(petsQ.data as any[])?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} — {p.owners?.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Date" required><Input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Time"><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Field label="Services" required><span /></Field>
            <Button type="button" size="sm" variant="outline" onClick={() => setItems([...items, { service_type: "bath", price: "0" }])}><Plus className="h-3 w-3 mr-1" /> Add</Button>
          </div>
          {items.map((it, i) => (
            <div key={i} className="flex gap-2">
              <Select value={it.service_type} onValueChange={(v) => { const c = [...items]; c[i].service_type = v; setItems(c); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{SERVICE_TYPES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s.replace("_", " ")}</SelectItem>)}</SelectContent>
              </Select>
              <Input type="number" placeholder="Price" className="w-32" value={it.price} onChange={(e) => { const c = [...items]; c[i].price = e.target.value; setItems(c); }} />
              <Button type="button" size="icon" variant="ghost" onClick={() => setItems(items.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          <p className="text-sm font-medium text-right">Total: ৳ {items.reduce((s, i) => s + (Number(i.price) || 0), 0)}</p>
        </div>
        <DialogFooter><Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Book"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}
