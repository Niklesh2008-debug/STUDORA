export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDaysISO(baseISO: string, daysToAdd: number): string {
  const [y, m, d] = baseISO.split("-").map(Number);
  const date = new Date(y, (m || 1) - 1, (d || 1) + daysToAdd);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getDaysRemaining(examDateISO: string, fromISO: string = getTodayISO()): number {
  const [ey, em, ed] = examDateISO.split("-").map(Number);
  const [fy, fm, fd] = fromISO.split("-").map(Number);
  const examDate = new Date(ey, (em || 1) - 1, ed || 1);
  const fromDate = new Date(fy, (fm || 1) - 1, fd || 1);
  const diffMs = examDate.getTime() - fromDate.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function formatDisplayDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatCountdownLabel(days: number): string {
  if (days < 0) return `${Math.abs(days)}d ago`;
  if (days === 0) return "Exam today";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

export function formatMinutesAsHours(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
