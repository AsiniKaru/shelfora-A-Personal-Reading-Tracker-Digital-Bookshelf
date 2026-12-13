// Bookshelf preferences saved on the user document.

import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../../config/firebase";
import type { ShelfModeKey } from "../../constants/bookshelfOptions";
import type { ShelfThemeKey } from "../../theme/themes";

export interface ShelfSettings {
  layout: ShelfModeKey;
  theme: ShelfThemeKey;
  selectedDecorations: string[];
  shelfOrder: string[];
  customShelves: { id: string; name: string }[];
}

export const DEFAULT_SHELF_SETTINGS: ShelfSettings = {
  layout: "cover",
  theme: "warm_parchment",
  selectedDecorations: ["pink_tulips"],
  shelfOrder: [],
  customShelves: [{ id: "main", name: "Main Shelf" }],
};

export function listenToShelfSettings(
  uid: string,
  callback: (settings: ShelfSettings) => void
) {
  return onSnapshot(doc(db, "users", uid), (snap) => {
    if (!snap.exists()) return;
    const incomingShelf = snap.data().shelfSettings || {};
    callback({
      layout: incomingShelf.layout || "cover",
      theme: incomingShelf.theme || "warm_parchment",
      selectedDecorations: Array.isArray(incomingShelf.selectedDecorations)
        ? incomingShelf.selectedDecorations
        : ["pink_tulips"],
      shelfOrder: Array.isArray(incomingShelf.shelfOrder)
        ? incomingShelf.shelfOrder
        : [],
      customShelves: Array.isArray(incomingShelf.customShelves)
        ? incomingShelf.customShelves
        : [{ id: "main", name: "Main Shelf" }],
    });
  });
}

export async function saveShelfSettings(
  uid: string,
  settings: ShelfSettings
) {
  await setDoc(
    doc(db, "users", uid),
    { shelfSettings: settings },
    { merge: true }
  );
}
