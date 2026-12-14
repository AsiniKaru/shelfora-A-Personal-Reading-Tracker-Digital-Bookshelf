// Virtual bookshelf preferences (layout, theme, decorations, order).

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AuthContext } from "./AuthContext";
import {
  DEFAULT_SHELF_SETTINGS,
  listenToShelfSettings,
  saveShelfSettings,
  type ShelfSettings,
} from "../services/firebase/shelfService";

interface ShelfContextValue {
  shelfSettings: ShelfSettings;
  updateShelfSettings: (updates: Partial<ShelfSettings>) => Promise<void>;
  updateShelfOrder: (orderedIds: string[]) => Promise<void>;
}

export const ShelfContext = createContext<ShelfContextValue | undefined>(
  undefined
);

export function ShelfProvider({ children }: { children: React.ReactNode }) {
  const auth = useContext(AuthContext);
  const user = auth?.user ?? null;
  const [shelfSettings, setShelfSettings] = useState<ShelfSettings>(
    DEFAULT_SHELF_SETTINGS
  );
  const latestSettings = useRef(shelfSettings);

  useEffect(() => {
    latestSettings.current = shelfSettings;
  }, [shelfSettings]);

  useEffect(() => {
    if (!user?.uid) return;

    const unsubShelf = listenToShelfSettings(user.uid, setShelfSettings);
    return () => {
      unsubShelf();
      // Drop the data when the subscription ends (logout or user change).
      setShelfSettings(DEFAULT_SHELF_SETTINGS);
    };
  }, [user?.uid]);

  const updateShelfSettings = async (updates: Partial<ShelfSettings>) => {
    if (!user?.uid) return;
    // Read the latest value so two quick updates don't overwrite each other.
    const nextSettings: ShelfSettings = {
      ...latestSettings.current,
      ...updates,
    };
    latestSettings.current = nextSettings;
    setShelfSettings(nextSettings);
    await saveShelfSettings(user.uid, nextSettings);
  };

  const updateShelfOrder = async (orderedIds: string[]) => {
    await updateShelfSettings({ shelfOrder: orderedIds });
  };

  const value = useMemo(
    () => ({ shelfSettings, updateShelfSettings, updateShelfOrder }),
    [shelfSettings, user]
  );

  return (
    <ShelfContext.Provider value={value}>{children}</ShelfContext.Provider>
  );
}

export function useShelf() {
  const ctx = useContext(ShelfContext);
  if (!ctx) {
    throw new Error("useShelf must be used inside ShelfProvider");
  }
  return ctx;
}
