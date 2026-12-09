export type ReadingStatusKey =
  | "want_to_read"
  | "currently_reading"
  | "finished"
  | "abandoned"
  | "on_hold";

export type ShelfModeKey = "spine" | "cover" | "flat";

export type ShelfThemeKey =
  | "minimalist"
  | "soft_pastel"
  | "dark_academia"
  | "cottagecore";

export const READING_STATUSES: { key: ReadingStatusKey; label: string }[] = [
  { key: "want_to_read", label: "Want to Read" },
  { key: "currently_reading", label: "Currently Reading" },
  { key: "finished", label: "Finished" },
  { key: "abandoned", label: "Abandoned" },
  { key: "on_hold", label: "On Hold" },
];

export const SHELF_MODES: { key: ShelfModeKey; label: string }[] = [
  { key: "spine", label: "Spine View" },
  { key: "cover", label: "Cover View" },
  { key: "flat", label: "Flat View" },
];

export const SHELF_THEMES: Record<
  ShelfThemeKey,
  {
    key: ShelfThemeKey;
    label: string;
    bg: string;
    shelf: string;
    accent: string;
    text: string;
  }
> = {
  minimalist: {
    key: "minimalist",
    label: "Minimalist",
    bg: "#F8FAFC",
    shelf: "#CBD5E1",
    accent: "#0F172A",
    text: "#0F172A",
  },
  soft_pastel: {
    key: "soft_pastel",
    label: "Soft Pastel",
    bg: "#FDF2F8",
    shelf: "#FBCFE8",
    accent: "#9D174D",
    text: "#4A044E",
  },
  dark_academia: {
    key: "dark_academia",
    label: "Dark Academia",
    bg: "#1C1917",
    shelf: "#44403C",
    accent: "#D97706",
    text: "#F5F5F4",
  },
  cottagecore: {
    key: "cottagecore",
    label: "Cottagecore",
    bg: "#F3F6EE",
    shelf: "#A3B18A",
    accent: "#3A5A40",
    text: "#283618",
  },
};

export const SHELF_DECORATIONS = [
  { key: "plant", label: "Small Plant", icon: "leaf" },
  { key: "flowers", label: "Flowers", icon: "flower" },
  { key: "candle", label: "Candle", icon: "flame" },
  { key: "decor", label: "Decor Object", icon: "sparkles" },
  { key: "illustration", label: "Cute Illustration", icon: "star" },
] as const;