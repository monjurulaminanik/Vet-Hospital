
# Sylhet Pet Care HMS — Implementation Plan

Built on the existing stack (TanStack Start + Lovable Cloud/Postgres + shadcn + earthy theme + sidebar shell already in place). No MongoDB, no Next.js. The Mongo connection string you pasted will be ignored — please rotate that password since it's been shared publicly.

## Roles
Keep `app_role` as `admin | staff` for now. Every authenticated staff member can access all modules; only `admin` can manage users/roles/staff records and view full revenue reports. We can split into doctor/receptionist/groomer/lab_tech/pharmacist later without breaking the schema.

## Phase 1 — Schema migration (single SQL migration)

All tables in `public`, with `GRANT` to `authenticated` + `service_role`, `ENABLE ROW LEVEL SECURITY`, and policies of the form `USING (has_role(auth.uid(),'admin') OR has_role(auth.uid(),'staff'))`. Every table gets `id uuid pk default gen_random_uuid()`, `created_at`, `updated_at` (+ trigger).

Tables (Mongo → Postgres):

1. `owners` — name, phone, email, address, nid
2. `pets` — owner_id fk→owners, name, species (enum: dog/cat/bird/rabbit/other), breed, age, weight_kg, gender (enum), color, profile_photo_url, allergies text[], chronic_conditions text[], is_admitted bool
3. `staff` — linked to `auth.users` via user_id, name, staff_role text, phone, email, specialization, joining_date, salary, is_active. (Login uses Supabase auth; this table holds HR data.)
4. `appointments` — pet_id, owner_id, doctor_id→staff, type enum, date, time, status enum, chief_complaint, notes
5. `consultations` — appointment_id, pet_id, doctor_id, visit_date, weight, temperature, symptoms text[], diagnosis, clinical_notes, follow_up_date
6. `prescriptions` — consultation_id, pet_id, doctor_id, date, notes
7. `prescription_items` — prescription_id, inventory_id (nullable), medicine_name, dose, frequency, duration, instructions  *(normalized out of the Mongo embedded array)*
8. `vaccinations` — pet_id, doctor_id, vaccine_name, vaccine_type, batch_no, given_date, next_due_date, notes, invoice_id
9. `surgeries` — pet_id, lead_surgeon_id, assistants uuid[], surgery_type, scheduled_date, actual_date, duration_min, status enum, pre_op_notes, post_op_notes, anesthesia_type, complications, invoice_id
10. `lab_orders` — pet_id, consultation_id, ordered_by, order_date, sample_collected_at
11. `lab_order_tests` — lab_order_id, test_name, test_code, status enum
12. `lab_results` — lab_order_id, pet_id, technician_id, report_file_url, completed_at, remarks
13. `lab_result_values` — lab_result_id, test_name, parameter, value, unit, normal_range, status enum
14. `admissions` (IPD) — pet_id, owner_id, admitted_by, assigned_doctor_id, cage_no, admission_date, reason, status enum, discharge_date, discharge_summary, invoice_id
15. `admission_daily_logs` — admission_id, log_date, logged_by, weight, temperature, condition, treatment, feeding, notes
16. `grooming_services` — pet_id, owner_id, groomer_id, scheduled_date, scheduled_time, status enum, total_amount, notes, invoice_id
17. `grooming_service_items` — grooming_service_id, service_type enum, price
18. `inventory` — name, type enum (medicine/grooming_product/pet_food/accessory/surgical_supply), sku, category, brand, unit enum, purchase_price, selling_price, stock_qty, reorder_level, expiry_date, batch_no, supplier
19. `pos_sales` — sold_by, customer_id→owners (nullable), total_amount, discount, paid_amount, payment_method enum, sale_date, invoice_id
20. `pos_sale_items` — pos_sale_id, inventory_id, product_name, qty, unit_price, discount, subtotal
21. `invoices` — invoice_no (sequence-backed `VET-2026-0001`), source_type enum, source_id uuid, pet_id, owner_id, subtotal, discount_total, tax, grand_total, paid_amount, due_amount, payment_method enum, payment_status enum, paid_at
22. `invoice_items` — invoice_id, description, qty, unit_price, discount, subtotal
23. `notifications` — type enum, recipient_phone, message, channel enum, status enum, scheduled_at, sent_at, related_id  *(schema only; no provider wired)*

Indexes on every FK + commonly-filtered columns (date fields, status, owner phone, pet name, invoice_no).

`profiles` (already exists) keeps `full_name`; no changes. First user is bootstrapped to `admin` via the same migration's seed using a SECURITY DEFINER one-shot.

## Phase 2 — App shell wiring

- Replace stub pages under `src/routes/_authenticated/app.*.tsx` with real module pages (Dashboard, Patients, Admissions, Inventory, Services, POS, Invoices).
- Add `Owners` and `Staff` (admin-only) entries to the sidebar.
- Server functions in `src/lib/*.functions.ts` using `requireSupabaseAuth` for every query/mutation.
- TanStack Query for all reads (`ensureQueryData` in loaders, `useSuspenseQuery` in components).
- Shared components: `DataTable`, `EntityFormDialog`, `MoneyInput`, `StatusBadge`, `InvoicePrintView`.

## Phase 3 — Module implementation order

Each module = list view + create/edit dialog + detail page. Built one PR at a time:

1. **Owners + Pets** (foundation for everything else)
2. **Staff** (admin-only CRUD; linking to auth users via email)
3. **Inventory** (medicines + products; low-stock badge)
4. **GF — Grooming bookings + POS** + auto-invoice
5. **1st Floor — Appointments → Consultations → Prescriptions → Vaccinations → Surgeries**
6. **Lab — Orders → Results**
7. **2nd Floor — Admissions + daily logs + discharge**
8. **Invoices** unified list, payment recording, print view, invoice number sequence
9. **Dashboard KPIs**: today's appointments, admitted pets, today's revenue, low-stock count, pending lab results, vaccines due this week (all via server fns)
10. **Notifications** table + UI list (no provider wired; we'll add Resend / SMS later when you choose providers)

## Technical notes

- All amounts as `numeric(12,2)`.
- Invoice numbering via Postgres sequence + trigger to format `VET-YYYY-NNNN`.
- `is_admitted` on `pets` kept in sync by trigger on `admissions` insert/update.
- Soft-delete only for `staff` (`is_active=false`); other tables hard-delete admin-only.
- File uploads (pet photo, lab report PDF) → Supabase Storage bucket `vetcare` (added in the same migration, with policies).

## What I will NOT do in this plan

- No external SMS / WhatsApp / email provider integration (notifications stored only).
- No payment gateway integration (bKash/Nagad recorded as payment method strings only).
- No multi-tenant logic — single hospital as specified.

## Next step after approval

I'll start with **Phase 1: the full schema migration in one shot** (you'll review and approve the SQL), then immediately move to Owners + Pets UI on top of it.
