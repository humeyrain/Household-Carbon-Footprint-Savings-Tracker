export const APP_TIMEZONE =
  "Europe/Istanbul";

export function validateMonth(
  month: string
): void {
  if (
    !/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(month)
  ) {
    throw new Error("INVALID_MONTH");
  }
}

export function getCurrentMonth(
  now: Date = new Date()
): string {
  const parts = new Intl.DateTimeFormat(
    "en-CA",
    {
      timeZone: APP_TIMEZONE,
      year: "numeric",
      month: "2-digit",
    }
  ).formatToParts(now);

  const year =
    parts.find((p) => p.type === "year")?.value;

  const month =
    parts.find((p) => p.type === "month")?.value;

  if (!year || !month) {
    throw new Error("INVALID_DATE");
  }

  return `${year.padStart(4, "0")}-${month}`;
}

export function getDaysInMonth(
  month: string
): number {
  validateMonth(month);

  const [year, monthNumber] =
    month.split("-").map(Number);

  const leapYear =
    year % 400 === 0 ||
    (year % 4 === 0 && year % 100 !== 0);

  const dayCounts = [
    31,
    leapYear ? 29 : 28,
    31, 30, 31, 30,
    31, 31, 30, 31, 30, 31,
  ];

  return dayCounts[monthNumber - 1];
}

export function isClosedMonth(
  month: string,
  now: Date = new Date()
): boolean {
  validateMonth(month);

  return month < getCurrentMonth(now);
}

export function isFutureMonth(
  month: string,
  now: Date = new Date()
): boolean {
  validateMonth(month);

  return month > getCurrentMonth(now);
}

export function toDatabaseMonth(
  month: string
): string {
  validateMonth(month);

  return `${month}-01`;
}