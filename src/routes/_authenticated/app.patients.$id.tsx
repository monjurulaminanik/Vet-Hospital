import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, EmptyRow } from "@/components/page-helpers";
import { getPetProfile } from "@/lib/pets.functions";

export const Route = createFileRoute("/_authenticated/app/patients/$id")({ component: Page });

function Page() {
  const { id } = Route.useParams();
  const fn = useServerFn(getPetProfile);
  const { data, isLoading } = useQuery({ queryKey: ["pet-profile", id], queryFn: () => fn({ data: { id } }) });

  if (isLoading || !data) return <div className="text-muted-foreground">Loading…</div>;
  const { pet, consultations, vaccinations, prescriptions, surgeries, admissions, labOrders, invoices } = data;

  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="sm"><Link to="/app/patients"><ArrowLeft className="mr-2 h-4 w-4" /> Back to patients</Link></Button>
      <PageHeader title={pet.name} description={`${pet.species}${pet.breed ? " · " + pet.breed : ""}`} />

      <Card className="p-4 grid gap-2 sm:grid-cols-4 text-sm">
        <div><span className="text-muted-foreground">Age: </span>{pet.age ?? "—"}</div>
        <div><span className="text-muted-foreground">Weight: </span>{pet.weight_kg ? `${pet.weight_kg} kg` : "—"}</div>
        <div><span className="text-muted-foreground">Gender: </span>{pet.gender ?? "—"}</div>
        <div>
          <span className="text-muted-foreground">Owner: </span>
          {pet.owners ? <Link to="/app/owners/$id" params={{ id: pet.owners.id }} className="font-medium hover:underline">{pet.owners.name}</Link> : "—"}
        </div>
      </Card>

      <Section title={`Consultations (${consultations.length})`} cols={["Date", "Diagnosis", "Notes"]}>
        {consultations.map((c) => (
          <TableRow key={c.id}>
            <TableCell>{new Date(c.visit_date).toLocaleDateString()}</TableCell>
            <TableCell>{c.diagnosis ?? "—"}</TableCell>
            <TableCell className="max-w-md truncate">{c.clinical_notes ?? "—"}</TableCell>
          </TableRow>
        ))}
      </Section>

      <Section title={`Vaccinations (${vaccinations.length})`} cols={["Vaccine", "Given", "Next due", "Batch"]}>
        {vaccinations.map((v) => (
          <TableRow key={v.id}>
            <TableCell>{v.vaccine_name}</TableCell>
            <TableCell>{new Date(v.given_date).toLocaleDateString()}</TableCell>
            <TableCell>{v.next_due_date ? new Date(v.next_due_date).toLocaleDateString() : "—"}</TableCell>
            <TableCell>{v.batch_no ?? "—"}</TableCell>
          </TableRow>
        ))}
      </Section>

      <Section title={`Prescriptions (${prescriptions.length})`} cols={["Date", "Items", "Notes"]}>
        {prescriptions.map((p) => (
          <TableRow key={p.id}>
            <TableCell>{new Date(p.date).toLocaleDateString()}</TableCell>
            <TableCell>{(p.prescription_items as { medicine_name: string }[] | undefined)?.map((i) => i.medicine_name).join(", ") ?? "—"}</TableCell>
            <TableCell className="max-w-md truncate">{p.notes ?? "—"}</TableCell>
          </TableRow>
        ))}
      </Section>

      <Section title={`Surgeries (${surgeries.length})`} cols={["Type", "Scheduled", "Status"]}>
        {surgeries.map((s) => (
          <TableRow key={s.id}>
            <TableCell>{s.surgery_type}</TableCell>
            <TableCell>{s.scheduled_date ? new Date(s.scheduled_date).toLocaleDateString() : "—"}</TableCell>
            <TableCell><Badge variant="outline" className="capitalize">{s.status}</Badge></TableCell>
          </TableRow>
        ))}
      </Section>

      <Section title={`Admissions (${admissions.length})`} cols={["Admitted", "Discharged", "Status", "Reason"]}>
        {admissions.map((a) => (
          <TableRow key={a.id}>
            <TableCell>{new Date(a.admission_date).toLocaleDateString()}</TableCell>
            <TableCell>{a.discharge_date ? new Date(a.discharge_date).toLocaleDateString() : "—"}</TableCell>
            <TableCell><Badge variant="outline" className="capitalize">{a.status}</Badge></TableCell>
            <TableCell className="max-w-xs truncate">{a.reason ?? "—"}</TableCell>
          </TableRow>
        ))}
      </Section>

      <Section title={`Lab orders (${labOrders.length})`} cols={["Date", "Tests", "Count"]}>
        {labOrders.map((l) => {
          const tests = (l.lab_order_tests as { test_name: string }[] | undefined) ?? [];
          return (
            <TableRow key={l.id}>
              <TableCell>{new Date(l.order_date).toLocaleDateString()}</TableCell>
              <TableCell className="max-w-md truncate">{tests.map((t) => t.test_name).join(", ") || "—"}</TableCell>
              <TableCell>{tests.length}</TableCell>
            </TableRow>
          );
        })}
      </Section>

      <Section title={`Invoices (${invoices.length})`} cols={["#", "Date", "Total", "Due", "Status"]}>
        {invoices.map((i) => (
          <TableRow key={i.id}>
            <TableCell className="font-mono text-xs">{i.invoice_no}</TableCell>
            <TableCell>{new Date(i.created_at).toLocaleDateString()}</TableCell>
            <TableCell>৳ {Number(i.grand_total).toFixed(0)}</TableCell>
            <TableCell className={Number(i.due_amount) > 0 ? "text-destructive" : ""}>৳ {Number(i.due_amount).toFixed(0)}</TableCell>
            <TableCell><Badge variant="outline" className="capitalize">{i.payment_status}</Badge></TableCell>
          </TableRow>
        ))}
      </Section>
    </div>
  );
}

function Section({ title, cols, children }: { title: string; cols: string[]; children: React.ReactNode }) {
  const arr = Array.isArray(children) ? children : [children];
  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      <Card className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader><TableRow>{cols.map((c) => <TableHead key={c}>{c}</TableHead>)}</TableRow></TableHeader>
            <TableBody>
              {arr.length === 0 && <EmptyRow cols={cols.length} message="None" />}
              {children}
            </TableBody>
          </Table>
        </div>
      </Card>
    </section>
  );
}
