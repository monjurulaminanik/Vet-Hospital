import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { PageHeader, NewButton, Field, DataCard, EmptyRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/page-helpers";
import { listStaff, createStaff, updateStaff, deleteStaff } from "@/lib/staff.functions";

export const Route = createFileRoute("/_authenticated/app/staff")({ component: StaffPage });

type Staff = { id: string; name: string; staff_role: string; phone: string | null; email: string | null; specialization: string | null; joining_date: string | null; salary: number | null; is_active: boolean };

function StaffPage() {
  const list = useServerFn(listStaff);
  const { data, isLoading } = useQuery({ queryKey: ["staff"], queryFn: () => list() });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Staff | null>(null);
  return (
    <div className="space-y-4">
      <PageHeader title="Staff" description="Hospital team — doctors, groomers, lab techs, reception." action={
        <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setEditing(null); }}>
          <DialogTrigger asChild><NewButton onClick={() => setEditing(null)} label="New staff" /></DialogTrigger>
          <FormDialog initial={editing} onDone={() => { setOpen(false); setEditing(null); }} />
        </Dialog>
      } />
      <DataCard>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Name</TableHead><TableHead>Role</TableHead><TableHead>Phone</TableHead>
            <TableHead>Specialization</TableHead><TableHead>Status</TableHead>
            <TableHead className="w-24 text-right">Actions</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading && <EmptyRow cols={6} message="Loading…" />}
            {!isLoading && data?.length === 0 && <EmptyRow cols={6} />}
            {(data as Staff[] | undefined)?.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell className="capitalize">{s.staff_role}</TableCell>
                <TableCell>{s.phone ?? "—"}</TableCell>
                <TableCell>{s.specialization ?? "—"}</TableCell>
                <TableCell>{s.is_active ? <Badge>Active</Badge> : <Badge variant="secondary">Inactive</Badge>}</TableCell>
                <TableCell className="text-right">
                  <RowActions row={s} onEdit={() => { setEditing(s); setOpen(true); }} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>
    </div>
  );
}

function RowActions({ row, onEdit }: { row: Staff; onEdit: () => void }) {
  const qc = useQueryClient();
  const del = useServerFn(deleteStaff);
  const mut = useMutation({ mutationFn: (id: string) => del({ data: { id } }), onSuccess: () => { qc.invalidateQueries({ queryKey: ["staff"] }); toast.success("Deleted"); }, onError: (e) => toast.error((e as Error).message) });
  return (
    <div className="flex justify-end gap-1">
      <Button size="icon" variant="ghost" onClick={onEdit}><Pencil className="h-4 w-4" /></Button>
      <Button size="icon" variant="ghost" onClick={() => { if (confirm(`Delete ${row.name}?`)) mut.mutate(row.id); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
    </div>
  );
}

function FormDialog({ initial, onDone }: { initial: Staff | null; onDone: () => void }) {
  const qc = useQueryClient();
  const create = useServerFn(createStaff);
  const update = useServerFn(updateStaff);
  const [form, setForm] = useState({
    name: initial?.name ?? "", staff_role: initial?.staff_role ?? "doctor",
    phone: initial?.phone ?? "", email: initial?.email ?? "",
    specialization: initial?.specialization ?? "",
    joining_date: initial?.joining_date ?? "",
    salary: initial?.salary?.toString() ?? "",
    is_active: initial?.is_active ?? true,
  });
  useEffect(() => {
    setForm({
      name: initial?.name ?? "", staff_role: initial?.staff_role ?? "doctor",
      phone: initial?.phone ?? "", email: initial?.email ?? "",
      specialization: initial?.specialization ?? "",
      joining_date: initial?.joining_date ?? "",
      salary: initial?.salary?.toString() ?? "",
      is_active: initial?.is_active ?? true,
    });
  }, [initial]);
  const mut = useMutation({
    mutationFn: async () => {
      const p = { ...form, salary: form.salary === "" ? null : Number(form.salary) };
      if (initial) return update({ data: { id: initial.id, ...p } as never });
      return create({ data: p as never });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["staff"] }); toast.success(initial ? "Updated" : "Created"); onDone(); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <DialogContent>
      <DialogHeader><DialogTitle>{initial ? "Edit staff" : "New staff"}</DialogTitle></DialogHeader>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Name" required><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Role" required><Input required value={form.staff_role} placeholder="doctor, groomer, lab_tech…" onChange={(e) => setForm({ ...form, staff_role: e.target.value })} /></Field>
          <Field label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Specialization"><Input value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} /></Field>
          <Field label="Joining date"><Input type="date" value={form.joining_date} onChange={(e) => setForm({ ...form, joining_date: e.target.value })} /></Field>
          <Field label="Salary"><Input type="number" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} /></Field>
          <Field label="Active"><div className="flex items-center h-10"><Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} /></div></Field>
        </div>
        <DialogFooter><Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Save"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}
