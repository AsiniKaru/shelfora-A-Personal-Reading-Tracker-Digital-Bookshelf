// Reading sessions recorded from the calendar.

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AuthContext } from "./AuthContext";
import {
  createReadingSession,
  deleteReadingSessionDoc,
  listenToReadingSessions,
  type ReadingSessionItem,
} from "../services/firebase/readingService";

interface ReadingContextValue {
  readingSessions: ReadingSessionItem[];
  addReadingSession: (
    session: Omit<ReadingSessionItem, "id" | "createdAt">
  ) => Promise<void>;
  deleteReadingSession: (sessionId: string) => Promise<void>;
}

export const ReadingContext = createContext<ReadingContextValue | undefined>(
  undefined
);

export function ReadingProvider({ children }: { children: React.ReactNode }) {
  const auth = useContext(AuthContext);
  const user = auth?.user ?? null;
  const [readingSessions, setReadingSessions] = useState<ReadingSessionItem[]>(
    []
  );

  useEffect(() => {
    if (!user?.uid) return;

    const unsubSessions = listenToReadingSessions(user.uid, setReadingSessions);
    return () => {
      unsubSessions();
      // Drop the data when the subscription ends (logout or user change).
      setReadingSessions([]);
    };
  }, [user?.uid]);

  const addReadingSession = async (
    session: Omit<ReadingSessionItem, "id" | "createdAt">
  ) => {
    if (!user?.uid) return;
    await createReadingSession(user.uid, session);
  };

  const deleteReadingSession = async (sessionId: string) => {
    if (!user?.uid) return;
    await deleteReadingSessionDoc(user.uid, sessionId);
  };

  const value = useMemo(
    () => ({ readingSessions, addReadingSession, deleteReadingSession }),
    [readingSessions, user]
  );

  return (
    <ReadingContext.Provider value={value}>
      {children}
    </ReadingContext.Provider>
  );
}

export function useReading() {
  const ctx = useContext(ReadingContext);
  if (!ctx) {
    throw new Error("useReading must be used inside ReadingProvider");
  }
  return ctx;
}
