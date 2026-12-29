// Mirrors supabase/001_tables.sql. Update both together.

export interface Database {
  public: {
    Tables: {
      partners: {
        Row: { user_id: string; display_name: string };
        Insert: { user_id: string; display_name: string };
        Update: { display_name?: string };
        Relationships: [];
      };
      photos: {
        Row: {
          id: string;
          storage_path: string;
          captured_at: string;
          location_label: string | null;
          uploaded_by: string;
          is_milestone: boolean;
          rotation: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          storage_path: string;
          captured_at: string;
          location_label?: string | null;
          uploaded_by: string;
          is_milestone?: boolean;
          rotation?: number;
          created_at?: string;
        };
        Update: {
          captured_at?: string;
          location_label?: string | null;
          is_milestone?: boolean;
          rotation?: number;
        };
        Relationships: [];
      };
      notes: {
        Row: {
          id: string;
          photo_id: string;
          author_id: string;
          content: string;
          created_at: string;
          updated_at: string | null;
          updated_by: string | null;
        };
        Insert: {
          id?: string;
          photo_id: string;
          author_id: string;
          content: string;
          created_at?: string;
        };
        Update: { content?: string };
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: {
      is_partner: { Args: Record<never, never>; Returns: boolean };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
}
