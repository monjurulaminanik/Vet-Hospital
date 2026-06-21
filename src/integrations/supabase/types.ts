export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admission_daily_logs: {
        Row: {
          admission_id: string
          condition: string | null
          created_at: string
          feeding: string | null
          id: string
          log_date: string
          logged_by: string | null
          notes: string | null
          temperature: number | null
          treatment: string | null
          updated_at: string
          weight: number | null
        }
        Insert: {
          admission_id: string
          condition?: string | null
          created_at?: string
          feeding?: string | null
          id?: string
          log_date?: string
          logged_by?: string | null
          notes?: string | null
          temperature?: number | null
          treatment?: string | null
          updated_at?: string
          weight?: number | null
        }
        Update: {
          admission_id?: string
          condition?: string | null
          created_at?: string
          feeding?: string | null
          id?: string
          log_date?: string
          logged_by?: string | null
          notes?: string | null
          temperature?: number | null
          treatment?: string | null
          updated_at?: string
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "admission_daily_logs_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admission_daily_logs_logged_by_fkey"
            columns: ["logged_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      admissions: {
        Row: {
          admission_date: string
          admitted_by: string | null
          assigned_doctor_id: string | null
          cage_no: string | null
          created_at: string
          discharge_date: string | null
          discharge_summary: string | null
          id: string
          invoice_id: string | null
          owner_id: string
          pet_id: string
          reason: string | null
          status: Database["public"]["Enums"]["admission_status"]
          updated_at: string
        }
        Insert: {
          admission_date?: string
          admitted_by?: string | null
          assigned_doctor_id?: string | null
          cage_no?: string | null
          created_at?: string
          discharge_date?: string | null
          discharge_summary?: string | null
          id?: string
          invoice_id?: string | null
          owner_id: string
          pet_id: string
          reason?: string | null
          status?: Database["public"]["Enums"]["admission_status"]
          updated_at?: string
        }
        Update: {
          admission_date?: string
          admitted_by?: string | null
          assigned_doctor_id?: string | null
          cage_no?: string | null
          created_at?: string
          discharge_date?: string | null
          discharge_summary?: string | null
          id?: string
          invoice_id?: string | null
          owner_id?: string
          pet_id?: string
          reason?: string | null
          status?: Database["public"]["Enums"]["admission_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "admissions_admitted_by_fkey"
            columns: ["admitted_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admissions_assigned_doctor_id_fkey"
            columns: ["assigned_doctor_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admissions_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admissions_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "owners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admissions_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          chief_complaint: string | null
          created_at: string
          date: string
          doctor_id: string | null
          id: string
          notes: string | null
          owner_id: string
          pet_id: string
          status: Database["public"]["Enums"]["appointment_status"]
          time: string | null
          type: Database["public"]["Enums"]["appointment_type"]
          updated_at: string
        }
        Insert: {
          chief_complaint?: string | null
          created_at?: string
          date: string
          doctor_id?: string | null
          id?: string
          notes?: string | null
          owner_id: string
          pet_id: string
          status?: Database["public"]["Enums"]["appointment_status"]
          time?: string | null
          type?: Database["public"]["Enums"]["appointment_type"]
          updated_at?: string
        }
        Update: {
          chief_complaint?: string | null
          created_at?: string
          date?: string
          doctor_id?: string | null
          id?: string
          notes?: string | null
          owner_id?: string
          pet_id?: string
          status?: Database["public"]["Enums"]["appointment_status"]
          time?: string | null
          type?: Database["public"]["Enums"]["appointment_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "owners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      consultations: {
        Row: {
          appointment_id: string | null
          clinical_notes: string | null
          created_at: string
          diagnosis: string | null
          doctor_id: string | null
          follow_up_date: string | null
          id: string
          pet_id: string
          symptoms: string[]
          temperature: number | null
          updated_at: string
          visit_date: string
          weight: number | null
        }
        Insert: {
          appointment_id?: string | null
          clinical_notes?: string | null
          created_at?: string
          diagnosis?: string | null
          doctor_id?: string | null
          follow_up_date?: string | null
          id?: string
          pet_id: string
          symptoms?: string[]
          temperature?: number | null
          updated_at?: string
          visit_date?: string
          weight?: number | null
        }
        Update: {
          appointment_id?: string | null
          clinical_notes?: string | null
          created_at?: string
          diagnosis?: string | null
          doctor_id?: string | null
          follow_up_date?: string | null
          id?: string
          pet_id?: string
          symptoms?: string[]
          temperature?: number | null
          updated_at?: string
          visit_date?: string
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "consultations_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      grooming_service_items: {
        Row: {
          created_at: string
          grooming_service_id: string
          id: string
          price: number
          service_type: Database["public"]["Enums"]["grooming_service_type"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          grooming_service_id: string
          id?: string
          price?: number
          service_type: Database["public"]["Enums"]["grooming_service_type"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          grooming_service_id?: string
          id?: string
          price?: number
          service_type?: Database["public"]["Enums"]["grooming_service_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grooming_service_items_grooming_service_id_fkey"
            columns: ["grooming_service_id"]
            isOneToOne: false
            referencedRelation: "grooming_services"
            referencedColumns: ["id"]
          },
        ]
      }
      grooming_services: {
        Row: {
          created_at: string
          groomer_id: string | null
          id: string
          invoice_id: string | null
          notes: string | null
          owner_id: string
          pet_id: string
          scheduled_date: string
          scheduled_time: string | null
          status: Database["public"]["Enums"]["grooming_status"]
          total_amount: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          groomer_id?: string | null
          id?: string
          invoice_id?: string | null
          notes?: string | null
          owner_id: string
          pet_id: string
          scheduled_date: string
          scheduled_time?: string | null
          status?: Database["public"]["Enums"]["grooming_status"]
          total_amount?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          groomer_id?: string | null
          id?: string
          invoice_id?: string | null
          notes?: string | null
          owner_id?: string
          pet_id?: string
          scheduled_date?: string
          scheduled_time?: string | null
          status?: Database["public"]["Enums"]["grooming_status"]
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grooming_services_groomer_id_fkey"
            columns: ["groomer_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grooming_services_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grooming_services_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "owners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grooming_services_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory: {
        Row: {
          batch_no: string | null
          brand: string | null
          category: string | null
          created_at: string
          expiry_date: string | null
          id: string
          name: string
          purchase_price: number
          reorder_level: number
          selling_price: number
          sku: string | null
          stock_qty: number
          supplier: string | null
          type: Database["public"]["Enums"]["inventory_type"]
          unit: Database["public"]["Enums"]["inventory_unit"]
          updated_at: string
        }
        Insert: {
          batch_no?: string | null
          brand?: string | null
          category?: string | null
          created_at?: string
          expiry_date?: string | null
          id?: string
          name: string
          purchase_price?: number
          reorder_level?: number
          selling_price?: number
          sku?: string | null
          stock_qty?: number
          supplier?: string | null
          type: Database["public"]["Enums"]["inventory_type"]
          unit?: Database["public"]["Enums"]["inventory_unit"]
          updated_at?: string
        }
        Update: {
          batch_no?: string | null
          brand?: string | null
          category?: string | null
          created_at?: string
          expiry_date?: string | null
          id?: string
          name?: string
          purchase_price?: number
          reorder_level?: number
          selling_price?: number
          sku?: string | null
          stock_qty?: number
          supplier?: string | null
          type?: Database["public"]["Enums"]["inventory_type"]
          unit?: Database["public"]["Enums"]["inventory_unit"]
          updated_at?: string
        }
        Relationships: []
      }
      invoice_items: {
        Row: {
          created_at: string
          description: string
          discount: number
          id: string
          invoice_id: string
          qty: number
          subtotal: number
          unit_price: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          description: string
          discount?: number
          id?: string
          invoice_id: string
          qty?: number
          subtotal?: number
          unit_price?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          discount?: number
          id?: string
          invoice_id?: string
          qty?: number
          subtotal?: number
          unit_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          created_at: string
          discount_total: number
          due_amount: number
          grand_total: number
          id: string
          invoice_no: string | null
          owner_id: string | null
          paid_amount: number
          paid_at: string | null
          payment_method: Database["public"]["Enums"]["payment_method"] | null
          payment_status: Database["public"]["Enums"]["payment_status"]
          pet_id: string | null
          source_id: string | null
          source_type: Database["public"]["Enums"]["invoice_source_type"]
          subtotal: number
          tax: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          discount_total?: number
          due_amount?: number
          grand_total?: number
          id?: string
          invoice_no?: string | null
          owner_id?: string | null
          paid_amount?: number
          paid_at?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          pet_id?: string | null
          source_id?: string | null
          source_type: Database["public"]["Enums"]["invoice_source_type"]
          subtotal?: number
          tax?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          discount_total?: number
          due_amount?: number
          grand_total?: number
          id?: string
          invoice_no?: string | null
          owner_id?: string | null
          paid_amount?: number
          paid_at?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          pet_id?: string | null
          source_id?: string | null
          source_type?: Database["public"]["Enums"]["invoice_source_type"]
          subtotal?: number
          tax?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "owners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_order_tests: {
        Row: {
          created_at: string
          id: string
          lab_order_id: string
          status: Database["public"]["Enums"]["lab_test_status"]
          test_code: string | null
          test_name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          lab_order_id: string
          status?: Database["public"]["Enums"]["lab_test_status"]
          test_code?: string | null
          test_name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          lab_order_id?: string
          status?: Database["public"]["Enums"]["lab_test_status"]
          test_code?: string | null
          test_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_order_tests_lab_order_id_fkey"
            columns: ["lab_order_id"]
            isOneToOne: false
            referencedRelation: "lab_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_orders: {
        Row: {
          consultation_id: string | null
          created_at: string
          id: string
          order_date: string
          ordered_by: string | null
          pet_id: string
          sample_collected_at: string | null
          updated_at: string
        }
        Insert: {
          consultation_id?: string | null
          created_at?: string
          id?: string
          order_date?: string
          ordered_by?: string | null
          pet_id: string
          sample_collected_at?: string | null
          updated_at?: string
        }
        Update: {
          consultation_id?: string | null
          created_at?: string
          id?: string
          order_date?: string
          ordered_by?: string | null
          pet_id?: string
          sample_collected_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_orders_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_orders_ordered_by_fkey"
            columns: ["ordered_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_orders_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_result_values: {
        Row: {
          created_at: string
          id: string
          lab_result_id: string
          normal_range: string | null
          parameter: string | null
          status: Database["public"]["Enums"]["lab_value_status"]
          test_name: string
          unit: string | null
          updated_at: string
          value: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          lab_result_id: string
          normal_range?: string | null
          parameter?: string | null
          status?: Database["public"]["Enums"]["lab_value_status"]
          test_name: string
          unit?: string | null
          updated_at?: string
          value?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          lab_result_id?: string
          normal_range?: string | null
          parameter?: string | null
          status?: Database["public"]["Enums"]["lab_value_status"]
          test_name?: string
          unit?: string | null
          updated_at?: string
          value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lab_result_values_lab_result_id_fkey"
            columns: ["lab_result_id"]
            isOneToOne: false
            referencedRelation: "lab_results"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_results: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          lab_order_id: string
          pet_id: string
          remarks: string | null
          report_file_url: string | null
          technician_id: string | null
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          lab_order_id: string
          pet_id: string
          remarks?: string | null
          report_file_url?: string | null
          technician_id?: string | null
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          lab_order_id?: string
          pet_id?: string
          remarks?: string | null
          report_file_url?: string | null
          technician_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_results_lab_order_id_fkey"
            columns: ["lab_order_id"]
            isOneToOne: false
            referencedRelation: "lab_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_results_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_results_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          channel: Database["public"]["Enums"]["notification_channel"]
          created_at: string
          id: string
          message: string
          recipient_phone: string | null
          related_id: string | null
          scheduled_at: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["notification_status"]
          type: Database["public"]["Enums"]["notification_type"]
          updated_at: string
        }
        Insert: {
          channel?: Database["public"]["Enums"]["notification_channel"]
          created_at?: string
          id?: string
          message: string
          recipient_phone?: string | null
          related_id?: string | null
          scheduled_at?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["notification_status"]
          type: Database["public"]["Enums"]["notification_type"]
          updated_at?: string
        }
        Update: {
          channel?: Database["public"]["Enums"]["notification_channel"]
          created_at?: string
          id?: string
          message?: string
          recipient_phone?: string | null
          related_id?: string | null
          scheduled_at?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["notification_status"]
          type?: Database["public"]["Enums"]["notification_type"]
          updated_at?: string
        }
        Relationships: []
      }
      owners: {
        Row: {
          address: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          nid: string | null
          phone: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          nid?: string | null
          phone: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          nid?: string | null
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      pets: {
        Row: {
          age: number | null
          allergies: string[]
          breed: string | null
          chronic_conditions: string[]
          color: string | null
          created_at: string
          gender: Database["public"]["Enums"]["pet_gender"] | null
          id: string
          is_admitted: boolean
          name: string
          owner_id: string
          profile_photo_url: string | null
          species: Database["public"]["Enums"]["pet_species"]
          updated_at: string
          weight_kg: number | null
        }
        Insert: {
          age?: number | null
          allergies?: string[]
          breed?: string | null
          chronic_conditions?: string[]
          color?: string | null
          created_at?: string
          gender?: Database["public"]["Enums"]["pet_gender"] | null
          id?: string
          is_admitted?: boolean
          name: string
          owner_id: string
          profile_photo_url?: string | null
          species: Database["public"]["Enums"]["pet_species"]
          updated_at?: string
          weight_kg?: number | null
        }
        Update: {
          age?: number | null
          allergies?: string[]
          breed?: string | null
          chronic_conditions?: string[]
          color?: string | null
          created_at?: string
          gender?: Database["public"]["Enums"]["pet_gender"] | null
          id?: string
          is_admitted?: boolean
          name?: string
          owner_id?: string
          profile_photo_url?: string | null
          species?: Database["public"]["Enums"]["pet_species"]
          updated_at?: string
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pets_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "owners"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_sale_items: {
        Row: {
          created_at: string
          discount: number
          id: string
          inventory_id: string | null
          pos_sale_id: string
          product_name: string
          qty: number
          subtotal: number
          unit_price: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          discount?: number
          id?: string
          inventory_id?: string | null
          pos_sale_id: string
          product_name: string
          qty?: number
          subtotal?: number
          unit_price?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          discount?: number
          id?: string
          inventory_id?: string | null
          pos_sale_id?: string
          product_name?: string
          qty?: number
          subtotal?: number
          unit_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_sale_items_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "inventory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_sale_items_pos_sale_id_fkey"
            columns: ["pos_sale_id"]
            isOneToOne: false
            referencedRelation: "pos_sales"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_sales: {
        Row: {
          created_at: string
          customer_id: string | null
          discount: number
          id: string
          invoice_id: string | null
          paid_amount: number
          payment_method: Database["public"]["Enums"]["payment_method"]
          sale_date: string
          sold_by: string | null
          total_amount: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          customer_id?: string | null
          discount?: number
          id?: string
          invoice_id?: string | null
          paid_amount?: number
          payment_method?: Database["public"]["Enums"]["payment_method"]
          sale_date?: string
          sold_by?: string | null
          total_amount?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          discount?: number
          id?: string
          invoice_id?: string | null
          paid_amount?: number
          payment_method?: Database["public"]["Enums"]["payment_method"]
          sale_date?: string
          sold_by?: string | null
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_sales_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "owners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_sales_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_sales_sold_by_fkey"
            columns: ["sold_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      prescription_items: {
        Row: {
          created_at: string
          dose: string | null
          duration: string | null
          frequency: string | null
          id: string
          instructions: string | null
          inventory_id: string | null
          medicine_name: string
          prescription_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          dose?: string | null
          duration?: string | null
          frequency?: string | null
          id?: string
          instructions?: string | null
          inventory_id?: string | null
          medicine_name: string
          prescription_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          dose?: string | null
          duration?: string | null
          frequency?: string | null
          id?: string
          instructions?: string | null
          inventory_id?: string | null
          medicine_name?: string
          prescription_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prescription_items_inventory_id_fkey"
            columns: ["inventory_id"]
            isOneToOne: false
            referencedRelation: "inventory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescription_items_prescription_id_fkey"
            columns: ["prescription_id"]
            isOneToOne: false
            referencedRelation: "prescriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      prescriptions: {
        Row: {
          consultation_id: string | null
          created_at: string
          date: string
          doctor_id: string | null
          id: string
          notes: string | null
          pet_id: string
          updated_at: string
        }
        Insert: {
          consultation_id?: string | null
          created_at?: string
          date?: string
          doctor_id?: string | null
          id?: string
          notes?: string | null
          pet_id: string
          updated_at?: string
        }
        Update: {
          consultation_id?: string | null
          created_at?: string
          date?: string
          doctor_id?: string | null
          id?: string
          notes?: string | null
          pet_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prescriptions_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
        }
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
        }
        Relationships: []
      }
      staff: {
        Row: {
          created_at: string
          email: string | null
          id: string
          is_active: boolean
          joining_date: string | null
          name: string
          phone: string | null
          salary: number | null
          specialization: string | null
          staff_role: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          joining_date?: string | null
          name: string
          phone?: string | null
          salary?: number | null
          specialization?: string | null
          staff_role: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          joining_date?: string | null
          name?: string
          phone?: string | null
          salary?: number | null
          specialization?: string | null
          staff_role?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      surgeries: {
        Row: {
          actual_date: string | null
          anesthesia_type: string | null
          assistants: string[]
          complications: string | null
          created_at: string
          duration_min: number | null
          id: string
          invoice_id: string | null
          lead_surgeon_id: string | null
          pet_id: string
          post_op_notes: string | null
          pre_op_notes: string | null
          scheduled_date: string | null
          status: Database["public"]["Enums"]["surgery_status"]
          surgery_type: string
          updated_at: string
        }
        Insert: {
          actual_date?: string | null
          anesthesia_type?: string | null
          assistants?: string[]
          complications?: string | null
          created_at?: string
          duration_min?: number | null
          id?: string
          invoice_id?: string | null
          lead_surgeon_id?: string | null
          pet_id: string
          post_op_notes?: string | null
          pre_op_notes?: string | null
          scheduled_date?: string | null
          status?: Database["public"]["Enums"]["surgery_status"]
          surgery_type: string
          updated_at?: string
        }
        Update: {
          actual_date?: string | null
          anesthesia_type?: string | null
          assistants?: string[]
          complications?: string | null
          created_at?: string
          duration_min?: number | null
          id?: string
          invoice_id?: string | null
          lead_surgeon_id?: string | null
          pet_id?: string
          post_op_notes?: string | null
          pre_op_notes?: string | null
          scheduled_date?: string | null
          status?: Database["public"]["Enums"]["surgery_status"]
          surgery_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "surgeries_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "surgeries_lead_surgeon_id_fkey"
            columns: ["lead_surgeon_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "surgeries_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vaccinations: {
        Row: {
          batch_no: string | null
          created_at: string
          doctor_id: string | null
          given_date: string
          id: string
          invoice_id: string | null
          next_due_date: string | null
          notes: string | null
          pet_id: string
          updated_at: string
          vaccine_name: string
          vaccine_type: string | null
        }
        Insert: {
          batch_no?: string | null
          created_at?: string
          doctor_id?: string | null
          given_date: string
          id?: string
          invoice_id?: string | null
          next_due_date?: string | null
          notes?: string | null
          pet_id: string
          updated_at?: string
          vaccine_name: string
          vaccine_type?: string | null
        }
        Update: {
          batch_no?: string | null
          created_at?: string
          doctor_id?: string | null
          given_date?: string
          id?: string
          invoice_id?: string | null
          next_due_date?: string | null
          notes?: string | null
          pet_id?: string
          updated_at?: string
          vaccine_name?: string
          vaccine_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vaccinations_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vaccinations_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vaccinations_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff_or_admin: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      admission_status: "admitted" | "discharged" | "transferred" | "deceased"
      app_role: "admin" | "staff" | "doctor" | "receptionist" | "groomer"
      appointment_status: "scheduled" | "completed" | "cancelled" | "no_show"
      appointment_type: "consultation" | "surgery" | "vaccination" | "followup"
      grooming_service_type:
        | "bath"
        | "haircut"
        | "nail_trim"
        | "ear_clean"
        | "full_grooming"
        | "other"
      grooming_status: "booked" | "in_progress" | "completed" | "cancelled"
      inventory_type:
        | "medicine"
        | "grooming_product"
        | "pet_food"
        | "accessory"
        | "surgical_supply"
      inventory_unit: "piece" | "ml" | "mg" | "kg" | "strip"
      invoice_source_type:
        | "consultation"
        | "surgery"
        | "vaccination"
        | "lab"
        | "admission"
        | "grooming"
        | "pos"
      lab_test_status:
        | "pending"
        | "sample_collected"
        | "processing"
        | "completed"
      lab_value_status: "normal" | "high" | "low" | "critical"
      notification_channel: "whatsapp" | "sms" | "email"
      notification_status: "pending" | "sent" | "failed"
      notification_type:
        | "appointment_reminder"
        | "vaccine_due"
        | "followup"
        | "admission_alert"
      payment_method: "cash" | "card" | "bkash" | "nagad" | "credit"
      payment_status: "paid" | "partial" | "due"
      pet_gender: "male" | "female"
      pet_species: "dog" | "cat" | "bird" | "rabbit" | "other"
      surgery_status: "scheduled" | "in_progress" | "completed" | "cancelled"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      admission_status: ["admitted", "discharged", "transferred", "deceased"],
      app_role: ["admin", "staff", "doctor", "receptionist", "groomer"],
      appointment_status: ["scheduled", "completed", "cancelled", "no_show"],
      appointment_type: ["consultation", "surgery", "vaccination", "followup"],
      grooming_service_type: [
        "bath",
        "haircut",
        "nail_trim",
        "ear_clean",
        "full_grooming",
        "other",
      ],
      grooming_status: ["booked", "in_progress", "completed", "cancelled"],
      inventory_type: [
        "medicine",
        "grooming_product",
        "pet_food",
        "accessory",
        "surgical_supply",
      ],
      inventory_unit: ["piece", "ml", "mg", "kg", "strip"],
      invoice_source_type: [
        "consultation",
        "surgery",
        "vaccination",
        "lab",
        "admission",
        "grooming",
        "pos",
      ],
      lab_test_status: [
        "pending",
        "sample_collected",
        "processing",
        "completed",
      ],
      lab_value_status: ["normal", "high", "low", "critical"],
      notification_channel: ["whatsapp", "sms", "email"],
      notification_status: ["pending", "sent", "failed"],
      notification_type: [
        "appointment_reminder",
        "vaccine_due",
        "followup",
        "admission_alert",
      ],
      payment_method: ["cash", "card", "bkash", "nagad", "credit"],
      payment_status: ["paid", "partial", "due"],
      pet_gender: ["male", "female"],
      pet_species: ["dog", "cat", "bird", "rabbit", "other"],
      surgery_status: ["scheduled", "in_progress", "completed", "cancelled"],
    },
  },
} as const
