// Philippine holidays shown on the calendar (built-in fallback list).
//
// Fixed regular/special holidays, Holy Week from the Easter computus,
// Chinese New Year (tabulated), and Eid'l Fitr / Eid'l Adha from the
// tabular Islamic calendar. Official Eid dates are proclaimed by the
// government every year and can differ by a day from the tabular dates;
// when /api/holidays/:year answers, the app uses that fetched list for
// the year instead of this one.

const CNY_DATES = {
  2024: "2024-02-10",
  2025: "2025-01-29",
  2026: "2026-02-17",
  2027: "2027-02-06",
  2028: "2028-01-26",
  2029: "2029-02-13",
  2030: "2030-02-03",
  2031: "2031-01-23",
  2032: "2032-02-11",
  2033: "2033-01-31",
  2034: "2034-02-19",
  2035: "2035-02-08",
};

function ymd(year, month, day) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function shiftDay(date, delta) {
  const d = new Date(Date.UTC(date.year, date.month - 1, date.day + delta));
  return ymd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

/** Easter Sunday (Gregorian computus) as a YYYY-MM-DD string. */
export function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return ymd(year, month, day);
}

function parseYmd(s) {
  const [year, month, day] = s.split("-").map(Number);
  return { year, month, day };
}

function jdnToGregorian(jdn) {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  return {
    year: 100 * b + d - 4800 + Math.floor(m / 10),
    month: m + 3 - 12 * Math.floor(m / 10),
    day: e - Math.floor((153 * m + 2) / 5) + 1,
  };
}

/** Tabular (arithmetical) Islamic -> Gregorian date. */
function hijriToGregorian(hy, hm, hd) {
  const jdn = hd + Math.ceil(29.5 * (hm - 1)) + (hy - 1) * 354 + Math.floor((3 + 11 * hy) / 30) + 1948439;
  const g = jdnToGregorian(jdn);
  return ymd(g.year, g.month, g.day);
}

function eidDates(year) {
  const found = [];
  const approxHijriYear = Math.floor(((year - 622) * 34) / 33);
  for (let hy = approxHijriYear - 2; hy <= approxHijriYear + 2; hy++) {
    const fitr = hijriToGregorian(hy, 10, 1);
    if (Number(fitr.slice(0, 4)) === year) found.push({ date: fitr, name: "Eid'l Fitr" });
    const adha = hijriToGregorian(hy, 12, 10);
    if (Number(adha.slice(0, 4)) === year) found.push({ date: adha, name: "Eid'l Adha" });
  }
  return found;
}

function lastMondayOfAugust(year) {
  const dow = new Date(Date.UTC(year, 7, 31)).getUTCDay(); // 0 Sun … 6 Sat
  const day = 31 - ((dow + 6) % 7);
  return ymd(year, 8, day);
}

/** Built-in Philippine holidays for a year: [{ date: "YYYY-MM-DD", name }], sorted by date. */
export function builtInPhHolidays(year) {
  const list = [];
  const add = (date, name) => list.push({ date, name });

  add(ymd(year, 1, 1), "New Year's Day");
  if (CNY_DATES[year]) add(CNY_DATES[year], "Chinese New Year");
  add(ymd(year, 2, 25), "EDSA People Power Anniversary");

  const easter = parseYmd(easterSunday(year));
  add(shiftDay(easter, -3), "Maundy Thursday");
  add(shiftDay(easter, -2), "Good Friday");
  add(shiftDay(easter, -1), "Black Saturday");

  add(ymd(year, 4, 9), "Araw ng Kagitingan");
  add(ymd(year, 5, 1), "Labor Day");
  for (const eid of eidDates(year)) add(eid.date, eid.name);
  add(ymd(year, 6, 12), "Independence Day");
  add(ymd(year, 8, 21), "Ninoy Aquino Day");
  add(lastMondayOfAugust(year), "National Heroes Day");
  add(ymd(year, 10, 31), "All Saints' Eve");
  add(ymd(year, 11, 1), "All Saints' Day");
  add(ymd(year, 11, 2), "All Souls' Day");
  add(ymd(year, 11, 30), "Bonifacio Day");
  add(ymd(year, 12, 8), "Immaculate Conception Day");
  add(ymd(year, 12, 25), "Christmas Day");
  add(ymd(year, 12, 30), "Rizal Day");
  add(ymd(year, 12, 31), "Last Day of the Year");

  return list.sort((a, b) => a.date.localeCompare(b.date));
}
