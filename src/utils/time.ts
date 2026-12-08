// All simulated timestamps are stored as UTC wall-clock times so the demo looks identical
// on every machine regardless of the presenter's time zone.
import type { Lang } from '@/store/types';

const DAYS = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  fr: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
  ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
};
const MONTHS = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
};
export const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function fmtTime(t: number, lang: Lang = 'en') {
  const d = new Date(t);
  const h = d.getUTCHours();
  const m = d.getUTCMinutes().toString().padStart(2, '0');
  if (lang === 'en') return `${h % 12 === 0 ? 12 : h % 12}:${m} ${h < 12 ? 'AM' : 'PM'}`;
  return `${h.toString().padStart(2, '0')}:${m}`;
}

export function fmtHHMM(hhmm: string, lang: Lang = 'en') {
  const [h, m] = hhmm.split(':').map(Number);
  return fmtTime(Date.UTC(2026, 0, 1, h, m), lang);
}

export function fmtDate(t: number, lang: Lang = 'en') {
  const d = new Date(t);
  const day = DAYS[lang][d.getUTCDay()];
  const mon = MONTHS[lang][d.getUTCMonth()];
  if (lang === 'en') return `${day}, ${d.getUTCDate()} ${mon} ${d.getUTCFullYear()}`;
  if (lang === 'fr') return `${day} ${d.getUTCDate()} ${mon} ${d.getUTCFullYear()}`;
  return `${day} ${d.getUTCDate()} ${mon} ${d.getUTCFullYear()}`;
}

export function fmtShortDate(t: number) {
  const d = new Date(t);
  return `${SHORT_DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS.en[d.getUTCMonth()].slice(0, 3)}`;
}

export function ago(t: number, now: number) {
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ${m % 60 ? `${m % 60} min ` : ''}ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d > 1 ? 's' : ''} ago`;
}

export const hourOf = (t: number) => new Date(t).getUTCHours();
export const sameDay = (a: number, b: number) => Math.floor(a / 86_400_000) === Math.floor(b / 86_400_000);
