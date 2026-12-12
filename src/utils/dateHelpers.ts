// Date helpers used by the reading calendar and book details.

export function formatDate(
  year: number,
  monthIndex0: number,
  day: number
): string {
  const m = String(monthIndex0 + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

export function parseDateLocal(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return isNaN(d.getTime()) ? null : d;
}

export function shiftDateString(dateStr: string, deltaDays: number): string {
  const parsed = parseDateLocal(dateStr) || new Date();
  parsed.setDate(parsed.getDate() + deltaDays);
  return formatDate(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

export function getTodayDateString(): string {
  const now = new Date();
  return formatDate(now.getFullYear(), now.getMonth(), now.getDate());
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function enumerateDatesInclusive(
  fromStr: string,
  toStr: string
): string[] {
  const start = parseDateLocal(fromStr);
  const end = parseDateLocal(toStr);
  if (!start || !end || start > end) return [];

  const dates: string[] = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    dates.push(
      formatDate(cursor.getFullYear(), cursor.getMonth(), cursor.getDate())
    );
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}
