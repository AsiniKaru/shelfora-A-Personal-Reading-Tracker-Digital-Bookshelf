// The signed-in user's book library.

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AuthContext } from "./AuthContext";
import {
  createBook,
  deleteBookDoc,
  listenToBooks,
  updateBookDoc,
  type BookItem,
} from "../services/firebase/bookService";

interface BooksContextValue {
  books: BookItem[];
  addBook: (
    book: Omit<BookItem, "id" | "createdAt">
  ) => Promise<string | undefined>;
  updateBook: (bookId: string, updates: Partial<BookItem>) => Promise<void>;
  deleteBook: (bookId: string) => Promise<void>;
}

export const BooksContext = createContext<BooksContextValue | undefined>(
  undefined
);

export function BooksProvider({ children }: { children: React.ReactNode }) {
  const auth = useContext(AuthContext);
  const user = auth?.user ?? null;
  const [books, setBooks] = useState<BookItem[]>([]);

  useEffect(() => {
    if (!user?.uid) return;

    const unsubBooks = listenToBooks(user.uid, setBooks);
    return () => {
      unsubBooks();
      // Drop the data when the subscription ends (logout or user change).
      setBooks([]);
    };
  }, [user?.uid]);

  const addBook = async (book: Omit<BookItem, "id" | "createdAt">) => {
    if (!user?.uid) return undefined;
    return await createBook(user.uid, book);
  };

  const updateBook = async (bookId: string, patch: Partial<BookItem>) => {
    if (!user) return;

    const previousBooks = books;

    // Update local state immediately so UI reflects changes right away
    setBooks((prev) =>
      prev.map((item) => (item.id === bookId ? { ...item, ...patch } : item))
    );

    try {
      await updateBookDoc(user.uid, bookId, patch);
    } catch (error) {
      // Put the old list back if the write failed.
      setBooks(previousBooks);
      throw error;
    }
  };

  const deleteBook = async (bookId: string) => {
    if (!user?.uid) return;
    await deleteBookDoc(user.uid, bookId);
  };

  const value = useMemo(
    () => ({ books, addBook, updateBook, deleteBook }),
    [books, user]
  );

  return (
    <BooksContext.Provider value={value}>{children}</BooksContext.Provider>
  );
}
