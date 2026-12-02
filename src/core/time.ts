const DAY_MS = 24 * 60 * 60 * 1000;

// Counts weekdays after `from` up to and including `to`, so Friday to Monday is one working day.

export function workdaysBetween(from: Date, to: Date): number {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  let count = 0;
  for (let day = new Date(start.getTime() + DAY_MS); day <= end; day = new Date(day.getTime() + DAY_MS)) {
    const weekday = day.getDay();
    if (weekday !== 0 && weekday !== 6) {
      count++;
    }
  }
  return count;
}

export function formatAge(from: string, now: Date): string {
  const ms = now.getTime() - new Date(from).getTime();
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 60) {
    return minutes <= 1 ? 'just now' : `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return hours === 1 ? '1 hour' : `${hours} hours`;
  }
  const days = Math.floor(hours / 24);
  return days === 1 ? '1 day' : `${days} days`;
}
