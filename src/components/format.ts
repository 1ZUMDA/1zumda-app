export function formatDate(iso: string, language: string): string {
  const d = new Date(iso);
  const two = (n: number) => String(n).padStart(2, '0');
  return language === 'en'
    ? d.toDateString().slice(4)
    : `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}`;
}
