// Display modes and decorations available on the virtual bookshelf.

export type ShelfModeKey = "spine" | "cover";

export const SHELF_MODES: { key: ShelfModeKey; label: string }[] = [
  { key: "spine", label: "Spine" },
  { key: "cover", label: "Cover" },
];

export interface ShelfPlantDecor {
  key: string;
  potColor: string;
  flowerColor: string;
  type: "flowers" | "succulent" | "fern";
}

export const SHELF_PLANTS: ShelfPlantDecor[] = [
  { key: "pink_tulips", potColor: "#9A7B3E", flowerColor: "#F472B6", type: "flowers" },
  { key: "blue_bells", potColor: "#9A7B3E", flowerColor: "#60A5FA", type: "flowers" },
  { key: "lavender_pot", potColor: "#9A7B3E", flowerColor: "#C084FC", type: "flowers" },
  { key: "aloe_plant", potColor: "#A47551", flowerColor: "#7FA06B", type: "succulent" },
  { key: "terracotta_fern", potColor: "#C86D51", flowerColor: "#5E8B5A", type: "fern" },
];
