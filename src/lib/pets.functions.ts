import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const species = z.enum(["dog", "cat", "bird", "rabbit", "other"]);
const gender = z.enum(["male", "female"]).nullish();

const petInput = z.object({
  owner_id: z.string().uuid(),
  name: z.string().min(1),
  species,
  breed: z.string().nullish().or(z.literal("")),
  age: z.coerce.number().nullish(),
  weight_kg: z.coerce.number().nullish(),
  gender,
  color: z.string().nullish().or(z.literal("")),
  profile_photo_url: z.string().nullish().or(z.literal("")),
});

export const listPets = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("pets")
      .select("*, owners(id, name, phone)")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  });

export const createPet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => petInput.parse(d))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("pets")
      .insert({
        owner_id: data.owner_id,
        name: data.name,
        species: data.species,
        breed: data.breed || null,
        age: data.age ?? null,
        weight_kg: data.weight_kg ?? null,
        gender: data.gender ?? null,
        color: data.color || null,
        profile_photo_url: data.profile_photo_url || null,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const updatePet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => petInput.extend({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { id, ...rest } = data;
    const { data: row, error } = await context.supabase
      .from("pets")
      .update({
        owner_id: rest.owner_id,
        name: rest.name,
        species: rest.species,
        breed: rest.breed || null,
        age: rest.age ?? null,
        weight_kg: rest.weight_kg ?? null,
        gender: rest.gender ?? null,
        color: rest.color || null,
        profile_photo_url: rest.profile_photo_url || null,
      })
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const deletePet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("pets").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getPetProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const id = data.id;
    const s = context.supabase;
    const [pet, consultations, vaccinations, prescriptions, surgeries, admissions, labOrders, invoices] = await Promise.all([
      s.from("pets").select("*, owners(*)").eq("id", id).single(),
      s.from("consultations").select("*").eq("pet_id", id).order("visit_date", { ascending: false }).limit(20),
      s.from("vaccinations").select("*").eq("pet_id", id).order("given_date", { ascending: false }).limit(20),
      s.from("prescriptions").select("*, prescription_items(*)").eq("pet_id", id).order("date", { ascending: false }).limit(20),
      s.from("surgeries").select("*").eq("pet_id", id).order("scheduled_date", { ascending: false }).limit(20),
      s.from("admissions").select("*").eq("pet_id", id).order("admission_date", { ascending: false }).limit(20),
      s.from("lab_orders").select("*, lab_order_tests(*)").eq("pet_id", id).order("created_at", { ascending: false }).limit(20),
      s.from("invoices").select("id, invoice_no, created_at, grand_total, due_amount, payment_status").eq("pet_id", id).order("created_at", { ascending: false }).limit(20),
    ]);
    if (pet.error) throw new Error(pet.error.message);
    return {
      pet: pet.data,
      consultations: consultations.data ?? [],
      vaccinations: vaccinations.data ?? [],
      prescriptions: prescriptions.data ?? [],
      surgeries: surgeries.data ?? [],
      admissions: admissions.data ?? [],
      labOrders: labOrders.data ?? [],
      invoices: invoices.data ?? [],
    };
  });
