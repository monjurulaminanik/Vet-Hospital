import { createFileRoute, Link } from "@tanstack/react-router";
import { SearchInput, useTextFilter } from "@/components/data-toolbar";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { listOwners } from "@/lib/owners.functions";
import {
  createPet,
  deletePet,
  listPets,
  updatePet,
} from "@/lib/pets.functions";
import { FileUpload } from "@/components/file-upload";

export const Route = createFileRoute("/_authenticated/app/patients")({
  component: PatientsPage,
});

const SPECIES = ["dog", "cat", "bird", "rabbit", "other"] as const;
type Species = (typeof SPECIES)[number];

type Pet = {
  id: string;
  owner_id: string;
  name: string;
  species: Species;
  breed: string | null;
  age: number | null;
  weight_kg: number | null;
  gender: "male" | "female" | null;
  color: string | null;
  is_admitted: boolean;
  profile_photo_url: string | null;
  owners?: { id: string; name: string; phone: string } | null;
};

function PatientsPage() {
  const list = useServerFn(listPets);
  const { data, isLoading } = useQuery({
    queryKey: ["pets"],
    queryFn: () => list(),
  });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Pet | null>(null);
  const { q, setQ, filtered } = useTextFilter<Pet>(data as Pet[] | undefined, (p) =>
    `${p.name} ${p.species} ${p.breed ?? ""} ${p.owners?.name ?? ""} ${p.owners?.phone ?? ""}`);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Patients</h2>
          <p className="text-sm text-muted-foreground">
            Pets registered at Sylhet Pet Care.
          </p>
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
              <Plus className="mr-2 h-4 w-4" /> New patient
            </Button>
          </DialogTrigger>
          <PetFormDialog
            initial={editing}
            onDone={() => {
              setOpen(false);
              setEditing(null);
            }}
          />
        </Dialog>
      </div>

      <SearchInput value={q} onChange={setQ} placeholder="Search patients…" />

      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Species</TableHead>
              <TableHead>Breed</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Age / Wt</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-32 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground">
                  Loading…
                </TableCell>
              </TableRow>
            )}
            {!isLoading && filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground">
                  No patients.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((p) => {
              const pet = p as unknown as Pet;
              return (
                <TableRow key={pet.id}>
                  <TableCell className="font-medium capitalize">
                    <Link to="/app/patients/$id" params={{ id: pet.id }} className="flex items-center gap-2 hover:underline">
                      {pet.profile_photo_url ? (
                        <img src={pet.profile_photo_url} alt="" className="h-8 w-8 rounded-full object-cover" />
                      ) : (
                        <span className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-xs">{pet.name[0]?.toUpperCase()}</span>
                      )}
                      <span>{pet.name}</span>
                    </Link>
                  </TableCell>
                  <TableCell className="capitalize">{pet.species}</TableCell>
                  <TableCell>{pet.breed ?? "—"}</TableCell>
                  <TableCell>
                    {pet.owners ? (
                      <div className="text-sm">
                        <div>{pet.owners.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {pet.owners.phone}
                        </div>
                      </div>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {pet.age ?? "—"}y · {pet.weight_kg ?? "—"}kg
                  </TableCell>
                  <TableCell>
                    {pet.is_admitted ? (
                      <Badge>Admitted</Badge>
                    ) : (
                      <Badge variant="secondary">Outpatient</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <RowActions
                      pet={pet}
                      onEdit={() => {
                        setEditing(pet);
                        setOpen(true);
                      }}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        </div>
      </Card>
    </div>
  );
}

function RowActions({ pet, onEdit }: { pet: Pet; onEdit: () => void }) {
  const qc = useQueryClient();
  const del = useServerFn(deletePet);
  const mut = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pets"] });
      toast.success("Patient deleted");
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
          if (confirm(`Delete patient ${pet.name}?`)) mut.mutate(pet.id);
        }}
      >
        <Trash2 className="h-4 w-4 text-destructive" />
      </Button>
    </div>
  );
}

function PetFormDialog({
  initial,
  onDone,
}: {
  initial: Pet | null;
  onDone: () => void;
}) {
  const qc = useQueryClient();
  const owners = useServerFn(listOwners);
  const ownersQ = useQuery({ queryKey: ["owners"], queryFn: () => owners() });
  const create = useServerFn(createPet);
  const update = useServerFn(updatePet);

  const [form, setForm] = useState({
    owner_id: initial?.owner_id ?? "",
    name: initial?.name ?? "",
    species: (initial?.species ?? "dog") as Species,
    breed: initial?.breed ?? "",
    age: initial?.age?.toString() ?? "",
    weight_kg: initial?.weight_kg?.toString() ?? "",
    gender: (initial?.gender ?? "") as "" | "male" | "female",
    color: initial?.color ?? "",
    profile_photo_url: initial?.profile_photo_url ?? "",
  });

  useEffect(() => {
    setForm({
      owner_id: initial?.owner_id ?? "",
      name: initial?.name ?? "",
      species: (initial?.species ?? "dog") as Species,
      breed: initial?.breed ?? "",
      age: initial?.age?.toString() ?? "",
      weight_kg: initial?.weight_kg?.toString() ?? "",
      gender: (initial?.gender ?? "") as "" | "male" | "female",
      color: initial?.color ?? "",
      profile_photo_url: initial?.profile_photo_url ?? "",
    });
  }, [initial]);

  const mut = useMutation({
    mutationFn: async () => {
      const payload = {
        owner_id: form.owner_id,
        name: form.name,
        species: form.species,
        breed: form.breed,
        age: form.age === "" ? null : Number(form.age),
        weight_kg: form.weight_kg === "" ? null : Number(form.weight_kg),
        gender: form.gender === "" ? null : form.gender,
        color: form.color,
        profile_photo_url: form.profile_photo_url,
      };
      if (initial) return update({ data: { id: initial.id, ...payload } as never });
      return create({ data: payload as never });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pets"] });
      toast.success(initial ? "Patient updated" : "Patient created");
      onDone();
    },
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <DialogContent className="max-w-lg">
      <DialogHeader>
        <DialogTitle>{initial ? "Edit patient" : "New patient"}</DialogTitle>
      </DialogHeader>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.owner_id) {
            toast.error("Select an owner first");
            return;
          }
          mut.mutate();
        }}
      >
        <Field label="Owner" required>
          <Select
            value={form.owner_id}
            onValueChange={(v) => setForm({ ...form, owner_id: v })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select pet parent" />
            </SelectTrigger>
            <SelectContent>
              {ownersQ.data?.map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.name} — {o.phone}
                </SelectItem>
              ))}
              {ownersQ.data?.length === 0 && (
                <div className="px-2 py-1.5 text-sm text-muted-foreground">
                  Create an owner first.
                </div>
              )}
            </SelectContent>
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Pet name" required>
            <Input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <Field label="Species" required>
            <Select
              value={form.species}
              onValueChange={(v) => setForm({ ...form, species: v as Species })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SPECIES.map((s) => (
                  <SelectItem key={s} value={s} className="capitalize">
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Breed">
            <Input
              value={form.breed}
              onChange={(e) => setForm({ ...form, breed: e.target.value })}
            />
          </Field>
          <Field label="Color">
            <Input
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
            />
          </Field>
          <Field label="Age (years)">
            <Input
              type="number"
              step="0.1"
              value={form.age}
              onChange={(e) => setForm({ ...form, age: e.target.value })}
            />
          </Field>
          <Field label="Weight (kg)">
            <Input
              type="number"
              step="0.1"
              value={form.weight_kg}
              onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
            />
          </Field>
          <Field label="Gender">
            <Select
              value={form.gender}
              onValueChange={(v) =>
                setForm({ ...form, gender: v as "" | "male" | "female" })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="—" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="male">Male</SelectItem>
                <SelectItem value="female">Female</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Field label="Photo">
          <div className="flex items-center gap-3">
            {form.profile_photo_url ? (
              <img src={form.profile_photo_url} alt="" className="h-12 w-12 rounded-md object-cover" />
            ) : (
              <div className="h-12 w-12 rounded-md bg-muted" />
            )}
            <FileUpload
              prefix="pets"
              accept="image/*"
              label={form.profile_photo_url ? "Replace" : "Upload"}
              onUploaded={(url) => setForm((f) => ({ ...f, profile_photo_url: url }))}
            />
            {form.profile_photo_url && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setForm((f) => ({ ...f, profile_photo_url: "" }))}>
                Remove
              </Button>
            )}
          </div>
        </Field>
        <DialogFooter>
          <Button type="submit" disabled={mut.isPending}>
            {mut.isPending ? "Saving…" : initial ? "Save changes" : "Create patient"}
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
