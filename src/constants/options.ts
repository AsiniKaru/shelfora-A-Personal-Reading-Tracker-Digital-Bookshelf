export type ReadingStatusKey =
  | "want_to_read"
  | "currently_reading"
  | "finished"
  | "abandoned"
  | "on_hold";

export const READING_STATUSES: { key: ReadingStatusKey; label: string }[] = [
  { key: "want_to_read", label: "Want to Read" },
  { key: "currently_reading", label: "Currently Reading" },
  { key: "finished", label: "Finished" },
  { key: "abandoned", label: "Abandoned" },
  { key: "on_hold", label: "On Hold" },
];

export type ShelfModeKey = "cover" | "spine" | "flat";

export const SHELF_MODES: { key: ShelfModeKey; label: string }[] = [
  { key: "cover", label: "Cover" },
  { key: "spine", label: "Spine" },
  { key: "flat", label: "Flat Stack" },
];

export type ShelfThemeKey =
  | "minimalist"
  | "soft_pastel"
  | "dark_academia"
  | "cottagecore";

export interface ShelfThemeConfig {
  key: ShelfThemeKey;
  label: string;
  bg: string;
  shelf: string;
  text: string;
  accent: string;
  stackColors: string[];
}

export const SHELF_THEMES: Record<ShelfThemeKey, ShelfThemeConfig> = {
  minimalist: {
    key: "minimalist",
    label: "Minimalist",
    bg: "#F8FAFC",
    shelf: "#CBD5E1",
    text: "#0F172A",
    accent: "#2563EB",
    stackColors: ["#E2E8F0", "#F1F5F9", "#CBD5E1", "#DBEAFE"],
  },
  soft_pastel: {
    key: "soft_pastel",
    label: "Soft Pastel",
    bg: "#FDF2F8",
    shelf: "#FBCFE8",
    text: "#3B0764",
    accent: "#DB2777",
    stackColors: ["#FCE7F3", "#EDE9FE", "#FEF3C7", "#E0F2FE"],
  },
  dark_academia: {
    key: "dark_academia",
    label: "Dark Academia",
    bg: "#1C1917",
    shelf: "#57412F",
    text: "#F5F5F4",
    accent: "#D97706",
    stackColors: ["#7C2D12", "#3F2E21", "#5C4033", "#292524"],
  },
  cottagecore: {
    key: "cottagecore",
    label: "Cottagecore",
    bg: "#F4F7F0",
    shelf: "#A3B18A",
    text: "#283618",
    accent: "#588157",
    stackColors: ["#E9EDC9", "#FAEDCD", "#CCD5AE", "#DDE5B6"],
  },
};

export interface ShelfDecorationOption {
  key: string;
  label: string;
  icon: string;
}

export const SHELF_DECORATIONS: ShelfDecorationOption[] = [
  { key: "plant", label: "Plant", icon: "leaf" },
  { key: "candle", label: "Candle", icon: "flame" },
  { key: "coffee", label: "Coffee", icon: "cafe" },
  { key: "star", label: "Starlight", icon: "sparkles" },
  { key: "bookmark_charm", label: "Charm", icon: "ribbon" },
  { key: "heart_accent", label: "Heart", icon: "heart" },
];