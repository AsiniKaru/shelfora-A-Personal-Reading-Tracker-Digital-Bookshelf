import { useContext } from "react";
import { BooksContext } from "../context/BooksContext";

export function useBooks() {
  const ctx = useContext(BooksContext);
  if (!ctx) {
    throw new Error("useBooks must be used inside BooksProvider");
  }
  return ctx;
}
