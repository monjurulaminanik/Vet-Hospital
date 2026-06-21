import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Check, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, NewButton, Field, DataCard, EmptyRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/page-helpers";
import { SearchInput, useTextFilter } from "@/components/data-toolbar";
import { listNotifications, createNotification, markNotificationStatus, deleteNotification } from "@/lib/notifications.functions";

export const Route = createFileRoute("/_authenticated/app/notifications")({ component: Page });
const TYPES = ["appointment_reminder", "vaccine_due", "followup", "admission_alert"] as const;
const CHANNELS = ["whatsapp", "sms", "email"] as const;

function Page() {
  const list = useServerFn(listNotifications);
  const mark = useServerFn(markNotificationStatus);
  const del = useServerFn(deleteNotification);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["notifications"], queryFn: () => list() });
  const [open, setOpen] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { q, setQ, filtered } = useTextFilter<any>(data as any[] | undefined, (n) =>
    `${n.type} ${n.channel} ${n.recipient_phone ?? ""} ${n.message} ${n.status}`);

  const markMut = useMutation({
    mutationFn: (v: { id: string; status: "sent" | "failed" | "pending" }) => mark({ data: v }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["notifications"] }); toast.success("Updated"); },
    onError: (e) => toast.error((e as Error).message),
  });
  const delMut = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["notifications"] }); toast.success("Deleted"); },
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <div className="space-y-4">
      <PageHeader title="Notifications" description="Outbound reminders. Provider integration arrives in batch 2." action={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><NewButton onClick={() => setOpen(true)} label="Queue notification" /></DialogTrigger>
          <FormDialog onDone={() => setOpen(false)} />
        </Dialog>
      } />
      <SearchInput value={q} onChange={setQ} placeholder="Search notifications…" />
      <DataCard>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Type</TableHead><TableHead>Channel</TableHead><TableHead>To</TableHead>
            <TableHead>Message</TableHead><TableHead>Status</TableHead><TableHead>Scheduled</TableHead>
            <TableHead className="w-32 text-right">Actions</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading && <EmptyRow cols={7} message="Loading…" />}
            {!isLoading && filtered.length === 0 && <EmptyRow cols={7} />}
            {filtered.map((n) => (
              <TableRow key={n.id}>
                <TableCell className="capitalize">{n.type.replace("_", " ")}</TableCell>
                <TableCell className="capitalize">{n.channel}</TableCell>
                <TableCell>{n.recipient_phone}</TableCell>
                <TableCell className="max-w-md truncate text-sm">{n.message}</TableCell>
                <TableCell><Badge variant={n.status === "sent" ? "secondary" : n.status === "failed" ? "destructive" : "default"} className="capitalize">{n.status}</Badge></TableCell>
                <TableCell className="text-sm text-muted-foreground">{n.scheduled_at ? new Date(n.scheduled_at).toLocaleString() : "—"}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    {n.status !== "sent" && <Button size="icon" variant="ghost" title="Mark sent" onClick={() => markMut.mutate({ id: n.id, status: "sent" })}><Check className="h-4 w-4 text-green-600" /></Button>}
                    {n.status !== "failed" && <Button size="icon" variant="ghost" title="Mark failed" onClick={() => markMut.mutate({ id: n.id, status: "failed" })}><X className="h-4 w-4 text-destructive" /></Button>}
                    <Button size="icon" variant="ghost" title="Delete" onClick={() => { if (confirm("Delete?")) delMut.mutate(n.id); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>
    </div>
  );
}

function FormDialog({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const create = useServerFn(createNotification);
  const [form, setForm] = useState({ type: "appointment_reminder", channel: "whatsapp", recipient_phone: "", message: "", scheduled_at: "" });
  const mut = useMutation({
    mutationFn: () => create({ data: form as never }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["notifications"] }); toast.success("Queued"); onDone(); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <DialogContent>
      <DialogHeader><DialogTitle>Queue notification</DialogTitle></DialogHeader>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type" required>
            <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{TYPES.map((t) => <SelectItem key={t} value={t} className="capitalize">{t.replace("_", " ")}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Channel" required>
            <Select value={form.channel} onValueChange={(v) => setForm({ ...form, channel: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{CHANNELS.map((c) => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
        </div>
        <Field label="Recipient phone" required><Input required value={form.recipient_phone} onChange={(e) => setForm({ ...form, recipient_phone: e.target.value })} /></Field>
        <Field label="Message" required><Textarea required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></Field>
        <Field label="Scheduled for"><Input type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} /></Field>
        <DialogFooter><Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Queue"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}
