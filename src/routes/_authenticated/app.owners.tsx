import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchInput, useTextFilter } from "@/components/data-toolbar";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import {
  createOwner,
  deleteOwner,
  listOwners,
  updateOwner,
} from "@/lib/owners.functions";

export const Route = createFileRoute("/_authenticated/app/owners")({
  component: OwnersPage,
});

type Owner = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  nid: string | null;
};

function OwnersPage() {
  const list = useServerFn(listOwners);
  const { data, isLoading } = useQuery({
    queryKey: ["owners"],
    queryFn: () => list(),
  });

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Owner | null>(null);
  const { q, setQ, filtered } = useTextFilter<Owner>(data as Owner[] | undefined, (o) =>
    `${o.name} ${o.phone} ${o.email ?? ""} ${o.address ?? ""} ${o.nid ?? ""}`);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">Pet parents</h2>
          <p className="text-sm text-muted-foreground">Owners of pets in the hospital records.</p>
        </div>
        <Dialog
          open={open}
          onOpenChange={(o) => {
            setOpen(o);
            if (!o) setEditing(null);
          }}
        >
          <DialogTrigger asChild>
            <Button onClick={() => setEditing(null)}>
              <Plus className="mr-2 h-4 w-4" /> New owner
            </Button>
          </DialogTrigger>
          <OwnerFormDialog
            initial={editing}
            onDone={() => {
              setOpen(false);
              setEditing(null);
            }}
          />
        </Dialog>
      </div>

      <SearchInput value={q} onChange={setQ} placeholder="Search owners…" />

      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Address</TableHead>
                <TableHead className="w-32 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">Loading…</TableCell>
                </TableRow>
              )}
              {!isLoading && filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">No owners.</TableCell>
                </TableRow>
              )}
              {filtered.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="font-medium">
                    <Link to="/app/owners/$id" params={{ id: o.id }} className="hover:underline">{o.name}</Link>
                  </TableCell>
                  <TableCell>{o.phone}</TableCell>
                  <TableCell>{o.email ?? "—"}</TableCell>
                  <TableCell className="max-w-xs truncate">{o.address ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <RowActions
                      owner={o as Owner}
                      onEdit={() => { setEditing(o as Owner); setOpen(true); }}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}

function RowActions({ owner, onEdit }: { owner: Owner; onEdit: () => void }) {
  const qc = useQueryClient();
  const del = useServerFn(deleteOwner);
  const mut = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owners"] });
      toast.success("Owner deleted");
    },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <div className="flex justify-end gap-1">
      <Button size="icon" variant="ghost" onClick={onEdit}>
        <Pencil className="h-4 w-4" />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        onClick={() => {
          if (confirm(`Delete ${owner.name}? This removes their pets too.`)) {
            mut.mutate(owner.id);
          }
        }}
      >
        <Trash2 className="h-4 w-4 text-destructive" />
      </Button>
    </div>
  );
}

function OwnerFormDialog({
  initial,
  onDone,
}: {
  initial: Owner | null;
  onDone: () => void;
}) {
  const qc = useQueryClient();
  const create = useServerFn(createOwner);
  const update = useServerFn(updateOwner);
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    phone: initial?.phone ?? "",
    email: initial?.email ?? "",
    address: initial?.address ?? "",
    nid: initial?.nid ?? "",
  });

  useEffect(() => {
    setForm({
      name: initial?.name ?? "",
      phone: initial?.phone ?? "",
      email: initial?.email ?? "",
      address: initial?.address ?? "",
      nid: initial?.nid ?? "",
    });
  }, [initial]);

  const mut = useMutation({
    mutationFn: async () => {
      if (initial) return update({ data: { id: initial.id, ...form } });
      return create({ data: form });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["owners"] });
      toast.success(initial ? "Owner updated" : "Owner created");
      onDone();
    },
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{initial ? "Edit owner" : "New owner"}</DialogTitle>
      </DialogHeader>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          mut.mutate();
        }}
      >
        <Field label="Full name" required>
          <Input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </Field>
        <Field label="Phone" required>
          <Input
            required
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </Field>
        <Field label="Email">
          <Input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </Field>
        <Field label="Address">
          <Input
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </Field>
        <Field label="NID">
          <Input
            value={form.nid}
            onChange={(e) => setForm({ ...form, nid: e.target.value })}
          />
        </Field>
        <DialogFooter>
          <Button type="submit" disabled={mut.isPending}>
            {mut.isPending ? "Saving…" : initial ? "Save changes" : "Create owner"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label>
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      {children}
    </div>
  );
}
