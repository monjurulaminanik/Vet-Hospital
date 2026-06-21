
-- Generic updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

-- Helper: is current user staff or admin?
CREATE OR REPLACE FUNCTION public.is_staff_or_admin(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(_user_id,'admin'::public.app_role)
      OR public.has_role(_user_id,'staff'::public.app_role)
$$;

-- ENUMS
CREATE TYPE public.pet_species AS ENUM ('dog','cat','bird','rabbit','other');
CREATE TYPE public.pet_gender  AS ENUM ('male','female');
CREATE TYPE public.appointment_type AS ENUM ('consultation','surgery','vaccination','followup');
CREATE TYPE public.appointment_status AS ENUM ('scheduled','completed','cancelled','no_show');
CREATE TYPE public.surgery_status AS ENUM ('scheduled','in_progress','completed','cancelled');
CREATE TYPE public.lab_test_status AS ENUM ('pending','sample_collected','processing','completed');
CREATE TYPE public.lab_value_status AS ENUM ('normal','high','low','critical');
CREATE TYPE public.admission_status AS ENUM ('admitted','discharged','transferred','deceased');
CREATE TYPE public.grooming_service_type AS ENUM ('bath','haircut','nail_trim','ear_clean','full_grooming','other');
CREATE TYPE public.grooming_status AS ENUM ('booked','in_progress','completed','cancelled');
CREATE TYPE public.inventory_type AS ENUM ('medicine','grooming_product','pet_food','accessory','surgical_supply');
CREATE TYPE public.inventory_unit AS ENUM ('piece','ml','mg','kg','strip');
CREATE TYPE public.payment_method AS ENUM ('cash','card','bkash','nagad','credit');
CREATE TYPE public.payment_status AS ENUM ('paid','partial','due');
CREATE TYPE public.invoice_source_type AS ENUM ('consultation','surgery','vaccination','lab','admission','grooming','pos');
CREATE TYPE public.notification_type AS ENUM ('appointment_reminder','vaccine_due','followup','admission_alert');
CREATE TYPE public.notification_channel AS ENUM ('whatsapp','sms','email');
CREATE TYPE public.notification_status AS ENUM ('pending','sent','failed');

-- OWNERS
CREATE TABLE public.owners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL, phone text NOT NULL, email text, address text, nid text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.owners TO authenticated;
GRANT ALL ON public.owners TO service_role;
ALTER TABLE public.owners ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage owners" ON public.owners FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.owners (phone);
CREATE TRIGGER trg_owners_updated BEFORE UPDATE ON public.owners FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- PETS
CREATE TABLE public.pets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.owners(id) ON DELETE CASCADE,
  name text NOT NULL, species public.pet_species NOT NULL, breed text,
  age numeric(5,2), weight_kg numeric(6,2), gender public.pet_gender, color text,
  profile_photo_url text,
  allergies text[] NOT NULL DEFAULT '{}',
  chronic_conditions text[] NOT NULL DEFAULT '{}',
  is_admitted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.pets TO authenticated;
GRANT ALL ON public.pets TO service_role;
ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage pets" ON public.pets FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.pets (owner_id);
CREATE INDEX ON public.pets (name);
CREATE TRIGGER trg_pets_updated BEFORE UPDATE ON public.pets FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- STAFF
CREATE TABLE public.staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL, staff_role text NOT NULL, phone text, email text,
  specialization text, joining_date date, salary numeric(12,2),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.staff TO authenticated;
GRANT ALL ON public.staff TO service_role;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read staff" ON public.staff FOR SELECT TO authenticated
  USING (public.is_staff_or_admin(auth.uid()));
CREATE POLICY "admins manage staff" ON public.staff FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(),'admin'::public.app_role));
CREATE TRIGGER trg_staff_updated BEFORE UPDATE ON public.staff FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- INVOICES
CREATE SEQUENCE public.invoice_no_seq;
CREATE TABLE public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_no text UNIQUE,
  source_type public.invoice_source_type NOT NULL, source_id uuid,
  pet_id uuid REFERENCES public.pets(id) ON DELETE SET NULL,
  owner_id uuid REFERENCES public.owners(id) ON DELETE SET NULL,
  subtotal numeric(12,2) NOT NULL DEFAULT 0,
  discount_total numeric(12,2) NOT NULL DEFAULT 0,
  tax numeric(12,2) NOT NULL DEFAULT 0,
  grand_total numeric(12,2) NOT NULL DEFAULT 0,
  paid_amount numeric(12,2) NOT NULL DEFAULT 0,
  due_amount numeric(12,2) NOT NULL DEFAULT 0,
  payment_method public.payment_method,
  payment_status public.payment_status NOT NULL DEFAULT 'due',
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.invoices TO authenticated;
GRANT ALL ON public.invoices TO service_role;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage invoices" ON public.invoices FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.invoices (pet_id);
CREATE INDEX ON public.invoices (owner_id);
CREATE INDEX ON public.invoices (source_type, source_id);
CREATE INDEX ON public.invoices (payment_status);
CREATE TRIGGER trg_invoices_updated BEFORE UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.assign_invoice_no()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.invoice_no IS NULL THEN
    NEW.invoice_no := 'VET-' || to_char(now(),'YYYY') || '-' ||
                      lpad(nextval('public.invoice_no_seq')::text, 4, '0');
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_invoices_no BEFORE INSERT ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.assign_invoice_no();

CREATE TABLE public.invoice_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  description text NOT NULL,
  qty numeric(10,2) NOT NULL DEFAULT 1,
  unit_price numeric(12,2) NOT NULL DEFAULT 0,
  discount numeric(12,2) NOT NULL DEFAULT 0,
  subtotal numeric(12,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.invoice_items TO authenticated;
GRANT ALL ON public.invoice_items TO service_role;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage invoice items" ON public.invoice_items FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.invoice_items (invoice_id);
CREATE TRIGGER trg_invoice_items_updated BEFORE UPDATE ON public.invoice_items FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- APPOINTMENTS
CREATE TABLE public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.owners(id) ON DELETE CASCADE,
  doctor_id uuid REFERENCES public.staff(id) ON DELETE SET NULL,
  type public.appointment_type NOT NULL DEFAULT 'consultation',
  date date NOT NULL, time text,
  status public.appointment_status NOT NULL DEFAULT 'scheduled',
  chief_complaint text, notes text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.appointments TO authenticated;
GRANT ALL ON public.appointments TO service_role;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage appointments" ON public.appointments FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.appointments (date);
CREATE INDEX ON public.appointments (pet_id);
CREATE INDEX ON public.appointments (doctor_id);
CREATE INDEX ON public.appointments (status);
CREATE TRIGGER trg_appointments_updated BEFORE UPDATE ON public.appointments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- CONSULTATIONS
CREATE TABLE public.consultations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid REFERENCES public.appointments(id) ON DELETE SET NULL,
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  doctor_id uuid REFERENCES public.staff(id) ON DELETE SET NULL,
  visit_date date NOT NULL DEFAULT CURRENT_DATE,
  weight numeric(6,2), temperature numeric(5,2),
  symptoms text[] NOT NULL DEFAULT '{}',
  diagnosis text, clinical_notes text, follow_up_date date,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.consultations TO authenticated;
GRANT ALL ON public.consultations TO service_role;
ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage consultations" ON public.consultations FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.consultations (pet_id);
CREATE INDEX ON public.consultations (visit_date);
CREATE TRIGGER trg_consultations_updated BEFORE UPDATE ON public.consultations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- INVENTORY
CREATE TABLE public.inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type public.inventory_type NOT NULL,
  sku text UNIQUE, category text, brand text,
  unit public.inventory_unit NOT NULL DEFAULT 'piece',
  purchase_price numeric(12,2) NOT NULL DEFAULT 0,
  selling_price numeric(12,2) NOT NULL DEFAULT 0,
  stock_qty numeric(12,2) NOT NULL DEFAULT 0,
  reorder_level numeric(12,2) NOT NULL DEFAULT 0,
  expiry_date date, batch_no text, supplier text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.inventory TO authenticated;
GRANT ALL ON public.inventory TO service_role;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage inventory" ON public.inventory FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.inventory (type);
CREATE INDEX ON public.inventory (name);
CREATE TRIGGER trg_inventory_updated BEFORE UPDATE ON public.inventory FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- PRESCRIPTIONS
CREATE TABLE public.prescriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_id uuid REFERENCES public.consultations(id) ON DELETE CASCADE,
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  doctor_id uuid REFERENCES public.staff(id) ON DELETE SET NULL,
  date date NOT NULL DEFAULT CURRENT_DATE, notes text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.prescriptions TO authenticated;
GRANT ALL ON public.prescriptions TO service_role;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage prescriptions" ON public.prescriptions FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.prescriptions (pet_id);
CREATE INDEX ON public.prescriptions (consultation_id);
CREATE TRIGGER trg_prescriptions_updated BEFORE UPDATE ON public.prescriptions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.prescription_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_id uuid NOT NULL REFERENCES public.prescriptions(id) ON DELETE CASCADE,
  inventory_id uuid REFERENCES public.inventory(id) ON DELETE SET NULL,
  medicine_name text NOT NULL,
  dose text, frequency text, duration text, instructions text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.prescription_items TO authenticated;
GRANT ALL ON public.prescription_items TO service_role;
ALTER TABLE public.prescription_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage prescription items" ON public.prescription_items FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.prescription_items (prescription_id);
CREATE TRIGGER trg_prescription_items_updated BEFORE UPDATE ON public.prescription_items FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- VACCINATIONS
CREATE TABLE public.vaccinations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  doctor_id uuid REFERENCES public.staff(id) ON DELETE SET NULL,
  vaccine_name text NOT NULL, vaccine_type text, batch_no text,
  given_date date NOT NULL, next_due_date date, notes text,
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.vaccinations TO authenticated;
GRANT ALL ON public.vaccinations TO service_role;
ALTER TABLE public.vaccinations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage vaccinations" ON public.vaccinations FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.vaccinations (pet_id);
CREATE INDEX ON public.vaccinations (next_due_date);
CREATE TRIGGER trg_vaccinations_updated BEFORE UPDATE ON public.vaccinations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- SURGERIES
CREATE TABLE public.surgeries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  lead_surgeon_id uuid REFERENCES public.staff(id) ON DELETE SET NULL,
  assistants uuid[] NOT NULL DEFAULT '{}',
  surgery_type text NOT NULL,
  scheduled_date timestamptz, actual_date timestamptz, duration_min integer,
  status public.surgery_status NOT NULL DEFAULT 'scheduled',
  pre_op_notes text, post_op_notes text, anesthesia_type text, complications text,
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.surgeries TO authenticated;
GRANT ALL ON public.surgeries TO service_role;
ALTER TABLE public.surgeries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage surgeries" ON public.surgeries FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.surgeries (pet_id);
CREATE INDEX ON public.surgeries (scheduled_date);
CREATE TRIGGER trg_surgeries_updated BEFORE UPDATE ON public.surgeries FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- LAB
CREATE TABLE public.lab_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  consultation_id uuid REFERENCES public.consultations(id) ON DELETE SET NULL,
  ordered_by uuid REFERENCES public.staff(id) ON DELETE SET NULL,
  order_date timestamptz NOT NULL DEFAULT now(),
  sample_collected_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.lab_orders TO authenticated;
GRANT ALL ON public.lab_orders TO service_role;
ALTER TABLE public.lab_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage lab_orders" ON public.lab_orders FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.lab_orders (pet_id);
CREATE TRIGGER trg_lab_orders_updated BEFORE UPDATE ON public.lab_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.lab_order_tests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lab_order_id uuid NOT NULL REFERENCES public.lab_orders(id) ON DELETE CASCADE,
  test_name text NOT NULL, test_code text,
  status public.lab_test_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.lab_order_tests TO authenticated;
GRANT ALL ON public.lab_order_tests TO service_role;
ALTER TABLE public.lab_order_tests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage lab_order_tests" ON public.lab_order_tests FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.lab_order_tests (lab_order_id);
CREATE TRIGGER trg_lab_order_tests_updated BEFORE UPDATE ON public.lab_order_tests FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.lab_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lab_order_id uuid NOT NULL REFERENCES public.lab_orders(id) ON DELETE CASCADE,
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  technician_id uuid REFERENCES public.staff(id) ON DELETE SET NULL,
  report_file_url text, completed_at timestamptz, remarks text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.lab_results TO authenticated;
GRANT ALL ON public.lab_results TO service_role;
ALTER TABLE public.lab_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage lab_results" ON public.lab_results FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.lab_results (lab_order_id);
CREATE INDEX ON public.lab_results (pet_id);
CREATE TRIGGER trg_lab_results_updated BEFORE UPDATE ON public.lab_results FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.lab_result_values (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lab_result_id uuid NOT NULL REFERENCES public.lab_results(id) ON DELETE CASCADE,
  test_name text NOT NULL, parameter text, value text, unit text, normal_range text,
  status public.lab_value_status NOT NULL DEFAULT 'normal',
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.lab_result_values TO authenticated;
GRANT ALL ON public.lab_result_values TO service_role;
ALTER TABLE public.lab_result_values ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage lab_result_values" ON public.lab_result_values FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.lab_result_values (lab_result_id);
CREATE TRIGGER trg_lab_result_values_updated BEFORE UPDATE ON public.lab_result_values FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ADMISSIONS
CREATE TABLE public.admissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.owners(id) ON DELETE CASCADE,
  admitted_by uuid REFERENCES public.staff(id) ON DELETE SET NULL,
  assigned_doctor_id uuid REFERENCES public.staff(id) ON DELETE SET NULL,
  cage_no text,
  admission_date timestamptz NOT NULL DEFAULT now(),
  reason text,
  status public.admission_status NOT NULL DEFAULT 'admitted',
  discharge_date timestamptz, discharge_summary text,
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.admissions TO authenticated;
GRANT ALL ON public.admissions TO service_role;
ALTER TABLE public.admissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage admissions" ON public.admissions FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.admissions (pet_id);
CREATE INDEX ON public.admissions (status);
CREATE TRIGGER trg_admissions_updated BEFORE UPDATE ON public.admissions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.sync_pet_admitted()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE public.pets SET is_admitted = false WHERE id = OLD.pet_id;
    RETURN OLD;
  END IF;
  UPDATE public.pets SET is_admitted = (NEW.status = 'admitted') WHERE id = NEW.pet_id;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_admissions_sync_pet
  AFTER INSERT OR UPDATE OR DELETE ON public.admissions
  FOR EACH ROW EXECUTE FUNCTION public.sync_pet_admitted();

CREATE TABLE public.admission_daily_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admission_id uuid NOT NULL REFERENCES public.admissions(id) ON DELETE CASCADE,
  log_date date NOT NULL DEFAULT CURRENT_DATE,
  logged_by uuid REFERENCES public.staff(id) ON DELETE SET NULL,
  weight numeric(6,2), temperature numeric(5,2),
  condition text, treatment text, feeding text, notes text,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.admission_daily_logs TO authenticated;
GRANT ALL ON public.admission_daily_logs TO service_role;
ALTER TABLE public.admission_daily_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage admission_daily_logs" ON public.admission_daily_logs FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.admission_daily_logs (admission_id);
CREATE TRIGGER trg_admission_logs_updated BEFORE UPDATE ON public.admission_daily_logs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- GROOMING
CREATE TABLE public.grooming_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.owners(id) ON DELETE CASCADE,
  groomer_id uuid REFERENCES public.staff(id) ON DELETE SET NULL,
  scheduled_date date NOT NULL, scheduled_time text,
  status public.grooming_status NOT NULL DEFAULT 'booked',
  total_amount numeric(12,2) NOT NULL DEFAULT 0,
  notes text,
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.grooming_services TO authenticated;
GRANT ALL ON public.grooming_services TO service_role;
ALTER TABLE public.grooming_services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage grooming_services" ON public.grooming_services FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.grooming_services (pet_id);
CREATE INDEX ON public.grooming_services (scheduled_date);
CREATE TRIGGER trg_grooming_updated BEFORE UPDATE ON public.grooming_services FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.grooming_service_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grooming_service_id uuid NOT NULL REFERENCES public.grooming_services(id) ON DELETE CASCADE,
  service_type public.grooming_service_type NOT NULL,
  price numeric(12,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.grooming_service_items TO authenticated;
GRANT ALL ON public.grooming_service_items TO service_role;
ALTER TABLE public.grooming_service_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage grooming_service_items" ON public.grooming_service_items FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.grooming_service_items (grooming_service_id);
CREATE TRIGGER trg_grooming_items_updated BEFORE UPDATE ON public.grooming_service_items FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- POS
CREATE TABLE public.pos_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sold_by uuid REFERENCES public.staff(id) ON DELETE SET NULL,
  customer_id uuid REFERENCES public.owners(id) ON DELETE SET NULL,
  total_amount numeric(12,2) NOT NULL DEFAULT 0,
  discount numeric(12,2) NOT NULL DEFAULT 0,
  paid_amount numeric(12,2) NOT NULL DEFAULT 0,
  payment_method public.payment_method NOT NULL DEFAULT 'cash',
  sale_date timestamptz NOT NULL DEFAULT now(),
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.pos_sales TO authenticated;
GRANT ALL ON public.pos_sales TO service_role;
ALTER TABLE public.pos_sales ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage pos_sales" ON public.pos_sales FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.pos_sales (sale_date);
CREATE TRIGGER trg_pos_sales_updated BEFORE UPDATE ON public.pos_sales FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.pos_sale_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pos_sale_id uuid NOT NULL REFERENCES public.pos_sales(id) ON DELETE CASCADE,
  inventory_id uuid REFERENCES public.inventory(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  qty numeric(10,2) NOT NULL DEFAULT 1,
  unit_price numeric(12,2) NOT NULL DEFAULT 0,
  discount numeric(12,2) NOT NULL DEFAULT 0,
  subtotal numeric(12,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.pos_sale_items TO authenticated;
GRANT ALL ON public.pos_sale_items TO service_role;
ALTER TABLE public.pos_sale_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage pos_sale_items" ON public.pos_sale_items FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.pos_sale_items (pos_sale_id);
CREATE TRIGGER trg_pos_sale_items_updated BEFORE UPDATE ON public.pos_sale_items FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- NOTIFICATIONS
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type public.notification_type NOT NULL,
  recipient_phone text, message text NOT NULL,
  channel public.notification_channel NOT NULL DEFAULT 'sms',
  status public.notification_status NOT NULL DEFAULT 'pending',
  scheduled_at timestamptz, sent_at timestamptz, related_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage notifications" ON public.notifications FOR ALL TO authenticated
  USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));
CREATE INDEX ON public.notifications (status);
CREATE INDEX ON public.notifications (scheduled_at);
CREATE TRIGGER trg_notifications_updated BEFORE UPDATE ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
