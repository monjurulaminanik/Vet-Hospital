import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const type = z.enum(["appointment_reminder", "vaccine_due", "followup", "admission_alert"]);
const channel = z.enum(["whatsapp", "sms", "email"]);

const input = z.object({
  type, channel,
  recipient_phone: z.string().min(1),
  message: z.string().min(1),
  scheduled_at: z.string().nullish().or(z.literal("")),
});

export const listNotifications = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(100);
    if (error) throw new Error(error.message);
    return data;
  });

export const createNotification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("notifications").insert({
      type: data.type, channel: data.channel,
      recipient_phone: data.recipient_phone, message: data.message,
      scheduled_at: data.scheduled_at || null,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const markNotificationStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), status: z.enum(["pending", "sent", "failed"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const patch = { status: data.status, sent_at: data.status === "sent" ? new Date().toISOString() : null };
    const { error } = await context.supabase.from("notifications").update(patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteNotification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("notifications").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
