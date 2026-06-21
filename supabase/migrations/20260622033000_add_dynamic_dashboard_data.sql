DO $$
DECLARE
  staff1 uuid;
  staff2 uuid;
  
  -- Owners
  owner1 uuid := gen_random_uuid();
  owner2 uuid := gen_random_uuid();
  owner3 uuid := gen_random_uuid();
  owner4 uuid := gen_random_uuid();
  owner5 uuid := gen_random_uuid();
  owner6 uuid := gen_random_uuid();

  -- Pets
  pet1 uuid := gen_random_uuid();
  pet2 uuid := gen_random_uuid();
  pet3 uuid := gen_random_uuid();
  pet4 uuid := gen_random_uuid();
  pet5 uuid := gen_random_uuid();
  pet6 uuid := gen_random_uuid();
  pet7 uuid := gen_random_uuid();

  -- Invoices & POS
  inv1 uuid := gen_random_uuid();
  inv2 uuid := gen_random_uuid();
  inv3 uuid := gen_random_uuid();
  
  pos1 uuid := gen_random_uuid();
  pos2 uuid := gen_random_uuid();
  pos3 uuid := gen_random_uuid();
  pos4 uuid := gen_random_uuid();
  
  -- Lab Orders
  lab1 uuid := gen_random_uuid();
  lab2 uuid := gen_random_uuid();

BEGIN
  -- Get existing staff to assign things to
  SELECT id INTO staff1 FROM public.staff LIMIT 1;
  SELECT id INTO staff2 FROM public.staff OFFSET 1 LIMIT 1;
  
  -- Insert more owners (Sylhet context)
  INSERT INTO public.owners (id, name, phone, email, address, nid) VALUES
  (owner1, 'Kamal Hossain', '01711220001', 'kamal@gmail.com', 'Khadimnagar, Sylhet', '1988123456789'),
  (owner2, 'Rina Akter', '01711220002', 'rina@yahoo.com', 'Akhalia, Sylhet', '1992123456789'),
  (owner3, 'Shafiqul Islam', '01711220003', 'shafiqul@gmail.com', 'Dargah Mahalla, Sylhet', '1975123456789'),
  (owner4, 'Fatema Begum', '01711220004', 'fatema@gmail.com', 'Tilagarh, Sylhet', '1981123456789'),
  (owner5, 'Rafiq Miah', '01711220005', 'rafiq@hotmail.com', 'Bandarbazar, Sylhet', '1990123456789'),
  (owner6, 'Farida Yasmin', '01711220006', 'farida@gmail.com', 'Majortila, Sylhet', '1993123456789');

  -- Insert more pets
  INSERT INTO public.pets (id, owner_id, name, species, breed, age, weight_kg, gender, color) VALUES
  (pet1, owner1, 'Tiger', 'cat', 'Bengal', 3.5, 5.0, 'male', 'Striped'),
  (pet2, owner2, 'Bella', 'dog', 'Spitz', 2.0, 8.5, 'female', 'White'),
  (pet3, owner3, 'Mitu', 'bird', 'Cockatiel', 1.0, 0.1, 'female', 'Yellow & Grey'),
  (pet4, owner4, 'Oscar', 'cat', 'Persian', 4.0, 6.2, 'male', 'Orange'),
  (pet5, owner5, 'Raja', 'dog', 'Doberman', 5.0, 30.0, 'male', 'Black & Brown'),
  (pet6, owner5, 'Rani', 'dog', 'Doberman', 4.5, 28.0, 'female', 'Black & Brown'),
  (pet7, owner6, 'Chotu', 'rabbit', 'Local', 0.5, 1.2, 'male', 'White');

  -- 1. Appointments Today
  INSERT INTO public.appointments (pet_id, owner_id, doctor_id, type, date, time, status, chief_complaint) VALUES
  (pet1, owner1, staff1, 'consultation', CURRENT_DATE, '09:00 AM', 'scheduled', 'Skin rash and itching'),
  (pet2, owner2, staff2, 'vaccination', CURRENT_DATE, '10:30 AM', 'scheduled', 'Annual boosters'),
  (pet4, owner4, staff1, 'followup', CURRENT_DATE, '02:00 PM', 'scheduled', 'Post-surgery checkup'),
  (pet5, owner5, staff2, 'surgery', CURRENT_DATE, '04:00 PM', 'scheduled', 'Tumor removal'),
  (pet7, owner6, staff1, 'consultation', CURRENT_DATE, '06:00 PM', 'scheduled', 'Not eating since yesterday');

  -- 2. Admissions (Currently Admitted)
  INSERT INTO public.admissions (pet_id, owner_id, assigned_doctor_id, cage_no, admission_date, reason, status) VALUES
  (pet1, owner1, staff1, 'C-01', CURRENT_TIMESTAMP - INTERVAL '2 days', 'Severe dehydration and fever', 'admitted'),
  (pet4, owner4, staff2, 'C-05', CURRENT_TIMESTAMP - INTERVAL '1 day', 'Post-surgery recovery', 'admitted'),
  (pet6, owner5, staff1, 'D-02', CURRENT_TIMESTAMP - INTERVAL '5 hours', 'Accident trauma', 'admitted');

  -- 3. Invoices (Revenue Today)
  INSERT INTO public.invoices (id, source_type, pet_id, owner_id, subtotal, grand_total, paid_amount, due_amount, payment_method, payment_status, created_at) VALUES
  (inv1, 'consultation', pet1, owner1, 1500, 1500, 1500, 0, 'bkash', 'paid', CURRENT_TIMESTAMP),
  (inv2, 'vaccination', pet2, owner2, 2500, 2500, 2500, 0, 'cash', 'paid', CURRENT_TIMESTAMP),
  (inv3, 'admission', pet4, owner4, 5000, 5000, 2000, 3000, 'card', 'partial', CURRENT_TIMESTAMP);

  -- 4. POS Sales (Revenue Today)
  INSERT INTO public.pos_sales (id, sold_by, customer_id, total_amount, paid_amount, payment_method, sale_date, created_at) VALUES
  (pos1, staff1, owner3, 1800, 1800, 'cash', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (pos2, staff2, owner5, 4500, 4500, 'bkash', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (pos3, staff1, owner6, 600, 600, 'nagad', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (pos4, staff2, NULL, 1200, 1200, 'cash', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP); -- walk-in customer

  -- 5. Low Stock Inventory 
  -- Find 5 items to reduce stock to trigger low stock alert
  UPDATE public.inventory SET stock_qty = 5, reorder_level = 10 WHERE id IN (SELECT id FROM public.inventory WHERE name LIKE '%Test%' OR name LIKE '%Vaccine%' OR name LIKE '%Flu%' LIMIT 5);

  -- 6. Pending Lab Tests
  INSERT INTO public.lab_orders (id, pet_id, ordered_by, order_date) VALUES
  (lab1, pet1, staff1, CURRENT_TIMESTAMP),
  (lab2, pet6, staff2, CURRENT_TIMESTAMP);

  INSERT INTO public.lab_order_tests (lab_order_id, test_name, status) VALUES
  (lab1, 'CBC', 'pending'),
  (lab1, 'Liver Function Test', 'sample_collected'),
  (lab2, 'Kidney Function Test', 'processing');

  -- 7. Upcoming Vaccines (Due in next 7 days)
  INSERT INTO public.vaccinations (pet_id, doctor_id, vaccine_name, given_date, next_due_date, notes) VALUES
  (pet3, staff1, 'Avian Polyomavirus Vaccine', CURRENT_DATE - INTERVAL '1 year', CURRENT_DATE + INTERVAL '2 days', 'Annual booster due'),
  (pet5, staff2, 'Rabies Vaccine', CURRENT_DATE - INTERVAL '1 year', CURRENT_DATE + INTERVAL '4 days', 'Annual Rabies shot due'),
  (pet2, staff1, 'Canine Parvovirus', CURRENT_DATE - INTERVAL '6 months', CURRENT_DATE + INTERVAL '1 day', 'Follow up booster');

END $$;
