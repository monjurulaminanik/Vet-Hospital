import { useState } from "react";
import { Upload, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export function FileUpload({
  prefix, accept, onUploaded, label = "Upload",
}: {
  prefix: string;
  accept?: string;
  onUploaded: (url: string, path: string) => void;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  async function handle(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const ext = file.name.split(".").pop() ?? "bin";
      const path = `${prefix}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("vetcare").upload(path, file, { upsert: false });
      if (error) throw error;
      const { data: signed, error: se } = await supabase.storage.from("vetcare").createSignedUrl(path, 60 * 60 * 24 * 365);
      if (se) throw se;
      onUploaded(signed.signedUrl, path);
      toast.success("Uploaded");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  }
  return (
    <label>
      <input type="file" className="hidden" accept={accept} onChange={handle} disabled={busy} />
      <Button type="button" variant="outline" size="sm" disabled={busy} asChild>
        <span className="cursor-pointer">
          {busy ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Upload className="h-3 w-3 mr-1" />}
          {label}
        </span>
      </Button>
    </label>
  );
}
