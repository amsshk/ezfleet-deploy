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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      ai_chat_messages: {
        Row: {
          content: string
          created_at: string | null
          id: string
          role: string
          session_id: string
          user_id: string | null
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          role: string
          session_id: string
          user_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          role?: string
          session_id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      bank_accounts: {
        Row: {
          account_name: string
          account_number: string
          account_type: string | null
          bank_name: string
          branch_id: string | null
          created_at: string | null
          currency: string | null
          current_balance: number | null
          id: string
          is_active: boolean | null
          updated_at: string | null
        }
        Insert: {
          account_name: string
          account_number: string
          account_type?: string | null
          bank_name: string
          branch_id?: string | null
          created_at?: string | null
          currency?: string | null
          current_balance?: number | null
          id?: string
          is_active?: boolean | null
          updated_at?: string | null
        }
        Update: {
          account_name?: string
          account_number?: string
          account_type?: string | null
          bank_name?: string
          branch_id?: string | null
          created_at?: string | null
          currency?: string | null
          current_balance?: number | null
          id?: string
          is_active?: boolean | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bank_accounts_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_transactions: {
        Row: {
          account_id: string | null
          ai_confidence: number | null
          ai_suggested_category: string | null
          amount: number
          balance_after: number | null
          category: string | null
          created_at: string | null
          description: string
          duplicate_of: string | null
          id: string
          is_categorized: boolean | null
          is_duplicate: boolean | null
          is_reconciled: boolean | null
          linked_transaction_id: string | null
          merchant_name: string | null
          notes: string | null
          reconciled_at: string | null
          reconciled_by: string | null
          reference_number: string | null
          subcategory: string | null
          tags: string[] | null
          transaction_date: string
          updated_at: string | null
        }
        Insert: {
          account_id?: string | null
          ai_confidence?: number | null
          ai_suggested_category?: string | null
          amount: number
          balance_after?: number | null
          category?: string | null
          created_at?: string | null
          description: string
          duplicate_of?: string | null
          id?: string
          is_categorized?: boolean | null
          is_duplicate?: boolean | null
          is_reconciled?: boolean | null
          linked_transaction_id?: string | null
          merchant_name?: string | null
          notes?: string | null
          reconciled_at?: string | null
          reconciled_by?: string | null
          reference_number?: string | null
          subcategory?: string | null
          tags?: string[] | null
          transaction_date: string
          updated_at?: string | null
        }
        Update: {
          account_id?: string | null
          ai_confidence?: number | null
          ai_suggested_category?: string | null
          amount?: number
          balance_after?: number | null
          category?: string | null
          created_at?: string | null
          description?: string
          duplicate_of?: string | null
          id?: string
          is_categorized?: boolean | null
          is_duplicate?: boolean | null
          is_reconciled?: boolean | null
          linked_transaction_id?: string | null
          merchant_name?: string | null
          notes?: string | null
          reconciled_at?: string | null
          reconciled_by?: string | null
          reference_number?: string | null
          subcategory?: string | null
          tags?: string[] | null
          transaction_date?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bank_transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_transactions_duplicate_of_fkey"
            columns: ["duplicate_of"]
            isOneToOne: false
            referencedRelation: "bank_transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      blacklists: {
        Row: {
          author: string | null
          created_at: string | null
          date_added: string | null
          driving_license: string | null
          id: number
          identity_card: string | null
          name: string | null
          passport: string | null
          reason: string | null
          source: string | null
          status: string | null
          type: string | null
          updated_at: string | null
        }
        Insert: {
          author?: string | null
          created_at?: string | null
          date_added?: string | null
          driving_license?: string | null
          id?: number
          identity_card?: string | null
          name?: string | null
          passport?: string | null
          reason?: string | null
          source?: string | null
          status?: string | null
          type?: string | null
          updated_at?: string | null
        }
        Update: {
          author?: string | null
          created_at?: string | null
          date_added?: string | null
          driving_license?: string | null
          id?: number
          identity_card?: string | null
          name?: string | null
          passport?: string | null
          reason?: string | null
          source?: string | null
          status?: string | null
          type?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      branch_payments: {
        Row: {
          amount: number
          billing_period_end: string
          billing_period_start: string
          branch_id: string
          created_at: string
          id: string
          notes: string | null
          payment_date: string
          payment_method: string | null
          payment_reference: string | null
          status: string
        }
        Insert: {
          amount: number
          billing_period_end: string
          billing_period_start: string
          branch_id: string
          created_at?: string
          id?: string
          notes?: string | null
          payment_date?: string
          payment_method?: string | null
          payment_reference?: string | null
          status?: string
        }
        Update: {
          amount?: number
          billing_period_end?: string
          billing_period_start?: string
          branch_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          payment_date?: string
          payment_method?: string | null
          payment_reference?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "branch_payments_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      branches: {
        Row: {
          created_at: string | null
          email: string | null
          id: string
          is_active: boolean | null
          last_payment_date: string | null
          location: string | null
          monthly_fee: number | null
          name: string
          name_ar: string | null
          phone: string | null
          subscription_end_date: string | null
          subscription_start_date: string | null
          subscription_status: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          last_payment_date?: string | null
          location?: string | null
          monthly_fee?: number | null
          name: string
          name_ar?: string | null
          phone?: string | null
          subscription_end_date?: string | null
          subscription_start_date?: string | null
          subscription_status?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          last_payment_date?: string | null
          location?: string | null
          monthly_fee?: number | null
          name?: string
          name_ar?: string | null
          phone?: string | null
          subscription_end_date?: string | null
          subscription_start_date?: string | null
          subscription_status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      cashbox_transactions: {
        Row: {
          amount_in: number | null
          amount_out: number | null
          author: string | null
          category: string | null
          created_at: string | null
          customer_name: string | null
          date_added: string | null
          description: string
          direction: string | null
          fees: number | null
          id: string
          net_amount: number | null
          notes: string | null
          order_reference: string | null
          payment_method: string | null
          ref_id: string | null
          subcategory: string | null
          transaction_date: string | null
          updated_at: string | null
          vehicle_info: string | null
        }
        Insert: {
          amount_in?: number | null
          amount_out?: number | null
          author?: string | null
          category?: string | null
          created_at?: string | null
          customer_name?: string | null
          date_added?: string | null
          description: string
          direction?: string | null
          fees?: number | null
          id?: string
          net_amount?: number | null
          notes?: string | null
          order_reference?: string | null
          payment_method?: string | null
          ref_id?: string | null
          subcategory?: string | null
          transaction_date?: string | null
          updated_at?: string | null
          vehicle_info?: string | null
        }
        Update: {
          amount_in?: number | null
          amount_out?: number | null
          author?: string | null
          category?: string | null
          created_at?: string | null
          customer_name?: string | null
          date_added?: string | null
          description?: string
          direction?: string | null
          fees?: number | null
          id?: string
          net_amount?: number | null
          notes?: string | null
          order_reference?: string | null
          payment_method?: string | null
          ref_id?: string | null
          subcategory?: string | null
          transaction_date?: string | null
          updated_at?: string | null
          vehicle_info?: string | null
        }
        Relationships: []
      }
      company_settings: {
        Row: {
          company_name: string
          company_name_ar: string | null
          created_at: string | null
          email: string | null
          id: string
          location: string | null
          logo_url: string | null
          mobile: string | null
          owner_name: string | null
          owner_name_ar: string | null
          phone: string | null
          primary_language: string | null
          trn: string | null
          trn_effective_date: string | null
          updated_at: string | null
        }
        Insert: {
          company_name: string
          company_name_ar?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          location?: string | null
          logo_url?: string | null
          mobile?: string | null
          owner_name?: string | null
          owner_name_ar?: string | null
          phone?: string | null
          primary_language?: string | null
          trn?: string | null
          trn_effective_date?: string | null
          updated_at?: string | null
        }
        Update: {
          company_name?: string
          company_name_ar?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          location?: string | null
          logo_url?: string | null
          mobile?: string | null
          owner_name?: string | null
          owner_name_ar?: string | null
          phone?: string | null
          primary_language?: string | null
          trn?: string | null
          trn_effective_date?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      customer_blacklist: {
        Row: {
          blocked_by: string | null
          blocked_date: string | null
          created_at: string | null
          customer_id_number: string
          customer_name: string
          driving_license: string | null
          id: string
          is_active: boolean | null
          notes: string | null
          passport_number: string | null
          reason: string
          risk_level: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          blocked_by?: string | null
          blocked_date?: string | null
          created_at?: string | null
          customer_id_number: string
          customer_name: string
          driving_license?: string | null
          id?: string
          is_active?: boolean | null
          notes?: string | null
          passport_number?: string | null
          reason: string
          risk_level?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          blocked_by?: string | null
          blocked_date?: string | null
          created_at?: string | null
          customer_id_number?: string
          customer_name?: string
          driving_license?: string | null
          id?: string
          is_active?: boolean | null
          notes?: string | null
          passport_number?: string | null
          reason?: string
          risk_level?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      customer_documents: {
        Row: {
          created_at: string | null
          customer_id: string | null
          document_number: string
          document_type: string
          expiry_date: string | null
          file_url: string | null
          id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          customer_id?: string | null
          document_number: string
          document_type: string
          expiry_date?: string | null
          file_url?: string | null
          id?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          customer_id?: string | null
          document_number?: string
          document_type?: string
          expiry_date?: string | null
          file_url?: string | null
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      customer_profiles: {
        Row: {
          blacklist_reason: string | null
          created_at: string | null
          date_of_birth: string | null
          driving_license: string | null
          email: string | null
          emirates_id: string | null
          gender: string | null
          id: string
          is_blacklisted: boolean | null
          license_expiry: string | null
          mobile: string | null
          name_ar: string | null
          name_en: string
          nationality: string | null
          ref_id: string | null
          type: string | null
          updated_at: string | null
        }
        Insert: {
          blacklist_reason?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          driving_license?: string | null
          email?: string | null
          emirates_id?: string | null
          gender?: string | null
          id?: string
          is_blacklisted?: boolean | null
          license_expiry?: string | null
          mobile?: string | null
          name_ar?: string | null
          name_en: string
          nationality?: string | null
          ref_id?: string | null
          type?: string | null
          updated_at?: string | null
        }
        Update: {
          blacklist_reason?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          driving_license?: string | null
          email?: string | null
          emirates_id?: string | null
          gender?: string | null
          id?: string
          is_blacklisted?: boolean | null
          license_expiry?: string | null
          mobile?: string | null
          name_ar?: string | null
          name_en?: string
          nationality?: string | null
          ref_id?: string | null
          type?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      customer_settings: {
        Row: {
          created_at: string | null
          default_country: string | null
          default_profile_category: string | null
          document_types: Json | null
          id: string
          require_address: boolean | null
          require_city: boolean | null
          require_country: boolean | null
          require_date_of_birth: boolean | null
          require_gender: boolean | null
          require_id_number: boolean | null
          require_name_arabic: boolean | null
          require_nationality: boolean | null
          require_passport_number: boolean | null
          require_phone: boolean | null
          require_photo: boolean | null
          show_address: boolean | null
          show_city: boolean | null
          show_country: boolean | null
          show_date_of_birth: boolean | null
          show_gender: boolean | null
          show_id_number: boolean | null
          show_name_arabic: boolean | null
          show_nationality: boolean | null
          show_passport_number: boolean | null
          show_photo: boolean | null
          show_profile_category: boolean | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          default_country?: string | null
          default_profile_category?: string | null
          document_types?: Json | null
          id?: string
          require_address?: boolean | null
          require_city?: boolean | null
          require_country?: boolean | null
          require_date_of_birth?: boolean | null
          require_gender?: boolean | null
          require_id_number?: boolean | null
          require_name_arabic?: boolean | null
          require_nationality?: boolean | null
          require_passport_number?: boolean | null
          require_phone?: boolean | null
          require_photo?: boolean | null
          show_address?: boolean | null
          show_city?: boolean | null
          show_country?: boolean | null
          show_date_of_birth?: boolean | null
          show_gender?: boolean | null
          show_id_number?: boolean | null
          show_name_arabic?: boolean | null
          show_nationality?: boolean | null
          show_passport_number?: boolean | null
          show_photo?: boolean | null
          show_profile_category?: boolean | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          default_country?: string | null
          default_profile_category?: string | null
          document_types?: Json | null
          id?: string
          require_address?: boolean | null
          require_city?: boolean | null
          require_country?: boolean | null
          require_date_of_birth?: boolean | null
          require_gender?: boolean | null
          require_id_number?: boolean | null
          require_name_arabic?: boolean | null
          require_nationality?: boolean | null
          require_passport_number?: boolean | null
          require_phone?: boolean | null
          require_photo?: boolean | null
          show_address?: boolean | null
          show_city?: boolean | null
          show_country?: boolean | null
          show_date_of_birth?: boolean | null
          show_gender?: boolean | null
          show_id_number?: boolean | null
          show_name_arabic?: boolean | null
          show_nationality?: boolean | null
          show_passport_number?: boolean | null
          show_photo?: boolean | null
          show_profile_category?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      eztrack_credentials: {
        Row: {
          access_token: string | null
          client_id: string
          created_at: string | null
          id: string
          is_active: boolean | null
          last_sync_at: string | null
          okta_domain: string
          refresh_token: string | null
          token_expires_at: string | null
          updated_at: string | null
        }
        Insert: {
          access_token?: string | null
          client_id: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          last_sync_at?: string | null
          okta_domain: string
          refresh_token?: string | null
          token_expires_at?: string | null
          updated_at?: string | null
        }
        Update: {
          access_token?: string | null
          client_id?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          last_sync_at?: string | null
          okta_domain?: string
          refresh_token?: string | null
          token_expires_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      eztrack_sync_logs: {
        Row: {
          completed_at: string | null
          created_at: string
          error_message: string | null
          id: string
          started_at: string
          status: string
          vehicles_added: number | null
          vehicles_errored: number | null
          vehicles_found: number | null
          vehicles_updated: number | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          started_at?: string
          status: string
          vehicles_added?: number | null
          vehicles_errored?: number | null
          vehicles_found?: number | null
          vehicles_updated?: number | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          started_at?: string
          status?: string
          vehicles_added?: number | null
          vehicles_errored?: number | null
          vehicles_found?: number | null
          vehicles_updated?: number | null
        }
        Relationships: []
      }
      feature_toggles: {
        Row: {
          category: string | null
          created_at: string | null
          description: string | null
          feature_key: string
          feature_name: string
          id: string
          is_enabled: boolean | null
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          feature_key: string
          feature_name: string
          id?: string
          is_enabled?: boolean | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          feature_key?: string
          feature_name?: string
          id?: string
          is_enabled?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      fines: {
        Row: {
          actual_speed: number | null
          amount: number
          assigned_to_customer: string | null
          authority: string
          branch_id: string | null
          created_at: string
          customer_notified: boolean | null
          description: string | null
          due_date: string | null
          emirate: Database["public"]["Enums"]["uae_emirate"]
          fine_number: string | null
          fine_type: Database["public"]["Enums"]["fine_type"]
          id: string
          location: string | null
          notes: string | null
          payment_date: string | null
          payment_reference: string | null
          plate_number: string
          speed_limit: number | null
          status: Database["public"]["Enums"]["fine_status"]
          synced_at: string | null
          updated_at: string
          vehicle_id: string
          violation_date: string | null
        }
        Insert: {
          actual_speed?: number | null
          amount: number
          assigned_to_customer?: string | null
          authority: string
          branch_id?: string | null
          created_at?: string
          customer_notified?: boolean | null
          description?: string | null
          due_date?: string | null
          emirate: Database["public"]["Enums"]["uae_emirate"]
          fine_number?: string | null
          fine_type: Database["public"]["Enums"]["fine_type"]
          id?: string
          location?: string | null
          notes?: string | null
          payment_date?: string | null
          payment_reference?: string | null
          plate_number: string
          speed_limit?: number | null
          status?: Database["public"]["Enums"]["fine_status"]
          synced_at?: string | null
          updated_at?: string
          vehicle_id: string
          violation_date?: string | null
        }
        Update: {
          actual_speed?: number | null
          amount?: number
          assigned_to_customer?: string | null
          authority?: string
          branch_id?: string | null
          created_at?: string
          customer_notified?: boolean | null
          description?: string | null
          due_date?: string | null
          emirate?: Database["public"]["Enums"]["uae_emirate"]
          fine_number?: string | null
          fine_type?: Database["public"]["Enums"]["fine_type"]
          id?: string
          location?: string | null
          notes?: string | null
          payment_date?: string | null
          payment_reference?: string | null
          plate_number?: string
          speed_limit?: number | null
          status?: Database["public"]["Enums"]["fine_status"]
          synced_at?: string | null
          updated_at?: string
          vehicle_id?: string
          violation_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fines_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      fines_sync_log: {
        Row: {
          authority: string | null
          completed_at: string | null
          emirate: Database["public"]["Enums"]["uae_emirate"] | null
          error_message: string | null
          fines_added: number | null
          fines_found: number | null
          fines_updated: number | null
          id: string
          started_at: string
          status: string
          sync_type: string
        }
        Insert: {
          authority?: string | null
          completed_at?: string | null
          emirate?: Database["public"]["Enums"]["uae_emirate"] | null
          error_message?: string | null
          fines_added?: number | null
          fines_found?: number | null
          fines_updated?: number | null
          id?: string
          started_at?: string
          status: string
          sync_type: string
        }
        Update: {
          authority?: string | null
          completed_at?: string | null
          emirate?: Database["public"]["Enums"]["uae_emirate"] | null
          error_message?: string | null
          fines_added?: number | null
          fines_found?: number | null
          fines_updated?: number | null
          id?: string
          started_at?: string
          status?: string
          sync_type?: string
        }
        Relationships: []
      }
      import_logs: {
        Row: {
          completed_at: string | null
          created_at: string | null
          entity_type: string
          errors: Json | null
          failed_rows: number | null
          file_name: string
          file_path: string
          id: string
          status: string | null
          successful_rows: number | null
          total_rows: number | null
          user_id: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          entity_type: string
          errors?: Json | null
          failed_rows?: number | null
          file_name: string
          file_path: string
          id?: string
          status?: string | null
          successful_rows?: number | null
          total_rows?: number | null
          user_id?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          entity_type?: string
          errors?: Json | null
          failed_rows?: number | null
          file_name?: string
          file_path?: string
          id?: string
          status?: string | null
          successful_rows?: number | null
          total_rows?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      invoices: {
        Row: {
          amount: number | null
          author: string | null
          created_at: string | null
          date_added: string | null
          description: string | null
          due_date: string | null
          follow_up_date: string | null
          id: string
          invoice_date: string | null
          invoice_status: string | null
          mobile: string | null
          name: string | null
          paid: number | null
          recent_note: string | null
          remaining: number | null
          remaining_rental: number | null
          salesman: string | null
          security_deposit: number | null
          tax_amount: number | null
          taxable_amount: number | null
          traffic_fines: number | null
          updated_at: string | null
          vehicle_details: string | null
        }
        Insert: {
          amount?: number | null
          author?: string | null
          created_at?: string | null
          date_added?: string | null
          description?: string | null
          due_date?: string | null
          follow_up_date?: string | null
          id: string
          invoice_date?: string | null
          invoice_status?: string | null
          mobile?: string | null
          name?: string | null
          paid?: number | null
          recent_note?: string | null
          remaining?: number | null
          remaining_rental?: number | null
          salesman?: string | null
          security_deposit?: number | null
          tax_amount?: number | null
          taxable_amount?: number | null
          traffic_fines?: number | null
          updated_at?: string | null
          vehicle_details?: string | null
        }
        Update: {
          amount?: number | null
          author?: string | null
          created_at?: string | null
          date_added?: string | null
          description?: string | null
          due_date?: string | null
          follow_up_date?: string | null
          id?: string
          invoice_date?: string | null
          invoice_status?: string | null
          mobile?: string | null
          name?: string | null
          paid?: number | null
          recent_note?: string | null
          remaining?: number | null
          remaining_rental?: number | null
          salesman?: string | null
          security_deposit?: number | null
          tax_amount?: number | null
          taxable_amount?: number | null
          traffic_fines?: number | null
          updated_at?: string | null
          vehicle_details?: string | null
        }
        Relationships: []
      }
      media: {
        Row: {
          bucket_id: string
          created_at: string | null
          entity_id: string | null
          entity_type: string | null
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          mime_type: string | null
          uploaded_by: string | null
        }
        Insert: {
          bucket_id: string
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          file_name: string
          file_path: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          uploaded_by?: string | null
        }
        Update: {
          bucket_id?: string
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          file_name?: string
          file_path?: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          uploaded_by?: string | null
        }
        Relationships: []
      }
      mileage_history: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          odometer_reading: number
          recorded_by: string | null
          recorded_date: string
          vehicle_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          odometer_reading: number
          recorded_by?: string | null
          recorded_date?: string
          vehicle_id: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          odometer_reading?: number
          recorded_by?: string | null
          recorded_date?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mileage_history_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          advance_payment: number | null
          amount: number | null
          author: string | null
          completed_by: string | null
          completed_on: string | null
          created_at: string | null
          daily_rate: number | null
          date_added: string | null
          discount: number | null
          expected_return_date: string | null
          expiry_date: string | null
          follow_up_date: string | null
          id: string
          invoice_amount: number | null
          make_model: string | null
          mobile: string | null
          name: string | null
          nationality: string | null
          number_of_days: number | null
          order_open_time: string | null
          order_type: string | null
          paid: number | null
          plate_no: string | null
          recent_note: string | null
          reference: string | null
          remaining: number | null
          return_location: string | null
          salesman: string | null
          security_deposit: number | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          advance_payment?: number | null
          amount?: number | null
          author?: string | null
          completed_by?: string | null
          completed_on?: string | null
          created_at?: string | null
          daily_rate?: number | null
          date_added?: string | null
          discount?: number | null
          expected_return_date?: string | null
          expiry_date?: string | null
          follow_up_date?: string | null
          id: string
          invoice_amount?: number | null
          make_model?: string | null
          mobile?: string | null
          name?: string | null
          nationality?: string | null
          number_of_days?: number | null
          order_open_time?: string | null
          order_type?: string | null
          paid?: number | null
          plate_no?: string | null
          recent_note?: string | null
          reference?: string | null
          remaining?: number | null
          return_location?: string | null
          salesman?: string | null
          security_deposit?: number | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          advance_payment?: number | null
          amount?: number | null
          author?: string | null
          completed_by?: string | null
          completed_on?: string | null
          created_at?: string | null
          daily_rate?: number | null
          date_added?: string | null
          discount?: number | null
          expected_return_date?: string | null
          expiry_date?: string | null
          follow_up_date?: string | null
          id?: string
          invoice_amount?: number | null
          make_model?: string | null
          mobile?: string | null
          name?: string | null
          nationality?: string | null
          number_of_days?: number | null
          order_open_time?: string | null
          order_type?: string | null
          paid?: number | null
          plate_no?: string | null
          recent_note?: string | null
          reference?: string | null
          remaining?: number | null
          return_location?: string | null
          salesman?: string | null
          security_deposit?: number | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      pricing_rules: {
        Row: {
          base_daily_rate: number | null
          base_monthly_rate: number | null
          base_weekly_rate: number | null
          branch_id: string | null
          car_group: string | null
          created_at: string | null
          customer_type: string | null
          day_of_week: string | null
          extra_hour_rate: number | null
          extra_km_rate: number | null
          free_km_per_day: number | null
          id: string
          is_active: boolean | null
          max_days: number | null
          min_days: number | null
          multiplier: number
          name: string | null
          one_time_fee: number | null
          priority: number | null
          season: string | null
          updated_at: string | null
          valid_from: string | null
          valid_to: string | null
          vehicle_id: string | null
          vehicle_type: string | null
          weekday_only: boolean | null
          weekend_only: boolean | null
        }
        Insert: {
          base_daily_rate?: number | null
          base_monthly_rate?: number | null
          base_weekly_rate?: number | null
          branch_id?: string | null
          car_group?: string | null
          created_at?: string | null
          customer_type?: string | null
          day_of_week?: string | null
          extra_hour_rate?: number | null
          extra_km_rate?: number | null
          free_km_per_day?: number | null
          id?: string
          is_active?: boolean | null
          max_days?: number | null
          min_days?: number | null
          multiplier?: number
          name?: string | null
          one_time_fee?: number | null
          priority?: number | null
          season?: string | null
          updated_at?: string | null
          valid_from?: string | null
          valid_to?: string | null
          vehicle_id?: string | null
          vehicle_type?: string | null
          weekday_only?: boolean | null
          weekend_only?: boolean | null
        }
        Update: {
          base_daily_rate?: number | null
          base_monthly_rate?: number | null
          base_weekly_rate?: number | null
          branch_id?: string | null
          car_group?: string | null
          created_at?: string | null
          customer_type?: string | null
          day_of_week?: string | null
          extra_hour_rate?: number | null
          extra_km_rate?: number | null
          free_km_per_day?: number | null
          id?: string
          is_active?: boolean | null
          max_days?: number | null
          min_days?: number | null
          multiplier?: number
          name?: string | null
          one_time_fee?: number | null
          priority?: number | null
          season?: string | null
          updated_at?: string | null
          valid_from?: string | null
          valid_to?: string | null
          vehicle_id?: string | null
          vehicle_type?: string | null
          weekday_only?: boolean | null
          weekend_only?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "pricing_rules_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pricing_rules_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          current_branch_id: string | null
          full_name: string | null
          id: string
          is_active: boolean | null
          phone: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          current_branch_id?: string | null
          full_name?: string | null
          id?: string
          is_active?: boolean | null
          phone?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          current_branch_id?: string | null
          full_name?: string | null
          id?: string
          is_active?: boolean | null
          phone?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      rental_damages: {
        Row: {
          carried_forward: boolean | null
          charged_to_customer: number | null
          created_at: string | null
          description: string | null
          estimated_cost: number | null
          final_cost: number | null
          id: string
          is_paid: boolean | null
          is_settled: boolean | null
          location: string
          rental_id: string | null
          reported_at: string
          reported_by_user_id: string | null
          resolved_at: string | null
          settled_at: string | null
          severity: string
          stage: string | null
          type: string
          updated_at: string | null
          vehicle_id: string | null
        }
        Insert: {
          carried_forward?: boolean | null
          charged_to_customer?: number | null
          created_at?: string | null
          description?: string | null
          estimated_cost?: number | null
          final_cost?: number | null
          id?: string
          is_paid?: boolean | null
          is_settled?: boolean | null
          location: string
          rental_id?: string | null
          reported_at?: string
          reported_by_user_id?: string | null
          resolved_at?: string | null
          settled_at?: string | null
          severity?: string
          stage?: string | null
          type: string
          updated_at?: string | null
          vehicle_id?: string | null
        }
        Update: {
          carried_forward?: boolean | null
          charged_to_customer?: number | null
          created_at?: string | null
          description?: string | null
          estimated_cost?: number | null
          final_cost?: number | null
          id?: string
          is_paid?: boolean | null
          is_settled?: boolean | null
          location?: string
          rental_id?: string | null
          reported_at?: string
          reported_by_user_id?: string | null
          resolved_at?: string | null
          settled_at?: string | null
          severity?: string
          stage?: string | null
          type?: string
          updated_at?: string | null
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rental_damages_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: false
            referencedRelation: "rentals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_damages_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      rental_deposit_transactions: {
        Row: {
          amount: number
          created_at: string
          created_by_user_id: string | null
          customer_id: string | null
          direction: string
          id: string
          method: string
          notes: string | null
          reference: string | null
          rental_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          created_by_user_id?: string | null
          customer_id?: string | null
          direction: string
          id?: string
          method: string
          notes?: string | null
          reference?: string | null
          rental_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by_user_id?: string | null
          customer_id?: string | null
          direction?: string
          id?: string
          method?: string
          notes?: string | null
          reference?: string | null
          rental_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rental_deposit_transactions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_deposit_transactions_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: false
            referencedRelation: "rentals"
            referencedColumns: ["id"]
          },
        ]
      }
      rental_payments: {
        Row: {
          amount: number
          created_at: string | null
          created_by: string | null
          customer_id: string | null
          id: string
          invoice_id: string | null
          is_refund: boolean | null
          notes: string | null
          payment_method: string | null
          rental_id: string | null
          transaction_number: string | null
          transaction_type: string | null
          type: string | null
        }
        Insert: {
          amount: number
          created_at?: string | null
          created_by?: string | null
          customer_id?: string | null
          id?: string
          invoice_id?: string | null
          is_refund?: boolean | null
          notes?: string | null
          payment_method?: string | null
          rental_id?: string | null
          transaction_number?: string | null
          transaction_type?: string | null
          type?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          created_by?: string | null
          customer_id?: string | null
          id?: string
          invoice_id?: string | null
          is_refund?: boolean | null
          notes?: string | null
          payment_method?: string | null
          rental_id?: string | null
          transaction_number?: string | null
          transaction_type?: string | null
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rental_payments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_payments_rental_id_fkey"
            columns: ["rental_id"]
            isOneToOne: false
            referencedRelation: "rentals"
            referencedColumns: ["id"]
          },
        ]
      }
      rentals: {
        Row: {
          branch_id: string | null
          created_at: string | null
          created_by_user_id: string | null
          currency: string | null
          customer_id: string | null
          daily_rate: number | null
          days_actual: number | null
          deposit_amount: number | null
          deposit_refunded: number | null
          deposit_taken: number | null
          extra_days: number | null
          extra_hour_rate: number | null
          extra_km: number | null
          extra_km_rate: number | null
          free_km_per_day: number | null
          fuel_level_in: number | null
          fuel_level_out: number | null
          has_damage_in: boolean | null
          has_damage_out: boolean | null
          id: string
          km_driven: number | null
          monthly_rate: number | null
          notes_customer: string | null
          notes_internal: string | null
          odometer_in: number | null
          odometer_out: number | null
          paid_amount: number | null
          pickup_branch_id: string | null
          pickup_datetime_actual: string | null
          pickup_datetime_planned: string
          rental_number: string
          return_branch_id: string | null
          return_datetime_actual: string | null
          return_datetime_planned: string
          salesman: string | null
          status: string | null
          summary_base_rent: number | null
          summary_damage_charge: number | null
          summary_extra_km: number | null
          summary_fines: number | null
          summary_fuel_charge: number | null
          summary_late_fee: number | null
          summary_other_charges: number | null
          summary_total: number | null
          summary_vat: number | null
          total_amount: number | null
          vehicle_id: string | null
          weekly_rate: number | null
        }
        Insert: {
          branch_id?: string | null
          created_at?: string | null
          created_by_user_id?: string | null
          currency?: string | null
          customer_id?: string | null
          daily_rate?: number | null
          days_actual?: number | null
          deposit_amount?: number | null
          deposit_refunded?: number | null
          deposit_taken?: number | null
          extra_days?: number | null
          extra_hour_rate?: number | null
          extra_km?: number | null
          extra_km_rate?: number | null
          free_km_per_day?: number | null
          fuel_level_in?: number | null
          fuel_level_out?: number | null
          has_damage_in?: boolean | null
          has_damage_out?: boolean | null
          id?: string
          km_driven?: number | null
          monthly_rate?: number | null
          notes_customer?: string | null
          notes_internal?: string | null
          odometer_in?: number | null
          odometer_out?: number | null
          paid_amount?: number | null
          pickup_branch_id?: string | null
          pickup_datetime_actual?: string | null
          pickup_datetime_planned: string
          rental_number: string
          return_branch_id?: string | null
          return_datetime_actual?: string | null
          return_datetime_planned: string
          salesman?: string | null
          status?: string | null
          summary_base_rent?: number | null
          summary_damage_charge?: number | null
          summary_extra_km?: number | null
          summary_fines?: number | null
          summary_fuel_charge?: number | null
          summary_late_fee?: number | null
          summary_other_charges?: number | null
          summary_total?: number | null
          summary_vat?: number | null
          total_amount?: number | null
          vehicle_id?: string | null
          weekly_rate?: number | null
        }
        Update: {
          branch_id?: string | null
          created_at?: string | null
          created_by_user_id?: string | null
          currency?: string | null
          customer_id?: string | null
          daily_rate?: number | null
          days_actual?: number | null
          deposit_amount?: number | null
          deposit_refunded?: number | null
          deposit_taken?: number | null
          extra_days?: number | null
          extra_hour_rate?: number | null
          extra_km?: number | null
          extra_km_rate?: number | null
          free_km_per_day?: number | null
          fuel_level_in?: number | null
          fuel_level_out?: number | null
          has_damage_in?: boolean | null
          has_damage_out?: boolean | null
          id?: string
          km_driven?: number | null
          monthly_rate?: number | null
          notes_customer?: string | null
          notes_internal?: string | null
          odometer_in?: number | null
          odometer_out?: number | null
          paid_amount?: number | null
          pickup_branch_id?: string | null
          pickup_datetime_actual?: string | null
          pickup_datetime_planned?: string
          rental_number?: string
          return_branch_id?: string | null
          return_datetime_actual?: string | null
          return_datetime_planned?: string
          salesman?: string | null
          status?: string | null
          summary_base_rent?: number | null
          summary_damage_charge?: number | null
          summary_extra_km?: number | null
          summary_fines?: number | null
          summary_fuel_charge?: number | null
          summary_late_fee?: number | null
          summary_other_charges?: number | null
          summary_total?: number | null
          summary_vat?: number | null
          total_amount?: number | null
          vehicle_id?: string | null
          weekly_rate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "rentals_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentals_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customer_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentals_pickup_branch_id_fkey"
            columns: ["pickup_branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentals_return_branch_id_fkey"
            columns: ["return_branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rentals_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          category: string | null
          created_at: string | null
          date_added: string | null
          id: string
          name_arabic: string | null
          name_english: string | null
          nationality: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          date_added?: string | null
          id: string
          name_arabic?: string | null
          name_english?: string | null
          nationality?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          date_added?: string | null
          id?: string
          name_arabic?: string | null
          name_english?: string | null
          nationality?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      storage_migration_jobs: {
        Row: {
          completed_at: string | null
          copied: Json | null
          copied_files: number | null
          created_at: string | null
          created_by: string | null
          delete_after_copy: boolean | null
          error_count: number | null
          errors: Json | null
          id: string
          processed_files: number | null
          skipped: Json | null
          skipped_files: number | null
          source_bucket: string
          source_path: string | null
          started_at: string | null
          status: string
          target_bucket: string
          total_files: number | null
        }
        Insert: {
          completed_at?: string | null
          copied?: Json | null
          copied_files?: number | null
          created_at?: string | null
          created_by?: string | null
          delete_after_copy?: boolean | null
          error_count?: number | null
          errors?: Json | null
          id?: string
          processed_files?: number | null
          skipped?: Json | null
          skipped_files?: number | null
          source_bucket: string
          source_path?: string | null
          started_at?: string | null
          status?: string
          target_bucket: string
          total_files?: number | null
        }
        Update: {
          completed_at?: string | null
          copied?: Json | null
          copied_files?: number | null
          created_at?: string | null
          created_by?: string | null
          delete_after_copy?: boolean | null
          error_count?: number | null
          errors?: Json | null
          id?: string
          processed_files?: number | null
          skipped?: Json | null
          skipped_files?: number | null
          source_bucket?: string
          source_path?: string | null
          started_at?: string | null
          status?: string
          target_bucket?: string
          total_files?: number | null
        }
        Relationships: []
      }
      system_errors: {
        Row: {
          action: string | null
          context: Json | null
          created_at: string
          error_code: string | null
          error_message: string
          error_stack: string | null
          id: string
          is_resolved: boolean | null
          module: string
          resolved_at: string | null
          resolved_by: string | null
          retry_count: number | null
          severity: string
          user_id: string | null
        }
        Insert: {
          action?: string | null
          context?: Json | null
          created_at?: string
          error_code?: string | null
          error_message: string
          error_stack?: string | null
          id?: string
          is_resolved?: boolean | null
          module: string
          resolved_at?: string | null
          resolved_by?: string | null
          retry_count?: number | null
          severity?: string
          user_id?: string | null
        }
        Update: {
          action?: string | null
          context?: Json | null
          created_at?: string
          error_code?: string | null
          error_message?: string
          error_stack?: string | null
          id?: string
          is_resolved?: boolean | null
          module?: string
          resolved_at?: string | null
          resolved_by?: string | null
          retry_count?: number | null
          severity?: string
          user_id?: string | null
        }
        Relationships: []
      }
      system_logs: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_type: string | null
          id: string
          ip_address: string | null
          module: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          module: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          module?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_branches: {
        Row: {
          branch_id: string
          created_at: string | null
          id: string
          user_id: string
        }
        Insert: {
          branch_id: string
          created_at?: string | null
          id?: string
          user_id: string
        }
        Update: {
          branch_id?: string
          created_at?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_branches_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vehicle_maintenance_log: {
        Row: {
          category: string | null
          created_at: string
          created_by: string | null
          id: string
          log_date: string
          note: string
          odometer_reading: number | null
          status_change: string | null
          vehicle_id: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          log_date?: string
          note: string
          odometer_reading?: number | null
          status_change?: string | null
          vehicle_id?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          log_date?: string
          note?: string
          odometer_reading?: number | null
          status_change?: string | null
          vehicle_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_maintenance_log_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicles: {
        Row: {
          branch_id: string | null
          categories: string[] | null
          chassis_number: string | null
          color: string | null
          created_at: string | null
          current_location: string | null
          daily_rate: number | null
          expected_return_date: string | null
          fuel_type: string | null
          id: string
          image_url: string | null
          insurance_expiry_date: string | null
          is_active: boolean | null
          latest_return_date: string | null
          license_expiry_date: string | null
          make: string
          mileage: number | null
          model: string
          monthly_rate: number | null
          notes: string | null
          odometer: number | null
          plate_number: string
          reference_number: string | null
          sale_date: string | null
          sale_notes: string | null
          sale_price: number | null
          seats: number | null
          sold_to: string | null
          status: Database["public"]["Enums"]["vehicle_status"] | null
          transmission: string | null
          updated_at: string | null
          vin: string | null
          weekly_rate: number | null
          year: number
        }
        Insert: {
          branch_id?: string | null
          categories?: string[] | null
          chassis_number?: string | null
          color?: string | null
          created_at?: string | null
          current_location?: string | null
          daily_rate?: number | null
          expected_return_date?: string | null
          fuel_type?: string | null
          id?: string
          image_url?: string | null
          insurance_expiry_date?: string | null
          is_active?: boolean | null
          latest_return_date?: string | null
          license_expiry_date?: string | null
          make: string
          mileage?: number | null
          model: string
          monthly_rate?: number | null
          notes?: string | null
          odometer?: number | null
          plate_number: string
          reference_number?: string | null
          sale_date?: string | null
          sale_notes?: string | null
          sale_price?: number | null
          seats?: number | null
          sold_to?: string | null
          status?: Database["public"]["Enums"]["vehicle_status"] | null
          transmission?: string | null
          updated_at?: string | null
          vin?: string | null
          weekly_rate?: number | null
          year: number
        }
        Update: {
          branch_id?: string | null
          categories?: string[] | null
          chassis_number?: string | null
          color?: string | null
          created_at?: string | null
          current_location?: string | null
          daily_rate?: number | null
          expected_return_date?: string | null
          fuel_type?: string | null
          id?: string
          image_url?: string | null
          insurance_expiry_date?: string | null
          is_active?: boolean | null
          latest_return_date?: string | null
          license_expiry_date?: string | null
          make?: string
          mileage?: number | null
          model?: string
          monthly_rate?: number | null
          notes?: string | null
          odometer?: number | null
          plate_number?: string
          reference_number?: string | null
          sale_date?: string | null
          sale_notes?: string | null
          sale_price?: number | null
          seats?: number | null
          sold_to?: string | null
          status?: Database["public"]["Enums"]["vehicle_status"] | null
          transmission?: string | null
          updated_at?: string | null
          vin?: string | null
          weekly_rate?: number | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "vehicles_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      vendors: {
        Row: {
          author: string | null
          business_name: string | null
          category: string | null
          created_at: string | null
          date_added: string | null
          id: string
          trn: string | null
          updated_at: string | null
        }
        Insert: {
          author?: string | null
          business_name?: string | null
          category?: string | null
          created_at?: string | null
          date_added?: string | null
          id: string
          trn?: string | null
          updated_at?: string | null
        }
        Update: {
          author?: string | null
          business_name?: string | null
          category?: string | null
          created_at?: string | null
          date_added?: string | null
          id?: string
          trn?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      checkin_rental: {
        Args: {
          p_fuel_level_in: number
          p_fuel_rate_per_percent?: number
          p_has_damage_in?: boolean
          p_odometer_in: number
          p_rental_id: string
          p_return_branch_id: string
          p_user_id?: string
        }
        Returns: Json
      }
      checkout_rental: {
        Args: {
          p_deposit_amount?: number
          p_deposit_method?: string
          p_deposit_reference?: string
          p_fuel_level_out: number
          p_has_damage_out?: boolean
          p_odometer_out: number
          p_rental_id: string
          p_user_id?: string
        }
        Returns: Json
      }
      close_rental: {
        Args: {
          p_admin_override?: boolean
          p_rental_id: string
          p_user_id?: string
        }
        Returns: Json
      }
      commit_staging_to_production: {
        Args: { production_table_name: string; staging_table_name: string }
        Returns: number
      }
      get_rental_damages: {
        Args: { p_rental_id: string }
        Returns: {
          carried_forward: boolean
          charged_to_customer: number
          description: string
          estimated_cost: number
          final_cost: number
          id: string
          is_settled: boolean
          location: string
          photos: Json
          reported_at: string
          severity: string
          stage: string
          type: string
        }[]
      }
      get_rental_financial_summary: {
        Args: { p_rental_id: string }
        Returns: Json
      }
      get_staging_count: {
        Args: { staging_table_name: string }
        Returns: number
      }
      get_staging_preview: {
        Args: { row_limit?: number; staging_table_name: string }
        Returns: Json
      }
      has_branch_access: {
        Args: { _branch_id: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      insert_into_staging: {
        Args: { row_data: Json; staging_table: string }
        Returns: undefined
      }
      record_rental_damage: {
        Args: {
          p_carried_forward?: boolean
          p_description?: string
          p_estimated_cost?: number
          p_location: string
          p_rental_id: string
          p_severity?: string
          p_stage: string
          p_type: string
          p_user_id?: string
          p_vehicle_id: string
        }
        Returns: string
      }
      record_rental_payment: {
        Args: {
          p_amount: number
          p_method?: string
          p_notes?: string
          p_reference?: string
          p_rental_id: string
          p_type?: string
          p_user_id?: string
        }
        Returns: Json
      }
      resolve_rental_pricing: {
        Args: {
          p_branch_id: string
          p_customer_type: string
          p_rental_date?: string
          p_rental_days: number
          p_vehicle_id: string
        }
        Returns: {
          daily_rate: number
          extra_hour_rate: number
          extra_km_rate: number
          free_km_per_day: number
          monthly_rate: number
          one_time_fee: number
          rule_id: string
          rule_name: string
          weekly_rate: number
        }[]
      }
      settle_rental_damage: {
        Args: {
          p_charged_to_customer: number
          p_damage_id: string
          p_final_cost: number
          p_user_id?: string
        }
        Returns: Json
      }
      truncate_staging_table: {
        Args: { table_name: string }
        Returns: undefined
      }
      validate_rental_status_transition: {
        Args: { p_new_status: string; p_old_status: string; p_user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "accountant" | "employee" | "manager" | "customer"
      contract_status: "open" | "closed" | "cancelled"
      fine_status: "pending" | "paid" | "disputed" | "waived" | "overdue"
      fine_type: "traffic" | "salik" | "darb" | "parking" | "other"
      rental_status:
        | "draft"
        | "quote"
        | "reserved"
        | "checked_out"
        | "in_rental"
        | "overdue"
        | "checked_in"
        | "closed"
        | "cancelled"
      uae_emirate:
        | "dubai"
        | "abu_dhabi"
        | "sharjah"
        | "ajman"
        | "ras_al_khaimah"
        | "fujairah"
        | "umm_al_quwain"
      vehicle_status:
        | "available"
        | "rented"
        | "maintenance"
        | "reserved"
        | "sold"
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
      app_role: ["admin", "accountant", "employee", "manager", "customer"],
      contract_status: ["open", "closed", "cancelled"],
      fine_status: ["pending", "paid", "disputed", "waived", "overdue"],
      fine_type: ["traffic", "salik", "darb", "parking", "other"],
      rental_status: [
        "draft",
        "quote",
        "reserved",
        "checked_out",
        "in_rental",
        "overdue",
        "checked_in",
        "closed",
        "cancelled",
      ],
      uae_emirate: [
        "dubai",
        "abu_dhabi",
        "sharjah",
        "ajman",
        "ras_al_khaimah",
        "fujairah",
        "umm_al_quwain",
      ],
      vehicle_status: [
        "available",
        "rented",
        "maintenance",
        "reserved",
        "sold",
      ],
    },
  },
} as const
