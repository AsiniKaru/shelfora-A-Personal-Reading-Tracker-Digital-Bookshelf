// Reading statuses used across the library, add-book form and insights.

export type ReadingStatusKey =
  | "want_to_read"
  | "currently_reading"
  | "finished"
  | "on_hold"
  | "abandoned";

export const READING_STATUSES: {
  key: ReadingStatusKey;
  label: string;
  badgeBg: string;
  badgeText: string;
}[] = [
  {
    key: "want_to_read",
    label: "Want to Read",
    badgeBg: "#F3E8D8",
    badgeText: "#8C5A2B",
  },
  {
    key: "currently_reading",
    label: "In Progress",
    badgeBg: "#E3ECD9",
    badgeText: "#4A6336",
  },
  {
    key: "finished",
    label: "Finished",
    badgeBg: "#D8E8DC",
    badgeText: "#2F5D42",
  },
  {
    key: "on_hold",
    label: "On Hold",
    badgeBg: "#F5E6CC",
    badgeText: "#7C5824",
  },
  {
    key: "abandoned",
    label: "Dropped",
    badgeBg: "#F4DFDC",
    badgeText: "#8A3B32",
  },
];

export function getStatusLabel(statusKey: ReadingStatusKey): string {
  return READING_STATUSES.find((s) => s.key === statusKey)?.label || statusKey;
}
