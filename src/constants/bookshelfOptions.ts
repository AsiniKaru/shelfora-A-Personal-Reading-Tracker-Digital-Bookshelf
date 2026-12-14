// Display modes available on the virtual bookshelf.

export type ShelfModeKey = "spine" | "cover";

export const SHELF_MODES: { key: ShelfModeKey; label: string }[] = [
  { key: "spine", label: "Spine" },
  { key: "cover", label: "Cover" },
];
