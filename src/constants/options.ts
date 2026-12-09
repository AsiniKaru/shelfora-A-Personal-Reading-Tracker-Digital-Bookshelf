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

export type ShelfModeKey = "cover" | "spine";

export const SHELF_MODES: { key: ShelfModeKey; label: string }[] = [
  { key: "cover", label: "Cover" },
  { key: "spine", label: "Spine" },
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
  spineColors: string[];
}

export const SHELF_THEMES: Record<ShelfThemeKey, ShelfThemeConfig> = {
  minimalist: {
    key: "minimalist",
    label: "Minimalist",
    bg: "#F8FAFC",
    shelf: "#CBD5E1",
    text: "#0F172A",
    accent: "#2563EB",
    spineColors: ["#94A3B8", "#64748B", "#475569", "#3B82F6"],
  },
  soft_pastel: {
    key: "soft_pastel",
    label: "Soft Pastel",
    bg: "#FDF2F8",
    shelf: "#FBCFE8",
    text: "#3B0764",
    accent: "#DB2777",
    spineColors: ["#F472B6", "#C084FC", "#FBBF24", "#60A5FA"],
  },
  dark_academia: {
    key: "dark_academia",
    label: "Dark Academia",
    bg: "#1C1917",
    shelf: "#57412F",
    text: "#F5F5F4",
    accent: "#D97706",
    spineColors: ["#7C2D12", "#3F2E21", "#5C4033", "#92400E"],
  },
  cottagecore: {
    key: "cottagecore",
    label: "Cottagecore",
    bg: "#F4F7F0",
    shelf: "#A3B18A",
    text: "#283618",
    accent: "#588157",
    spineColors: ["#6B9080", "#A4C3B2", "#DDA15E", "#588157"],
  },
};