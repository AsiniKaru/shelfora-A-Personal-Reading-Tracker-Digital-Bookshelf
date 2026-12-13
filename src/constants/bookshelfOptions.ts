// Display modes and decorations available on the virtual bookshelf.

export type ShelfModeKey = "spine" | "cover";

export const SHELF_MODES: { key: ShelfModeKey; label: string }[] = [
  { key: "spine", label: "Spine" },
  { key: "cover", label: "Cover" },
];

export interface ShelfPlantDecor {
  key: string;
}

export const SHELF_PLANTS: ShelfPlantDecor[] = [
  { key: "pink_tulips" },
  { key: "blue_bells" },
  { key: "lavender_pot" },
  { key: "aloe_plant" },
  { key: "terracotta_fern" },
];
