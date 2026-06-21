import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/**
 * Subscribe to Postgres changes and invalidate matching query keys.
 * Usage: useRealtimeInvalidate([{ table: "appointments", keys: [["appointments"], ["dashboard"]] }])
 */
export function useRealtimeInvalidate(
  subs: { table: string; keys: (string | number)[][] }[],
) {
  const qc = useQueryClient();
  useEffect(() => {
    const channels = subs.map((sub) =>
      supabase
        .channel(`rt-${sub.table}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: sub.table },
          () => {
            sub.keys.forEach((k) => qc.invalidateQueries({ queryKey: k }));
          },
        )
        .subscribe(),
    );
    return () => {
      channels.forEach((c) => supabase.removeChannel(c));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
