import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Trash2, FlaskRound, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, NewButton, Field, DataCard, EmptyRow, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/page-helpers";
import { FileUpload } from "@/components/file-upload";
import { listLabOrders, createLabOrder, updateTestStatus, deleteLabOrder, createLabResult } from "@/lib/lab.functions";
import { listPets } from "@/lib/pets.functions";

export const Route = createFileRoute("/_authenticated/app/lab")({ component: Page });
const TEST_STATUSES = ["pending", "sample_collected", "processing", "completed"] as const;
const VALUE_STATUSES = ["normal", "low", "high", "critical"] as const;

function Page() {
  const list = useServerFn(listLabOrders);
  const { data, isLoading } = useQuery({ queryKey: ["lab"], queryFn: () => list() });
  const [open, setOpen] = useState(false);
  const [resultFor, setResultFor] = useState<any | null>(null);
  return (
    <div className="space-y-4">
      <PageHeader title="Lab" description="Lab orders and test results." action={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><NewButton onClick={() => setOpen(true)} label="New order" /></DialogTrigger>
          <FormDialog onDone={() => setOpen(false)} />
        </Dialog>
      } />
      <DataCard>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Date</TableHead><TableHead>Pet</TableHead>
            <TableHead>Tests</TableHead><TableHead>Result</TableHead>
            <TableHead className="w-40 text-right">Actions</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading && <EmptyRow cols={5} message="Loading…" />}
            {!isLoading && data?.length === 0 && <EmptyRow cols={5} />}
            {(data as any[])?.map((o) => <Row key={o.id} o={o} onResult={() => setResultFor(o)} />)}
          </TableBody>
        </Table>
      </DataCard>
      <Dialog open={!!resultFor} onOpenChange={(o) => !o && setResultFor(null)}>
        {resultFor && <ResultDialog order={resultFor} onDone={() => setResultFor(null)} />}
      </Dialog>
    </div>
  );
}

function Row({ o, onResult }: { o: any; onResult: () => void }) {
  const qc = useQueryClient();
  const upd = useServerFn(updateTestStatus);
  const del = useServerFn(deleteLabOrder);
  const dmut = useMutation({ mutationFn: () => del({ data: { id: o.id } }), onSuccess: () => qc.invalidateQueries({ queryKey: ["lab"] }) });
  const tmut = useMutation({ mutationFn: ({ id, status }: { id: string; status: any }) => upd({ data: { id, status } }), onSuccess: () => qc.invalidateQueries({ queryKey: ["lab"] }) });
  const result = o.lab_results?.[0];
  return (
    <TableRow>
      <TableCell>{new Date(o.order_date).toLocaleDateString()}</TableCell>
      <TableCell className="font-medium">{o.pets?.name}<div className="text-xs text-muted-foreground">{o.pets?.owners?.name}</div></TableCell>
      <TableCell>
        <div className="space-y-1">
          {o.lab_order_tests?.map((t: any) => (
            <div key={t.id} className="flex items-center gap-2 text-sm">
              <span className="flex-1">{t.test_name}</span>
              <Select value={t.status} onValueChange={(v) => tmut.mutate({ id: t.id, status: v })}>
                <SelectTrigger className="h-7 w-40"><SelectValue /></SelectTrigger>
                <SelectContent>{TEST_STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s.replace("_", " ")}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          ))}
          {!o.lab_order_tests?.length && <Badge variant="outline">No tests</Badge>}
        </div>
      </TableCell>
      <TableCell>
        {result ? (
          <div className="text-sm">
            <Badge className="gap-1"><CheckCircle2 className="h-3 w-3" /> Reported</Badge>
            <div className="text-xs text-muted-foreground mt-1">{result.lab_result_values?.length ?? 0} values</div>
            {result.report_file_url && <a className="text-xs underline" href={result.report_file_url} target="_blank" rel="noreferrer">PDF</a>}
          </div>
        ) : <Badge variant="outline">Pending</Badge>}
      </TableCell>
      <TableCell className="text-right">
        {!result && <Button size="sm" variant="outline" onClick={onResult}><FlaskRound className="h-3 w-3 mr-1" /> Result</Button>}
        <Button size="icon" variant="ghost" onClick={() => { if (confirm("Delete order?")) dmut.mutate(); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
      </TableCell>
    </TableRow>
  );
}

function ResultDialog({ order, onDone }: { order: any; onDone: () => void }) {
  const qc = useQueryClient();
  const create = useServerFn(createLabResult);
  const [reportUrl, setReportUrl] = useState("");
  const [remarks, setRemarks] = useState("");
  const [values, setValues] = useState(
    (order.lab_order_tests ?? []).map((t: any) => ({
      test_name: t.test_name, parameter: "", value: "", unit: "", normal_range: "", status: "normal" as const,
    }))
  );
  const mut = useMutation({
    mutationFn: () => create({ data: {
      lab_order_id: order.id, pet_id: order.pet_id,
      report_file_url: reportUrl, remarks,
      values: values.filter((v: any) => v.value || v.parameter),
    } as never }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["lab"] }); toast.success("Result saved"); onDone(); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <DialogContent className="max-w-3xl">
      <DialogHeader><DialogTitle>Lab result — {order.pets?.name}</DialogTitle></DialogHeader>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}>
        <div className="flex items-end gap-2">
          <div className="flex-1"><Field label="Report file URL"><Input value={reportUrl} onChange={(e) => setReportUrl(e.target.value)} placeholder="Or upload below" /></Field></div>
          <FileUpload prefix="lab-reports" accept="application/pdf,image/*" onUploaded={(url) => setReportUrl(url)} label="Upload PDF" />
        </div>
        <div className="space-y-2">
          <div className="text-sm font-medium">Test values</div>
          {values.map((v: any, i: number) => (
            <div key={i} className="grid grid-cols-12 gap-2 rounded border p-2">
              <Input className="col-span-3" placeholder="Test" value={v.test_name} onChange={(e) => { const c = [...values]; c[i].test_name = e.target.value; setValues(c); }} />
              <Input className="col-span-2" placeholder="Parameter" value={v.parameter} onChange={(e) => { const c = [...values]; c[i].parameter = e.target.value; setValues(c); }} />
              <Input className="col-span-2" placeholder="Value" value={v.value} onChange={(e) => { const c = [...values]; c[i].value = e.target.value; setValues(c); }} />
              <Input className="col-span-1" placeholder="Unit" value={v.unit} onChange={(e) => { const c = [...values]; c[i].unit = e.target.value; setValues(c); }} />
              <Input className="col-span-2" placeholder="Normal range" value={v.normal_range} onChange={(e) => { const c = [...values]; c[i].normal_range = e.target.value; setValues(c); }} />
              <Select value={v.status} onValueChange={(s) => { const c = [...values]; c[i].status = s; setValues(c); }}>
                <SelectTrigger className="col-span-2 h-9"><SelectValue /></SelectTrigger>
                <SelectContent>{VALUE_STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          ))}
          <Button type="button" size="sm" variant="outline" onClick={() => setValues([...values, { test_name: "", parameter: "", value: "", unit: "", normal_range: "", status: "normal" }])}><Plus className="h-3 w-3 mr-1" /> Add row</Button>
        </div>
        <Field label="Remarks"><Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} /></Field>
        <DialogFooter><Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Save result"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}

function FormDialog({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const create = useServerFn(createLabOrder);
  const pets = useServerFn(listPets);
  const petsQ = useQuery({ queryKey: ["pets"], queryFn: () => pets() });
  const [petId, setPetId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [tests, setTests] = useState<{ test_name: string; test_code: string }[]>([{ test_name: "", test_code: "" }]);
  const mut = useMutation({
    mutationFn: () => create({ data: {
      pet_id: petId, consultation_id: "",
      order_date: date, sample_collected_at: "",
      tests: tests.filter((t) => t.test_name).map((t) => ({ test_name: t.test_name, test_code: t.test_code })),
    } as never }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["lab"] }); toast.success("Created"); onDone(); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <DialogContent className="max-w-xl">
      <DialogHeader><DialogTitle>New lab order</DialogTitle></DialogHeader>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!petId) return toast.error("Select a pet"); if (!tests.some(t => t.test_name)) return toast.error("Add a test"); mut.mutate(); }}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Pet" required>
            <Select value={petId} onValueChange={setPetId}>
              <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>{(petsQ.data as any[])?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} — {p.owners?.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Order date" required><Input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Field label="Tests" required><span /></Field>
            <Button type="button" size="sm" variant="outline" onClick={() => setTests([...tests, { test_name: "", test_code: "" }])}><Plus className="h-3 w-3 mr-1" /> Add test</Button>
          </div>
          {tests.map((t, i) => (
            <div key={i} className="flex gap-2">
              <Input placeholder="Test name" value={t.test_name} onChange={(e) => { const c = [...tests]; c[i].test_name = e.target.value; setTests(c); }} />
              <Input placeholder="Code" className="w-32" value={t.test_code} onChange={(e) => { const c = [...tests]; c[i].test_code = e.target.value; setTests(c); }} />
              <Button type="button" size="icon" variant="ghost" onClick={() => setTests(tests.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
        <DialogFooter><Button type="submit" disabled={mut.isPending}>{mut.isPending ? "Saving…" : "Create order"}</Button></DialogFooter>
      </form>
    </DialogContent>
  );
}
