
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "case_documents": {
                  Row: {
                    "case_id": string,"created_at": string,"deleted_at": string | null,"doc_type": string,"drive_url": string,"id": string,"is_active": boolean,"title": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "case_id": string,"created_at"?: string,"deleted_at"?: string | null,"doc_type": string,"drive_url": string,"id"?: string,"is_active"?: boolean,"title": string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "case_id"?: string,"created_at"?: string,"deleted_at"?: string | null,"doc_type"?: string,"drive_url"?: string,"id"?: string,"is_active"?: boolean,"title"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_case_documents_case"
      columns: ["workspace_id","case_id"]
isOneToOne: false
      referencedRelation: "cases"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"case_clients": {
                  Row: {
                    "case_id": string,"client_id": string,"created_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "case_id": string,"client_id": string,"created_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "case_id"?: string,"client_id"?: string,"created_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_case_clients_case"
      columns: ["workspace_id","case_id"]
isOneToOne: false
      referencedRelation: "cases"
      referencedColumns: ["workspace_id","id"]
    },
                    {
      foreignKeyName: "fk_case_clients_member"
      columns: ["workspace_id","client_id"]
isOneToOne: false
      referencedRelation: "workspace_members"
      referencedColumns: ["workspace_id","user_id"]
    }
                  ]
                },"case_notes": {
                  Row: {
                    "author_id": string,"case_id": string,"content": string,"created_at": string,"deleted_at": string | null,"id": string,"is_active": boolean,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"case_id": string,"content": string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"is_active"?: boolean,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "author_id"?: string,"case_id"?: string,"content"?: string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"is_active"?: boolean,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_case_notes_author"
      columns: ["workspace_id","author_id"]
isOneToOne: false
      referencedRelation: "workspace_members"
      referencedColumns: ["workspace_id","user_id"]
    },{
      foreignKeyName: "fk_case_notes_case"
      columns: ["workspace_id","case_id"]
isOneToOne: false
      referencedRelation: "cases"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"case_state_history": {
                  Row: {
                    "case_id": string,"created_at": string,"created_by": string | null,"id": string,"state_text": string,"updated_at": string | null,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "case_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"state_text": string,"updated_at"?: string | null,"workspace_id": string
                  }
                  Update: {
                    "case_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"state_text"?: string,"updated_at"?: string | null,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_case_state_history_case"
      columns: ["workspace_id","case_id"]
isOneToOne: false
      referencedRelation: "cases"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"cases": {
                  Row: {
                    "case_number": string,"case_type": Database["public"]['Enums']["case_type"],"client_id": string,"created_at": string,"deleted_at": string | null,"description": string | null,"google_drive_folder_url": string | null,"id": string,"is_active": boolean,"public_case_state": string,"public_state_updated_at": string,"status": Database["public"]['Enums']["case_status"],"title": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "case_number": string,"case_type"?: Database["public"]['Enums']["case_type"],"client_id": string,"created_at"?: string,"deleted_at"?: string | null,"description"?: string | null,"google_drive_folder_url"?: string | null,"id"?: string,"is_active"?: boolean,"public_case_state"?: string,"public_state_updated_at"?: string,"status"?: Database["public"]['Enums']["case_status"],"title": string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "case_number"?: string,"case_type"?: Database["public"]['Enums']["case_type"],"client_id"?: string,"created_at"?: string,"deleted_at"?: string | null,"description"?: string | null,"google_drive_folder_url"?: string | null,"id"?: string,"is_active"?: boolean,"public_case_state"?: string,"public_state_updated_at"?: string,"status"?: Database["public"]['Enums']["case_status"],"title"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cases_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fk_cases_client_member"
      columns: ["workspace_id","client_id"]
isOneToOne: false
      referencedRelation: "workspace_members"
      referencedColumns: ["workspace_id","user_id"]
    }
                  ]
                },"client_private_labels": {
                  Row: {
                    "client_id": string,"created_at": string,"private_label": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"created_at"?: string,"private_label": string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "client_id"?: string,"created_at"?: string,"private_label"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_client_private_labels_member"
      columns: ["workspace_id","client_id"]
isOneToOne: true
      referencedRelation: "workspace_members"
      referencedColumns: ["workspace_id","user_id"]
    }
                  ]
                },"device_push_tokens": {
                  Row: {
                    "created_at": string,"expo_push_token": string,"id": string,"is_active": boolean,"platform": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"expo_push_token": string,"id"?: string,"is_active"?: boolean,"platform": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"expo_push_token"?: string,"id"?: string,"is_active"?: boolean,"platform"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "device_push_tokens_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"hearings": {
                  Row: {
                    "case_id": string,"court_address": string | null,"court_name": string,"courtroom": string | null,"created_at": string,"deleted_at": string | null,"ends_at": string | null,"format": Database["public"]['Enums']["hearing_format"],"hearing_type": string | null,"id": string,"is_active": boolean,"judge": string | null,"note": string | null,"reminder_sent_24h": boolean,"starts_at": string,"status": Database["public"]['Enums']["hearing_status"],"updated_at": string,"video_conference_url": string | null,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "case_id": string,"court_address"?: string | null,"court_name": string,"courtroom"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"ends_at"?: string | null,"format"?: Database["public"]['Enums']["hearing_format"],"hearing_type"?: string | null,"id"?: string,"is_active"?: boolean,"judge"?: string | null,"note"?: string | null,"reminder_sent_24h"?: boolean,"starts_at": string,"status"?: Database["public"]['Enums']["hearing_status"],"updated_at"?: string,"video_conference_url"?: string | null,"workspace_id": string
                  }
                  Update: {
                    "case_id"?: string,"court_address"?: string | null,"court_name"?: string,"courtroom"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"ends_at"?: string | null,"format"?: Database["public"]['Enums']["hearing_format"],"hearing_type"?: string | null,"id"?: string,"is_active"?: boolean,"judge"?: string | null,"note"?: string | null,"reminder_sent_24h"?: boolean,"starts_at"?: string,"status"?: Database["public"]['Enums']["hearing_status"],"updated_at"?: string,"video_conference_url"?: string | null,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_hearings_case"
      columns: ["workspace_id","case_id"]
isOneToOne: false
      referencedRelation: "cases"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"invoices": {
                  Row: {
                    "amount": number,"case_id": string | null,"client_id": string,"created_at": string,"deleted_at": string | null,"description": string | null,"due_date": string | null,"iban_details": string | null,"id": string,"invoice_number": string,"is_active": boolean,"issued_date": string,"paid_amount": number,"paid_at": string | null,"payment_link": string | null,"service_title": string,"status": Database["public"]['Enums']["invoice_status"],"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"case_id"?: string | null,"client_id": string,"created_at"?: string,"deleted_at"?: string | null,"description"?: string | null,"due_date"?: string | null,"iban_details"?: string | null,"id"?: string,"invoice_number": string,"is_active"?: boolean,"issued_date"?: string,"paid_amount"?: number,"paid_at"?: string | null,"payment_link"?: string | null,"service_title": string,"status"?: Database["public"]['Enums']["invoice_status"],"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "amount"?: number,"case_id"?: string | null,"client_id"?: string,"created_at"?: string,"deleted_at"?: string | null,"description"?: string | null,"due_date"?: string | null,"iban_details"?: string | null,"id"?: string,"invoice_number"?: string,"is_active"?: boolean,"issued_date"?: string,"paid_amount"?: number,"paid_at"?: string | null,"payment_link"?: string | null,"service_title"?: string,"status"?: Database["public"]['Enums']["invoice_status"],"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_invoices_case"
      columns: ["workspace_id","case_id"]
isOneToOne: false
      referencedRelation: "cases"
      referencedColumns: ["workspace_id","id"]
    },{
      foreignKeyName: "fk_invoices_client_member"
      columns: ["workspace_id","client_id"]
isOneToOne: false
      referencedRelation: "workspace_members"
      referencedColumns: ["workspace_id","user_id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "body": string,"case_id": string | null,"client_id": string,"created_at": string,"deleted_at": string | null,"edited_at": string | null,"id": string,"is_active": boolean,"read_at": string | null,"sender_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"case_id"?: string | null,"client_id": string,"created_at"?: string,"deleted_at"?: string | null,"edited_at"?: string | null,"id"?: string,"is_active"?: boolean,"read_at"?: string | null,"sender_id": string,"workspace_id": string
                  }
                  Update: {
                    "body"?: string,"case_id"?: string | null,"client_id"?: string,"created_at"?: string,"deleted_at"?: string | null,"edited_at"?: string | null,"id"?: string,"is_active"?: boolean,"read_at"?: string | null,"sender_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_messages_case"
      columns: ["workspace_id","case_id"]
isOneToOne: false
      referencedRelation: "cases"
      referencedColumns: ["workspace_id","id"]
    },{
      foreignKeyName: "fk_messages_client_member"
      columns: ["workspace_id","client_id"]
isOneToOne: false
      referencedRelation: "workspace_members"
      referencedColumns: ["workspace_id","user_id"]
    },{
      foreignKeyName: "fk_messages_sender_member"
      columns: ["workspace_id","sender_id"]
isOneToOne: false
      referencedRelation: "workspace_members"
      referencedColumns: ["workspace_id","user_id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "address": string | null,"avatar_color_index": number,"certificate_date": string | null,"certificate_issued_by": string | null,"certificate_number": string | null,"created_at": string,"deleted_at": string | null,"email": string,"full_name": string,"id": string,"is_active": boolean,"is_super_admin": boolean,"phone": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"avatar_color_index"?: number,"certificate_date"?: string | null,"certificate_issued_by"?: string | null,"certificate_number"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"email": string,"full_name": string,"id": string,"is_active"?: boolean,"is_super_admin"?: boolean,"phone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"avatar_color_index"?: number,"certificate_date"?: string | null,"certificate_issued_by"?: string | null,"certificate_number"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"email"?: string,"full_name"?: string,"id"?: string,"is_active"?: boolean,"is_super_admin"?: boolean,"phone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"proposals": {
                  Row: {
                    "case_id": string | null,"client_id": string,"created_at": string,"deleted_at": string | null,"id": string,"is_active": boolean,"items": NonNullable<Json>,"status": Database["public"]['Enums']["proposal_status"],"terms": string | null,"title": string,"total_amount": number,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "case_id"?: string | null,"client_id": string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"is_active"?: boolean,"items"?: NonNullable<Json>,"status"?: Database["public"]['Enums']["proposal_status"],"terms"?: string | null,"title": string,"total_amount": number,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "case_id"?: string | null,"client_id"?: string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"is_active"?: boolean,"items"?: NonNullable<Json>,"status"?: Database["public"]['Enums']["proposal_status"],"terms"?: string | null,"title"?: string,"total_amount"?: number,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_proposals_case"
      columns: ["workspace_id","case_id"]
isOneToOne: false
      referencedRelation: "cases"
      referencedColumns: ["workspace_id","id"]
    },{
      foreignKeyName: "fk_proposals_client_member"
      columns: ["workspace_id","client_id"]
isOneToOne: false
      referencedRelation: "workspace_members"
      referencedColumns: ["workspace_id","user_id"]
    }
                  ]
                },"services_catalog": {
                  Row: {
                    "category": string,"created_at": string,"deleted_at": string | null,"description": string,"id": string,"is_active": boolean,"price": number,"price_note": string | null,"sort_order": number,"subcategory": string | null,"title": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"created_at"?: string,"deleted_at"?: string | null,"description"?: string,"id"?: string,"is_active"?: boolean,"price": number,"price_note"?: string | null,"sort_order"?: number,"subcategory"?: string | null,"title": string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"deleted_at"?: string | null,"description"?: string,"id"?: string,"is_active"?: boolean,"price"?: number,"price_note"?: string | null,"sort_order"?: number,"subcategory"?: string | null,"title"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "services_catalog_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"tasks": {
                  Row: {
                    "case_id": string | null,"client_id": string,"created_at": string,"deleted_at": string | null,"description": string | null,"due_date": string | null,"id": string,"is_active": boolean,"priority": Database["public"]['Enums']["task_priority"],"proposed_by_client": boolean,"reminder_sent": boolean,"status": Database["public"]['Enums']["task_status"],"title": string,"updated_at": string,"visibility": Database["public"]['Enums']["task_visibility"],"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "case_id"?: string | null,"client_id": string,"created_at"?: string,"deleted_at"?: string | null,"description"?: string | null,"due_date"?: string | null,"id"?: string,"is_active"?: boolean,"priority"?: Database["public"]['Enums']["task_priority"],"proposed_by_client"?: boolean,"reminder_sent"?: boolean,"status"?: Database["public"]['Enums']["task_status"],"title": string,"updated_at"?: string,"visibility"?: Database["public"]['Enums']["task_visibility"],"workspace_id": string
                  }
                  Update: {
                    "case_id"?: string | null,"client_id"?: string,"created_at"?: string,"deleted_at"?: string | null,"description"?: string | null,"due_date"?: string | null,"id"?: string,"is_active"?: boolean,"priority"?: Database["public"]['Enums']["task_priority"],"proposed_by_client"?: boolean,"reminder_sent"?: boolean,"status"?: Database["public"]['Enums']["task_status"],"title"?: string,"updated_at"?: string,"visibility"?: Database["public"]['Enums']["task_visibility"],"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_tasks_case"
      columns: ["workspace_id","case_id"]
isOneToOne: false
      referencedRelation: "cases"
      referencedColumns: ["workspace_id","id"]
    },{
      foreignKeyName: "fk_tasks_client_member"
      columns: ["workspace_id","client_id"]
isOneToOne: false
      referencedRelation: "workspace_members"
      referencedColumns: ["workspace_id","user_id"]
    }
                  ]
                },"timeline_events": {
                  Row: {
                    "case_id": string | null,"client_id": string | null,"created_at": string,"description": string | null,"entity_id": string | null,"event_type": Database["public"]['Enums']["timeline_event_type"],"id": string,"lawyer_only": boolean,"title": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "case_id"?: string | null,"client_id"?: string | null,"created_at"?: string,"description"?: string | null,"entity_id"?: string | null,"event_type": Database["public"]['Enums']["timeline_event_type"],"id"?: string,"lawyer_only"?: boolean,"title": string,"workspace_id": string
                  }
                  Update: {
                    "case_id"?: string | null,"client_id"?: string | null,"created_at"?: string,"description"?: string | null,"entity_id"?: string | null,"event_type"?: Database["public"]['Enums']["timeline_event_type"],"id"?: string,"lawyer_only"?: boolean,"title"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_timeline_case"
      columns: ["workspace_id","case_id"]
isOneToOne: false
      referencedRelation: "cases"
      referencedColumns: ["workspace_id","id"]
    },{
      foreignKeyName: "timeline_events_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "timeline_events_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspace_invites": {
                  Row: {
                    "accepted_at": string | null,"accepted_by": string | null,"client_email": string,"client_name": string,"client_phone": string | null,"created_at": string,"expires_at": string,"id": string,"invite_code": string,"invited_by": string,"status": Database["public"]['Enums']["invite_status"],"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"client_email": string,"client_name": string,"client_phone"?: string | null,"created_at"?: string,"expires_at"?: string,"id"?: string,"invite_code": string,"invited_by": string,"status"?: Database["public"]['Enums']["invite_status"],"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"client_email"?: string,"client_name"?: string,"client_phone"?: string | null,"created_at"?: string,"expires_at"?: string,"id"?: string,"invite_code"?: string,"invited_by"?: string,"status"?: Database["public"]['Enums']["invite_status"],"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_workspace_invites_inviter"
      columns: ["workspace_id","invited_by"]
isOneToOne: false
      referencedRelation: "workspace_members"
      referencedColumns: ["workspace_id","user_id"]
    },{
      foreignKeyName: "workspace_invites_accepted_by_fkey"
      columns: ["accepted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workspace_invites_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workspace_invites_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspace_members": {
                  Row: {
                    "deleted_at": string | null,"id": string,"invited_by": string | null,"is_active": boolean,"joined_at": string,"role": Database["public"]['Enums']["workspace_role"],"updated_at": string,"user_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "deleted_at"?: string | null,"id"?: string,"invited_by"?: string | null,"is_active"?: boolean,"joined_at"?: string,"role": Database["public"]['Enums']["workspace_role"],"updated_at"?: string,"user_id": string,"workspace_id": string
                  }
                  Update: {
                    "deleted_at"?: string | null,"id"?: string,"invited_by"?: string | null,"is_active"?: boolean,"joined_at"?: string,"role"?: Database["public"]['Enums']["workspace_role"],"updated_at"?: string,"user_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workspace_members_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workspace_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workspace_members_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspace_bank_templates": {
                  Row: {
                    "bank_name": string | null,"created_at": string,"deleted_at": string | null,"edrpou": string | null,"iban": string,"id": string,"is_active": boolean,"is_default": boolean,"name": string,"payment_link": string | null,"payment_purpose": string | null,"recipient": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bank_name"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"edrpou"?: string | null,"iban": string,"id"?: string,"is_active"?: boolean,"is_default"?: boolean,"name": string,"payment_link"?: string | null,"payment_purpose"?: string | null,"recipient"?: string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "bank_name"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"edrpou"?: string | null,"iban"?: string,"id"?: string,"is_active"?: boolean,"is_default"?: boolean,"name"?: string,"payment_link"?: string | null,"payment_purpose"?: string | null,"recipient"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workspace_bank_templates_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspaces": {
                  Row: {
                    "contact_phone": string | null,"created_at": string,"created_by": string | null,"default_iban": string | null,"id": string,"is_active": boolean,"owner_id": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contact_phone"?: string | null,"created_at"?: string,"created_by"?: string | null,"default_iban"?: string | null,"id"?: string,"is_active"?: boolean,"owner_id": string,"title"?: string,"updated_at"?: string
                  }
                  Update: {
                    "contact_phone"?: string | null,"created_at"?: string,"created_by"?: string | null,"default_iban"?: string | null,"id"?: string,"is_active"?: boolean,"owner_id"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workspaces_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workspaces_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "can_view_profile":
{ Args: { "p_target_user_id": string }; Returns: boolean
                           },
"is_client_case_owner":
{ Args: { "p_case_id": string,"p_workspace_id": string }; Returns: boolean
                           },
"is_super_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_workspace_client":
{ Args: { "p_workspace_id": string }; Returns: boolean
                           },
"is_workspace_lawyer":
{ Args: { "p_workspace_id": string }; Returns: boolean
                           },
"is_workspace_member":
{ Args: { "p_workspace_id": string }; Returns: boolean
                           },
"edit_message":
{ Args: { "p_body": string,"p_message_id": string }; Returns: string
                           },
"mark_dialog_read":
{ Args: { "p_client_id": string,"p_workspace_id": string }; Returns: number
                           },
"respond_to_proposal":
{ Args: { "p_decision": Database["public"]['Enums']["proposal_status"],"p_proposal_id": string }; Returns: {
              "case_id": string | null,
"client_id": string,
"created_at": string,
"deleted_at": string | null,
"id": string,
"is_active": boolean,
"items": NonNullable<Json>,
"status": Database["public"]['Enums']["proposal_status"],
"terms": string | null,
"title": string,
"total_amount": number,
"updated_at": string,
"workspace_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "proposals"
        isOneToOne: true
        isSetofReturn: false
      } }
          }
          Enums: {
            "case_status": "open"|"closed","case_type": "civil"|"commercial"|"criminal"|"administrative","hearing_format": "in_person"|"video_conference","hearing_status": "scheduled"|"completed"|"postponed"|"cancelled","invite_status": "pending"|"accepted"|"approved"|"revoked"|"expired","invoice_status": "draft"|"issued"|"paid"|"partially_paid"|"overdue"|"cancelled","proposal_status": "draft"|"sent"|"accepted"|"declined","service_category": "litigation"|"consultations"|"documents"|"investigative","task_priority": "low"|"normal"|"high","task_status": "draft"|"pending_approval"|"todo"|"in_progress"|"done"|"rejected","task_visibility": "internal"|"client","timeline_event_type": "case"|"hearing"|"invoice"|"task"|"note"|"message"|"system","workspace_role": "lawyer"|"client"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "case_status": ["open", "closed"],"case_type": ["civil", "commercial", "criminal", "administrative"],"hearing_format": ["in_person", "video_conference"],"hearing_status": ["scheduled", "completed", "postponed", "cancelled"],"invite_status": ["pending", "accepted", "approved", "revoked", "expired"],"invoice_status": ["draft", "issued", "paid", "partially_paid", "overdue", "cancelled"],"proposal_status": ["draft", "sent", "accepted", "declined"],"service_category": ["litigation", "consultations", "documents", "investigative"],"task_priority": ["low", "normal", "high"],"task_status": ["draft", "pending_approval", "todo", "in_progress", "done", "rejected"],"task_visibility": ["internal", "client"],"timeline_event_type": ["case", "hearing", "invoice", "task", "note", "message", "system"],"workspace_role": ["lawyer", "client"]
          }
        }
} as const
