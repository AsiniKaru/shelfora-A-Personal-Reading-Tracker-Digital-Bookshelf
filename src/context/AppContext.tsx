// Combines the auth, books, reading and shelf providers into one app provider
// and exposes useApp() for screens that need more than one of them.

import React, { useMemo } from "react";
import { AuthProvider } from "./AuthContext";
import { BooksProvider } from "./BooksContext";
import { ReadingProvider, useReading } from "./ReadingContext";
import { ShelfProvider, useShelf } from "./ShelfContext";
import { useAuth } from "../hooks/useAuth";
import { useBooks } from "../hooks/useBooks";

export function AppProvider({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <BooksProvider>
        <ShelfProvider>
          <ReadingProvider>{children}</ReadingProvider>
        </ShelfProvider>
      </BooksProvider>
    </AuthProvider>
  );
}

export function useApp() {
  const auth = useAuth();
  const books = useBooks();
  const reading = useReading();
  const shelf = useShelf();

  return useMemo(
    () => ({ ...auth, ...books, ...reading, ...shelf }),
    [auth, books, reading, shelf]
  );
}

export type { BookItem } from "../services/firebase/bookService";
export type { ReadingSessionItem } from "../services/firebase/readingService";
export type { ShelfSettings } from "../services/firebase/shelfService";
export type { UserProfileData } from "../services/firebase/authService";
