// Visual themes available for the virtual bookshelf.

export type ShelfThemeKey =
  | "warm_parchment"
  | "dark_academia"
  | "cottagecore"
  | "soft_pastel";

export interface ShelfThemeConfig {
  key: ShelfThemeKey;
  label: string;
  bg: string;
  cardBg: string;
  shelf: string;
  shelfEdge: string;
  text: string;
  subText: string;
  accent: string;
  spineColors: string[];
}

export const SHELF_THEMES: Record<ShelfThemeKey, ShelfThemeConfig> = {
  warm_parchment: {
    key: "warm_parchment",
    label: "Warm Natural",
    bg: "#FAF5EE",
    cardBg: "#FFFFFF",
    shelf: "#8D6346",
    shelfEdge: "#6B4830",
    text: "#2C221E",
    subText: "#7A6A60",
    accent: "#E07A3F",
    spineColors: [
      "#D98A6C",
      "#8FA382",
      "#E2B170",
      "#9B7E6B",
      "#C97A7E",
      "#7E9AA6",
      "#B589A6",
    ],
  },
  dark_academia: {
    key: "dark_academia",
    label: "Dark Academia",
    bg: "#262322",
    cardBg: "#332E2C",
    shelf: "#6E4E37",
    shelfEdge: "#4E3524",
    text: "#F5EFE6",
    subText: "#B8ADA3",
    accent: "#E07A3F",
    spineColors: [
      "#3E2F28",
      "#C9A7EB",
      "#F29CB7",
      "#969AE8",
      "#B6C3F2",
      "#7F7C5A",
      "#A7E3D0",
    ],
  },
  cottagecore: {
    key: "cottagecore",
    label: "Cottagecore",
    bg: "#F3F5EC",
    cardBg: "#FFFFFF",
    shelf: "#9A7B56",
    shelfEdge: "#755B3D",
    text: "#2D3A24",
    subText: "#68755E",
    accent: "#6B8E55",
    spineColors: [
      "#7FA06B",
      "#D9A86C",
      "#A7BE96",
      "#C88A7B",
      "#8EB1A3",
      "#DFC38C",
    ],
  },
  soft_pastel: {
    key: "soft_pastel",
    label: "Soft Pastel",
    bg: "#FDF7F4",
    cardBg: "#FFFFFF",
    shelf: "#C7A793",
    shelfEdge: "#A1816D",
    text: "#3A2C35",
    subText: "#7D6B76",
    accent: "#E07A3F",
    spineColors: [
      "#F2A6B8",
      "#B8B5E8",
      "#F6C88F",
      "#9AD2CB",
      "#D7A9E3",
      "#A6C8EB",
    ],
  },
};
