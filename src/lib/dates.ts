export function todayKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T12:00:00`);
  date.setDate(date.getDate() + days);
  return todayKey(date);
}

export function daysBetween(startKey: string, endKey: string): number {
  const start = new Date(`${startKey}T12:00:00`).getTime();
  const end = new Date(`${endKey}T12:00:00`).getTime();
  return Math.round((end - start) / 86_400_000);
}

export function formatDateFr(dateKey: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  }).format(new Date(`${dateKey}T12:00:00`));
}
