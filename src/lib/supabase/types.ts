export interface Plot {
  id: string;
  x_coord: number;
  y_coord: number;
  owner_id: string;
  color: string | null;
  growth_level: number;
  plant_type: string | null;
  last_watered: string | null;
  created_at: string;
}

export interface Watering {
  id: string;
  plot_id: string;
  waterer_id: string;
  created_at: string;
}

export interface Profile {
  id: string;
  username: string | null;
  color_theme: string;
  created_at: string;
}

export interface Database {
  public: {
    Tables: {
      plots: {
        Row: Plot;
        Insert: {
          id?: string;
          x_coord: number;
          y_coord: number;
          owner_id: string;
          color?: string | null;
          growth_level?: number;
          plant_type?: string | null;
          last_watered?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          x_coord?: number;
          y_coord?: number;
          owner_id?: string;
          color?: string | null;
          growth_level?: number;
          plant_type?: string | null;
          last_watered?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      waterings: {
        Row: Watering;
        Insert: {
          id?: string;
          plot_id: string;
          waterer_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          plot_id?: string;
          waterer_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: Profile;
        Insert: {
          id: string;
          username?: string | null;
          color_theme?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          username?: string | null;
          color_theme?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
