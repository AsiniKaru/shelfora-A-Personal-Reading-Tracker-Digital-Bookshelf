// Progress percentages for reading progress and yearly goals.

export function calculateProgressPercent(
  current: number,
  total: number
): number {
  if (!total || total <= 0) return 0;
  return Math.min(100, Math.round((current / total) * 100));
}

export function calculateGoalPercent(done: number, goal: number): number {
  if (!goal || goal <= 0) return 0;
  return Math.min(100, Math.round((done / goal) * 100));
}
