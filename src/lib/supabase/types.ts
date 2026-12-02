export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      team_splits: {
        Row: import("../team-splits").TeamSplit;
        Insert: import("../team-splits").TeamSplit;
        Update: Partial<import("../team-splits").TeamSplit>;
        Relationships: [];
      };
      team_tasks: {
        Row: {
          id: string;
          title: string;
          description: string;
          priority: string;
          points: number;
          due_at: string | null;
          assignee_member_id: string;
          assignee_name: string;
          assignee_domain: string;
          created_by_key: string;
          created_by_member_id: string | null;
          created_by_name: string;
          status: string;
          progress_percent: number;
          progress_note: string;
          proof_url: string | null;
          has_unverified_update: boolean;
          submitted_at: string | null;
          last_progress_at: string | null;
          review_note: string | null;
          verified_at: string | null;
          verified_by_key: string | null;
          verified_by_name: string | null;
          events: Json;
          version: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string;
          priority?: string;
          points: number;
          due_at?: string | null;
          assignee_member_id: string;
          assignee_name: string;
          assignee_domain: string;
          created_by_key: string;
          created_by_member_id?: string | null;
          created_by_name: string;
          status?: string;
          progress_percent?: number;
          progress_note?: string;
          proof_url?: string | null;
          has_unverified_update?: boolean;
          submitted_at?: string | null;
          last_progress_at?: string | null;
          review_note?: string | null;
          verified_at?: string | null;
          verified_by_key?: string | null;
          verified_by_name?: string | null;
          events?: Json;
          version?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["team_tasks"]["Insert"]>;
        Relationships: [];
      };
      members: {
        Row: {
          id: string;
          name: string;
          role: string;
          domain: string | null;
          year: string | null;
          photo_url: string | null;
          linkedin_url: string | null;
          instagram_url: string | null;
          facebook_url: string | null;
          portfolio_url: string | null;
          is_active: boolean;
          display_order: number;
          member_account_id: string | null;
          lead_username: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          role: string;
          domain?: string | null;
          year?: string | null;
          photo_url?: string | null;
          linkedin_url?: string | null;
          instagram_url?: string | null;
          facebook_url?: string | null;
          portfolio_url?: string | null;
          is_active?: boolean;
          display_order?: number;
          member_account_id?: string | null;
          lead_username?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["members"]["Insert"]>;
        Relationships: [];
      };
      member_accounts: {
        Row: {
          id: string;
          name: string;
          email: string;
          domain: string;
          reg_no: string;
          department: string;
          course: string;
          phone: string | null;
          password_hash: string;
          email_verified: boolean;
          verification_token: string | null;
          verification_expires: string | null;
          is_approved: boolean;
          approved_at: string | null;
          role: string;
          created_at: string;
          password_enc: string | null;
          reset_otp_hash: string | null;
          reset_otp_expires: string | null;
          reset_otp_attempts: number;
          google_uid: string | null;
          google_email: string | null;
          profile_photo_url: string | null;
          rfid_uid: string | null;
          date_of_birth: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          email: string;
          domain: string;
          reg_no: string;
          department: string;
          course: string;
          phone?: string | null;
          password_hash: string;
          email_verified?: boolean;
          verification_token?: string | null;
          verification_expires?: string | null;
          is_approved?: boolean;
          approved_at?: string | null;
          role?: string;
          created_at?: string;
          password_enc?: string | null;
          reset_otp_hash?: string | null;
          reset_otp_expires?: string | null;
          reset_otp_attempts?: number;
          google_uid?: string | null;
          google_email?: string | null;
          profile_photo_url?: string | null;
          rfid_uid?: string | null;
          date_of_birth?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["member_accounts"]["Insert"]>;
        Relationships: [];
      };
      content_edits: {
        Row: {
          id: string;
          resource: string;
          record_id: string | null;
          action: string;
          payload: Json;
          submitted_by: string;
          status: string;
          review_note: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          resource: string;
          record_id?: string | null;
          action: string;
          payload: Json;
          submitted_by: string;
          status?: string;
          review_note?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["content_edits"]["Insert"]>;
        Relationships: [];
      };
      projects: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          abstract: string | null;
          cover_image_url: string | null;
          cover_width: number | null;
          cover_height: number | null;
          gallery_urls: string[] | null;
          shortkey: string | null;
          tech_stack: string[] | null;
          year: string | null;
          competition: string | null;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          abstract?: string | null;
          cover_image_url?: string | null;
          cover_width?: number | null;
          cover_height?: number | null;
          gallery_urls?: string[] | null;
          shortkey?: string | null;
          tech_stack?: string[] | null;
          year?: string | null;
          competition?: string | null;
          display_order?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["projects"]["Insert"]>;
        Relationships: [];
      };
      achievements: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          abstract: string | null;
          cover_image_url: string | null;
          cover_width: number | null;
          cover_height: number | null;
          gallery_urls: string[] | null;
          achievement_date: string | null;
          competition: string | null;
          rank: string | null;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          abstract?: string | null;
          cover_image_url?: string | null;
          cover_width?: number | null;
          cover_height?: number | null;
          gallery_urls?: string[] | null;
          achievement_date?: string | null;
          competition?: string | null;
          rank?: string | null;
          display_order?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["achievements"]["Insert"]>;
        Relationships: [];
      };
      events: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          abstract: string | null;
          cover_image_url: string | null;
          cover_width: number | null;
          cover_height: number | null;
          gallery_urls: string[] | null;
          event_date: string | null;
          location: string | null;
          registration_link: string | null;
          is_upcoming: boolean;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          abstract?: string | null;
          cover_image_url?: string | null;
          cover_width?: number | null;
          cover_height?: number | null;
          gallery_urls?: string[] | null;
          event_date?: string | null;
          location?: string | null;
          registration_link?: string | null;
          is_upcoming?: boolean;
          display_order?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["events"]["Insert"]>;
        Relationships: [];
      };
      alumni: {
        Row: {
          id: string;
          name: string;
          domain: string | null;
          designation: string | null;
          about: string | null;
          description: string | null;
          profession: string | null;
          batch: string | null;
          photo_url: string | null;
          linkedin_url: string | null;
          instagram_url: string | null;
          facebook_url: string | null;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          domain?: string | null;
          designation?: string | null;
          about?: string | null;
          description?: string | null;
          profession?: string | null;
          batch?: string | null;
          photo_url?: string | null;
          linkedin_url?: string | null;
          instagram_url?: string | null;
          facebook_url?: string | null;
          display_order?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["alumni"]["Insert"]>;
        Relationships: [];
      };
      gallery: {
        Row: {
          id: string;
          album_id: string;
          image_url: string;
          title: string | null;
          content: string | null;
          display_order: number;
          uploaded_at: string;
        };
        Insert: {
          id?: string;
          album_id: string;
          image_url: string;
          title?: string | null;
          content?: string | null;
          display_order?: number;
          uploaded_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["gallery"]["Insert"]>;
        Relationships: [];
      };
      gallery_albums: {
        Row: {
          id: string;
          title: string;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          display_order?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["gallery_albums"]["Insert"]>;
        Relationships: [];
      };
      contact_submissions: {
        Row: {
          id: string;
          name: string;
          email: string;
          message: string;
          submitted_at: string;
          is_read: boolean;
        };
        Insert: {
          id?: string;
          name: string;
          email: string;
          message: string;
          submitted_at?: string;
          is_read?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["contact_submissions"]["Insert"]>;
        Relationships: [];
      };
      blogs: {
        Row: {
          id: string;
          title: string;
          slug: string;
          cover_image_url: string | null;
          content: Json;
          visibility: string;
          status: string;
          submitted_by: string | null;
          author_username: string;
          author_name: string;
          review_note: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          published_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          slug: string;
          cover_image_url?: string | null;
          content?: Json;
          visibility?: string;
          status?: string;
          submitted_by?: string | null;
          author_username: string;
          author_name: string;
          review_note?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          published_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["blogs"]["Insert"]>;
        Relationships: [];
      };
      timetables: {
        Row: {
          id: string;
          owner_username: string;
          owner_name: string;
          domain: string | null;
          schedule: Json;
          campus: string;
          updated_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          owner_username: string;
          owner_name: string;
          domain?: string | null;
          schedule?: Json;
          campus?: string;
          updated_at?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["timetables"]["Insert"]>;
        Relationships: [];
      };
      attendance_logs: {
        Row: {
          id: string;
          member_account_id: string;
          action: string;
          source: string;
          device_id: string | null;
          note: string | null;
          occurred_at: string;
          created_at: string;
          last_long_stay_reminder_at: string | null;
        };
        Insert: {
          id?: string;
          member_account_id: string;
          action: string;
          source?: string;
          device_id?: string | null;
          note?: string | null;
          occurred_at?: string;
          created_at?: string;
          last_long_stay_reminder_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["attendance_logs"]["Insert"]>;
        Relationships: [];
      };
      attendance_push_subscriptions: {
        Row: {
          member_account_id: string;
          endpoint: string;
          endpoint_hash: string;
          p256dh: string;
          auth: string;
          expiration_time: number | null;
          created_at: string;
        };
        Insert: {
          member_account_id: string;
          endpoint: string;
          endpoint_hash: string;
          p256dh: string;
          auth: string;
          expiration_time?: number | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["attendance_push_subscriptions"]["Insert"]>;
        Relationships: [];
      };
      rfid_pairing_requests: {
        Row: {
          id: string;
          member_account_id: string;
          status: string;
          expires_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          member_account_id: string;
          status?: string;
          expires_at: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["rfid_pairing_requests"]["Insert"]>;
        Relationships: [];
      };
      overnight_passes: {
        Row: {
          id: string;
          member_account_id: string;
          night_of: string;
          reason: string | null;
          status: string;
          expires_at: string;
          resolved_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          member_account_id: string;
          night_of: string;
          reason?: string | null;
          status?: string;
          expires_at: string;
          resolved_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["overnight_passes"]["Insert"]>;
        Relationships: [];
      };
      leave_requests: {
        Row: {
          id: string;
          member_account_id: string;
          owner_name: string;
          domain: string | null;
          start_date: string;
          end_date: string;
          start_time: string | null;
          end_time: string | null;
          reason: string;
          status: string;
          review_note: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          member_account_id: string;
          owner_name: string;
          domain?: string | null;
          start_date: string;
          end_date: string;
          start_time?: string | null;
          end_time?: string | null;
          reason: string;
          status?: string;
          review_note?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["leave_requests"]["Insert"]>;
        Relationships: [];
      };
      day_order_log: {
        Row: {
          date: string;
          day_order: string;
          source: string;
          synced_at: string | null;
        };
        Insert: {
          date: string;
          day_order: string;
          source?: string;
          synced_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["day_order_log"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      team_split_overview: { Args: { p_actor_key: string; p_member_id: string | null }; Returns: Json };
      record_queued_attendance_tap: {
        Args: { p_event_id: string; p_device_id: string; p_uid: string; p_scanned_at: string | null };
        Returns: Json;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
