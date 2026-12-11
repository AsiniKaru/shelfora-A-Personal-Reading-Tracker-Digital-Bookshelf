import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  setDoc,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "../config/firebase";
import type {
  ReadingStatusKey,
  ShelfModeKey,
  ShelfThemeKey,
} from "../constants/options";

// Inside BookItem interface:
export interface BookItem {
  id: string;
  title: string;
  author: string;
  coverImage?: string;
  description?: string;
  genre?: string;
  isbn?: string;
  publicationYear?: string;
  totalPages: number;
  currentPage: number;
  status: ReadingStatusKey;
  rating: number;
  notes?: string;
  isFavourite: boolean;
  onShelf?: boolean;
  shelfId?: string;
  startDate?: string | null;
  finishDate?: string | null;
}

export interface ReadingSessionItem {
  id: string;
  bookId: string;
  bookTitle: string;
  date: string; // YYYY-MM-DD
  duration: number; // minutes
  pagesRead: number;
  notes: string;
  createdAt?: any;
}

export interface ShelfSettings {
  layout: ShelfModeKey;
  theme: ShelfThemeKey;
  selectedDecorations: string[];
  shelfOrder: string[];
}

export interface UserProfileData {
  name: string;
  email: string;
  yearlyGoal: number;
}

interface AppContextValue {
  user: User | null;
  authLoading: boolean;
  profile: UserProfileData | null;
  books: BookItem[];
  readingSessions: ReadingSessionItem[];
  shelfSettings: ShelfSettings;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfile: (data: Partial<UserProfileData>) => Promise<void>;
  addBook: (
    book: Omit<BookItem, "id" | "createdAt">
  ) => Promise<string | undefined>;
  updateBook: (bookId: string, updates: Partial<BookItem>) => Promise<void>;
  deleteBook: (bookId: string) => Promise<void>;
  addReadingSession: (
    session: Omit<ReadingSessionItem, "id" | "createdAt">
  ) => Promise<void>;
  deleteReadingSession: (sessionId: string) => Promise<void>;
  updateShelfSettings: (updates: Partial<ShelfSettings>) => Promise<void>;
  updateShelfOrder: (orderedIds: string[]) => Promise<void>;
}

const DEFAULT_SHELF_SETTINGS: ShelfSettings = {
  layout: "cover",
  theme: "warm_parchment",
  selectedDecorations: ["pink_tulips"],
  shelfOrder: [],
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [books, setBooks] = useState<BookItem[]>([]);
  const [readingSessions, setReadingSessions] = useState<ReadingSessionItem[]>(
    []
  );
  const [shelfSettings, setShelfSettings] = useState<ShelfSettings>(
    DEFAULT_SHELF_SETTINGS
  );

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);

      if (!currentUser) {
        setProfile(null);
        setBooks([]);
        setReadingSessions([]);
        setShelfSettings(DEFAULT_SHELF_SETTINGS);
      }
    });
    return unsubAuth;
  }, []);

  useEffect(() => {
    if (!user?.uid) return;

    const userDocRef = doc(db, "users", user.uid);
    const unsubUser = onSnapshot(userDocRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setProfile({
          name: data.name || user.displayName || "Reader",
          email: data.email || user.email || "",
          yearlyGoal: Number(data.yearlyGoal) || 20,
        });
        const incomingShelf = data.shelfSettings || {};
        setShelfSettings({
          layout: incomingShelf.layout || "cover",
          theme: incomingShelf.theme || "minimalist",
          selectedDecorations: Array.isArray(incomingShelf.selectedDecorations)
            ? incomingShelf.selectedDecorations
            : ["plant"],
          shelfOrder: Array.isArray(incomingShelf.shelfOrder)
            ? incomingShelf.shelfOrder
            : [],
        });
      } else {
        setProfile({
          name: user.displayName || "Reader",
          email: user.email || "",
          yearlyGoal: 20,
        });
      }
    });

    const booksColRef = collection(db, "users", user.uid, "books");
    const unsubBooks = onSnapshot(booksColRef, (snap) => {
      const list: BookItem[] = snap.docs.map((d) => {
        const raw = d.data();
        return {
          id: d.id,
          title: raw.title || "Untitled",
          author: raw.author || "Unknown Author",
          coverImage: raw.coverImage || "",
          description: raw.description || "",
          genre: raw.genre || "General",
          isbn: raw.isbn || "",
          publicationYear: raw.publicationYear || "",
          totalPages: Number(raw.totalPages) || 0,
          currentPage: Number(raw.currentPage) || 0,
          status: raw.status || "want_to_read",
          rating: Number(raw.rating) || 0,
          notes: raw.notes || "",
          isFavourite: Boolean(raw.isFavourite),
          onShelf: raw.onShelf !== undefined ? Boolean(raw.onShelf) : true,
          startDate: raw.startDate || null,
          finishDate: raw.finishDate || null,
          createdAt: raw.createdAt || null,
        };
      });
      setBooks(list);
    });

    const sessionsColRef = collection(
      db,
      "users",
      user.uid,
      "readingSessions"
    );
    const unsubSessions = onSnapshot(sessionsColRef, (snap) => {
      const list: ReadingSessionItem[] = snap.docs.map((d) => {
        const raw = d.data();
        return {
          id: d.id,
          bookId: raw.bookId || "",
          bookTitle: raw.bookTitle || "Reading Session",
          date: raw.date || "",
          duration: Number(raw.duration) || 0,
          pagesRead: Number(raw.pagesRead) || 0,
          notes: raw.notes || "",
          createdAt: raw.createdAt || null,
        };
      });
      setReadingSessions(list);
    });

    return () => {
      unsubUser();
      unsubBooks();
      unsubSessions();
    };
  }, [user?.uid, user?.displayName, user?.email]);

  const login = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const register = async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(
      auth,
      email.trim(),
      password
    );
    await updateProfile(cred.user, { displayName: name.trim() });
    await setDoc(
      doc(db, "users", cred.user.uid),
      {
        name: name.trim(),
        email: email.trim(),
        yearlyGoal: 20,
        shelfSettings: DEFAULT_SHELF_SETTINGS,
        createdAt: serverTimestamp(),
      },
      { merge: true }
    );
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const logout = async () => {
    await signOut(auth);
  };

  const updateUserProfile = async (updates: Partial<UserProfileData>) => {
    if (!user?.uid) return;
    await setDoc(doc(db, "users", user.uid), updates, { merge: true });
  };

  const addBook = async (book: Omit<BookItem, "id" | "createdAt">) => {
    if (!user?.uid) return undefined;
    const docRef = await addDoc(collection(db, "users", user.uid, "books"), {
      ...book,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  };

  const updateBook = async (bookId: string, patch: Partial<BookItem>) => {
  if (!user) return;

  const cleanPatch: Record<string, any> = { ...patch };
  if (patch.shelfId !== undefined) {
    cleanPatch.shelfId = patch.shelfId;
  }
  if (patch.onShelf !== undefined) {
    cleanPatch.onShelf = patch.onShelf;
  }

  // Update local state immediately so UI reflects changes right away
  setBooks((prev) =>
    prev.map((item) =>
      item.id === bookId ? { ...item, ...cleanPatch } : item
    )
  );

  const bookRef = doc(db, "users", user.uid, "books", bookId);
  await setDoc(bookRef, cleanPatch, { merge: true });
};

  const deleteBook = async (bookId: string) => {
    if (!user?.uid) return;
    await deleteDoc(doc(db, "users", user.uid, "books", bookId));
  };

  const addReadingSession = async (
    session: Omit<ReadingSessionItem, "id" | "createdAt">
  ) => {
    if (!user?.uid) return;
    await addDoc(collection(db, "users", user.uid, "readingSessions"), {
      ...session,
      createdAt: serverTimestamp(),
    });
  };

  const deleteReadingSession = async (sessionId: string) => {
    if (!user?.uid) return;
    await deleteDoc(
      doc(db, "users", user.uid, "readingSessions", sessionId)
    );
  };

  const updateShelfSettings = async (updates: Partial<ShelfSettings>) => {
    if (!user?.uid) return;
    const nextSettings: ShelfSettings = {
      ...shelfSettings,
      ...updates,
    };
    setShelfSettings(nextSettings);
    await setDoc(
      doc(db, "users", user.uid),
      { shelfSettings: nextSettings },
      { merge: true }
    );
  };

  const updateShelfOrder = async (orderedIds: string[]) => {
    await updateShelfSettings({ shelfOrder: orderedIds });
  };

  const value = useMemo(
    () => ({
      user,
      authLoading,
      profile,
      books,
      readingSessions,
      shelfSettings,
      login,
      register,
      resetPassword,
      logout,
      updateUserProfile,
      addBook,
      updateBook,
      deleteBook,
      addReadingSession,
      deleteReadingSession,
      updateShelfSettings,
      updateShelfOrder,
    }),
    [user, authLoading, profile, books, readingSessions, shelfSettings]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}