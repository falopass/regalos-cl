// Chile observes summer time (UTC-3) in December, so local midnight on the 25th is 03:00 UTC.
export function getChristmasCountdown(now = new Date()) {
  const year = now.getUTCFullYear();
  let target = new Date(Date.UTC(year, 11, 25, 3, 0, 0));
  const dayMs = 86_400_000;
  const isToday = now.getTime() >= target.getTime() && now.getTime() < target.getTime() + dayMs;
  if (!isToday && now.getTime() >= target.getTime() + dayMs) {
    target = new Date(Date.UTC(year + 1, 11, 25, 3, 0, 0));
  }
  const days = isToday ? 0 : Math.ceil((target.getTime() - now.getTime()) / dayMs);
  return { targetIso: target.toISOString(), days, isToday, year: target.getUTCFullYear() };
}

export function toIsoOrNull(value: string | null | undefined): string | null {
  if (!value) return null;
  const normalized = value.includes('T') ? value : value.replace(' ', 'T') + 'Z';
  const d = new Date(normalized);
  return Number.isFinite(d.getTime()) ? d.toISOString() : null;
}
