-- Assign admin role to existing users to fix the RLS issue
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin' FROM auth.users
ON CONFLICT (user_id, role) DO NOTHING;

-- Assign them as staff as well
INSERT INTO public.staff (user_id, name, staff_role, email)
SELECT id, COALESCE(raw_user_meta_data->>'full_name', email), 'admin', email 
FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

-- Insert Staff (Sylhet Context)
DO $$
DECLARE
  staff1 uuid := gen_random_uuid();
  staff2 uuid := gen_random_uuid();
  staff3 uuid := gen_random_uuid();
  
  owner1 uuid := gen_random_uuid();
  owner2 uuid := gen_random_uuid();
  owner3 uuid := gen_random_uuid();
  owner4 uuid := gen_random_uuid();
  owner5 uuid := gen_random_uuid();

  pet1 uuid := gen_random_uuid();
  pet2 uuid := gen_random_uuid();
  pet3 uuid := gen_random_uuid();
  pet4 uuid := gen_random_uuid();
  pet5 uuid := gen_random_uuid();
BEGIN
  -- Insert dummy staff
  INSERT INTO public.staff (id, name, staff_role, phone, email, specialization, is_active) VALUES
  (staff1, 'Dr. Mominul Islam', 'doctor', '01711223344', 'mominul@sylhetpet.care', 'General Veterinarian', true),
  (staff2, 'Dr. Farhana Yasmin', 'doctor', '01811223344', 'farhana@sylhetpet.care', 'Veterinary Surgeon', true),
  (staff3, 'Rahim Ali', 'technician', '01911223344', 'rahim@sylhetpet.care', 'Lab Technician', true);

  -- Insert dummy owners (Sylhet context)
  INSERT INTO public.owners (id, name, phone, email, address, nid) VALUES
  (owner1, 'Abul Hasan', '01711000001', 'abul.hasan@gmail.com', 'Subidbazar, Sylhet', '1990123456789'),
  (owner2, 'Salma Begum', '01711000002', 'salma.b@yahoo.com', 'Zindabazar, Sylhet', '1985123456789'),
  (owner3, 'Kalam Miah', '01711000003', 'kalam.miah@gmail.com', 'Ambarkhana, Sylhet', '1995123456789'),
  (owner4, 'Jalal Uddin', '01711000004', 'jalal.u@gmail.com', 'Shibganj, Sylhet', '1980123456789'),
  (owner5, 'Nusrat Jahan', '01711000005', 'nusrat.j@hotmail.com', 'Uposhohor, Sylhet', '1992123456789');

  -- Insert dummy pets
  INSERT INTO public.pets (id, owner_id, name, species, breed, age, weight_kg, gender, color) VALUES
  (pet1, owner1, 'Lalu', 'dog', 'Deshi', 2.5, 12.0, 'male', 'Brown'),
  (pet2, owner2, 'Mini', 'cat', 'Persian', 1.2, 4.5, 'female', 'White'),
  (pet3, owner3, 'Tom', 'cat', 'Deshi', 3.0, 5.2, 'male', 'Black & White'),
  (pet4, owner4, 'Tia', 'bird', 'Parrot', 0.8, 0.3, 'female', 'Green'),
  (pet5, owner5, 'Rocky', 'dog', 'German Shepherd', 4.0, 25.0, 'male', 'Black & Tan');

  -- Insert some dummy inventory (Medicines & Products)
  INSERT INTO public.inventory (name, type, category, brand, unit, purchase_price, selling_price, stock_qty) VALUES
  ('Napa Vet 500mg', 'medicine', 'Painkiller', 'Beximco', 'piece', 2.0, 5.0, 500),
  ('Mebex Vet', 'medicine', 'Dewormer', 'Square', 'piece', 15.0, 20.0, 100),
  ('Whiskas Tuna', 'pet_food', 'Cat Food', 'Whiskas', 'piece', 150.0, 180.0, 50),
  ('Deshi Bird Seed', 'pet_food', 'Bird Food', 'Local', 'kg', 60.0, 80.0, 20),
  ('Pet Shampoo', 'grooming_product', 'Shampoo', 'Himalaya', 'piece', 250.0, 300.0, 15);

  -- Insert some appointments
  INSERT INTO public.appointments (pet_id, owner_id, doctor_id, type, date, time, status, chief_complaint) VALUES
  (pet1, owner1, staff1, 'consultation', CURRENT_DATE, '10:00 AM', 'completed', 'Fever and not eating'),
  (pet2, owner2, staff2, 'vaccination', CURRENT_DATE, '11:30 AM', 'scheduled', 'Routine vaccination'),
  (pet3, owner3, staff1, 'followup', CURRENT_DATE + INTERVAL '1 day', '04:00 PM', 'scheduled', 'Skin allergy checkup');

END $$;
