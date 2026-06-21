import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, EmptyRow } from "@/components/page-helpers";
import { getOwnerProfile } from "@/lib/owners.functions";

export const Route = createFileRoute("/_authenticated/app/owners/$id")({ component: Page });

function Page() {
  const { id } = Route.useParams();
  const fn = useServerFn(getOwnerProfile);
  const { data, isLoading } = useQuery({ queryKey: ["owner-profile", id], queryFn: () => fn({ data: { id } }) });

  if (isLoading || !data) return <div className="text-muted-foreground">Loading…</div>;
  const { owner, pets, invoices } = data;

  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="sm"><Link to="/app/owners"><ArrowLeft className="mr-2 h-4 w-4" /> Back to owners</Link></Button>
      <PageHeader title={owner.name} description={`${owner.phone}${owner.email ? " · " + owner.email : ""}`} />

      <Card className="p-4 grid gap-2 sm:grid-cols-2 text-sm">
        <div><span className="text-muted-foreground">Address: </span>{owner.address ?? "—"}</div>
        <div><span className="text-muted-foreground">NID: </span>{owner.nid ?? "—"}</div>
      </Card>

      <section>
        <h3 className="mb-2 text-sm font-semibold">Pets ({pets.length})</h3>
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Species</TableHead><TableHead>Breed</TableHead><TableHead>Age</TableHead></TableRow></TableHeader>
              <TableBody>
                {pets.length === 0 && <EmptyRow cols={4} message="No pets" />}
                {pets.map((p) => (
                  <TableRow key={p.id} className="cursor-pointer hover:bg-muted/40">
                    <TableCell>
                      <Link to="/app/patients/$id" params={{ id: p.id }} className="font-medium hover:underline">{p.name}</Link>
                    </TableCell>
                    <TableCell className="capitalize">{p.species}</TableCell>
                    <TableCell>{p.breed ?? "—"}</TableCell>
                    <TableCell>{p.age ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold">Invoices ({invoices.length})</h3>
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow><TableHead>#</TableHead><TableHead>Date</TableHead><TableHead>Source</TableHead><TableHead>Total</TableHead><TableHead>Due</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>
                {invoices.length === 0 && <EmptyRow cols={6} message="No invoices" />}
                {invoices.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell className="font-mono text-xs">{i.invoice_no}</TableCell>
                    <TableCell>{new Date(i.created_at).toLocaleDateString()}</TableCell>
                    <TableCell className="capitalize">{i.source_type}</TableCell>
                    <TableCell>৳ {Number(i.grand_total).toFixed(0)}</TableCell>
                    <TableCell className={Number(i.due_amount) > 0 ? "text-destructive" : ""}>৳ {Number(i.due_amount).toFixed(0)}</TableCell>
                    <TableCell><Badge variant="outline" className="capitalize">{i.payment_status}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      </section>
    </div>
  );
}
