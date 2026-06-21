import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const input = z.object({
  pet_id: z.string().uuid(),
  consultation_id: z.string().uuid().nullish().or(z.literal("")),
  order_date: z.string().min(1),
  sample_collected_at: z.string().nullish().or(z.literal("")),
  tests: z.array(z.object({
    test_name: z.string().min(1),
    test_code: z.string().nullish().or(z.literal("")),
  })).default([]),
});

export const listLabOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("lab_orders")
      .select("*, pets(name, owners(name)), lab_order_tests(id, test_name, test_code, status), lab_results(id, report_file_url, completed_at, remarks, lab_result_values(*))")
      .order("order_date", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  });

export const createLabOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data, context }) => {
    const { data: order, error } = await context.supabase.from("lab_orders").insert({
      pet_id: data.pet_id,
      consultation_id: data.consultation_id || null,
      order_date: data.order_date,
      sample_collected_at: data.sample_collected_at || null,
    }).select().single();
    if (error) throw new Error(error.message);
    if (data.tests.length > 0) {
      const { error: e2 } = await context.supabase.from("lab_order_tests").insert(
        data.tests.map((t) => ({
          lab_order_id: order.id,
          test_name: t.test_name,
          test_code: t.test_code || null,
        }))
      );
      if (e2) throw new Error(e2.message);
    }
    return { ok: true };
  });

export const updateTestStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    id: z.string().uuid(),
    status: z.enum(["pending", "sample_collected", "processing", "completed"]),
  }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("lab_order_tests").update({ status: data.status }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteLabOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("lab_orders").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const resultInput = z.object({
  lab_order_id: z.string().uuid(),
  pet_id: z.string().uuid(),
  report_file_url: z.string().nullish().or(z.literal("")),
  remarks: z.string().nullish().or(z.literal("")),
  values: z.array(z.object({
    test_name: z.string().min(1),
    parameter: z.string().nullish().or(z.literal("")),
    value: z.string().nullish().or(z.literal("")),
    unit: z.string().nullish().or(z.literal("")),
    normal_range: z.string().nullish().or(z.literal("")),
    status: z.enum(["normal", "low", "high", "critical"]).default("normal"),
  })).default([]),
});

export const createLabResult = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => resultInput.parse(d))
  .handler(async ({ data, context }) => {
    const { data: staff } = await context.supabase.from("staff").select("id").eq("user_id", context.userId).maybeSingle();
    const { data: result, error } = await context.supabase.from("lab_results").insert({
      lab_order_id: data.lab_order_id,
      pet_id: data.pet_id,
      technician_id: staff?.id ?? null,
      report_file_url: data.report_file_url || null,
      remarks: data.remarks || null,
      completed_at: new Date().toISOString(),
    }).select().single();
    if (error) throw new Error(error.message);
    if (data.values.length > 0) {
      const { error: e2 } = await context.supabase.from("lab_result_values").insert(
        data.values.map((v) => ({
          lab_result_id: result.id,
          test_name: v.test_name,
          parameter: v.parameter || null,
          value: v.value || null,
          unit: v.unit || null,
          normal_range: v.normal_range || null,
          status: v.status,
        }))
      );
      if (e2) throw new Error(e2.message);
    }
    // mark all order tests as completed
    await context.supabase.from("lab_order_tests").update({ status: "completed" }).eq("lab_order_id", data.lab_order_id);
    return { ok: true };
  });
