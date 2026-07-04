// Gauss's algorithm for Orthodox Easter, valid for years 1900–2099
// (produces a Julian-calendar date, then shifts by 13 days to Gregorian).
function calculateOrthodoxEaster(year: number): Date {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31);
  const day = ((d + e + 114) % 31) + 1;
  const easter = new Date(year, month - 1, day);
  easter.setDate(easter.getDate() + 13);
  return easter;
}

function ymd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

const holidayCache = new Map<number, Set<string>>();

export function getRomanianHolidays(year: number): Set<string> {
  const cached = holidayCache.get(year);
  if (cached) return cached;

  const easter = calculateOrthodoxEaster(year);
  const goodFriday = addDays(easter, -2);
  const easterMonday = addDays(easter, 1);
  const pentecost = addDays(easter, 49);
  const pentecostMonday = addDays(easter, 50);

  const dates = new Set<string>([
    `${year}-01-01`, // Anul Nou
    `${year}-01-02`, // A doua zi de Anul Nou
    `${year}-01-06`, // Bobotează
    `${year}-01-07`, // Sfântul Ion
    `${year}-01-24`, // Unirea Principatelor Române
    ymd(goodFriday),      // Vinerea Mare
    ymd(easter),          // Paștele Ortodox
    ymd(easterMonday),    // A doua zi de Paște
    `${year}-05-01`, // Ziua Muncii
    `${year}-06-01`, // Ziua Copilului
    ymd(pentecost),       // Rusaliile
    ymd(pentecostMonday), // A doua zi de Rusalii
    `${year}-08-15`, // Adormirea Maicii Domnului
    `${year}-11-30`, // Sfântul Andrei
    `${year}-12-01`, // Ziua Națională
    `${year}-12-25`, // Crăciunul
    `${year}-12-26`, // A doua zi de Crăciun
  ]);

  holidayCache.set(year, dates);
  return dates;
}

export function isRomanianHoliday(date: Date): boolean {
  return getRomanianHolidays(date.getFullYear()).has(ymd(date));
}

export function isWeekend(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 6;
}

export function isNonWorkingDay(date: Date): boolean {
  return isWeekend(date) || isRomanianHoliday(date);
}

// Parses YYYY-MM-DD as a local date and checks against weekends/holidays.
// Empty/invalid strings return false so "required" validation can take precedence.
// Out-of-range months/days are rejected (rather than silently rolling over via
// the Date constructor) so e.g. "2026-13-01" doesn't accidentally match 2027-01-01.
export function isNonWorkingDateString(yyyymmdd: string): boolean {
  if (!yyyymmdd) return false;
  const parts = yyyymmdd.split("-");
  if (parts.length !== 3) return false;
  const [y, m, d] = parts.map(Number);
  if (!y || !m || !d) return false;
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const date = new Date(y, m - 1, d);
  if (date.getMonth() !== m - 1 || date.getDate() !== d) return false;
  return isNonWorkingDay(date);
}
