export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72) || 'regalo';
}

export function randomId(prefix = 'id'): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}-${hex}`;
}

export function formatRelativeTimeEs(isoDate: string | null | undefined): string {
  if (!isoDate) return 'sin verificar';
  const normalized = isoDate.includes('T') ? isoDate : isoDate.replace(' ', 'T') + 'Z';
  const diffMs = Date.now() - new Date(normalized).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 60_000) return 'hace menos de 1 min';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return `hace ${days} día${days === 1 ? '' : 's'}`;
}

export function formatRemainingDealTime(expiresIso: string | null | undefined): string | null {
  if (!expiresIso) return null;
  const normalized = expiresIso.includes('T') ? expiresIso : expiresIso.replace(' ', 'T') + 'Z';
  const diffMs = new Date(normalized).getTime() - Date.now();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return null;
  const hours = Math.floor(diffMs / 3_600_000);
  const mins = Math.floor((diffMs % 3_600_000) / 60_000);
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}
