import { createFileRoute, Link } from "@tanstack/react-router";
import { PawPrint } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sylhet Pet Care — Compassionate veterinary care" },
      { name: "description", content: "Sylhet Pet Care is a full-service veterinary hospital offering check-ups, surgery, admissions, and pharmacy services." },
      { property: "og:title", content: "Sylhet Pet Care" },
      { property: "og:description", content: "Compassionate veterinary care for your beloved pets." },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <PawPrint className="h-6 w-6 text-accent" />
            <span className="font-semibold tracking-tight">Sylhet Pet Care</span>
          </div>
          <Link to="/auth">
            <Button variant="outline" size="sm">Staff sign in</Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-24">
        <h1 className="max-w-3xl text-5xl font-semibold leading-tight tracking-tight">
          Compassionate veterinary care for your family.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-muted-foreground">
          From wellness check-ups to surgery and overnight admissions, our team is
          here for every wag, purr, and whisker.
        </p>
        <div className="mt-10 flex gap-3">
          <Link to="/auth">
            <Button size="lg">Staff portal</Button>
          </Link>
        </div>
      </main>
    </div>
  );
}
