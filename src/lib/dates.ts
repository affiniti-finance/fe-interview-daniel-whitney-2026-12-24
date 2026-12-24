export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

/** ISO timestamp → local "YYYY-MM-DDTHH:mm", as `datetime-local` inputs need. */
export function toDateTimeInput(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = [
    String(date.getFullYear()).padStart(4, '0'),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join('-');
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
