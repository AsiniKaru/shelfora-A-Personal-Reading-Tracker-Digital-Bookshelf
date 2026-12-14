// Bookshelf preferences saved on the user document.

import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../../config/firebase";
import type { ShelfModeKey } from "../../constants/bookshelfOptions";
import type { ShelfThemeKey } from "../../theme/themes";

export interface ShelfSettings {
  layout: ShelfModeKey;
  theme: ShelfThemeKey;
  shelfOrder: string[];
  customShelves: { id: string; name: string }[];
  shelfDecorations: Record<string, string[]>;
}

export const DEFAULT_SHELF_SETTINGS: ShelfSettings = {
  layout: "cover",
  theme: "warm_parchment",
  shelfOrder: [],
  customShelves: [{ id: "main", name: "Main Shelf" }],
  shelfDecorations: { main: ["pink_tulips"] },
};

export function listenToShelfSettings(
  uid: string,
  callback: (settings: ShelfSettings) => void
) {
  return onSnapshot(doc(db, "users", uid), (snap) => {
    if (!snap.exists()) return;
    const incomingShelf = snap.data().shelfSettings || {};
    const savedDecorations =
      incomingShelf.shelfDecorations &&
      typeof incomingShelf.shelfDecorations === "object"
        ? incomingShelf.shelfDecorations
        : {};
    callback({
      layout: incomingShelf.layout || "cover",
      theme: incomingShelf.theme || "warm_parchment",
      shelfOrder: Array.isArray(incomingShelf.shelfOrder)
        ? incomingShelf.shelfOrder
        : [],
      customShelves: Array.isArray(incomingShelf.customShelves)
        ? incomingShelf.customShelves
        : [{ id: "main", name: "Main Shelf" }],
      // Older accounts stored one decoration list for every shelf.
      shelfDecorations: {
        main: Array.isArray(incomingShelf.selectedDecorations)
          ? incomingShelf.selectedDecorations
          : ["pink_tulips"],
        ...savedDecorations,
      },
    });
  }, (error) => console.error("Could not load shelf settings:", error));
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
