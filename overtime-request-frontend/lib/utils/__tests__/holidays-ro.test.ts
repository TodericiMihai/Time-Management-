import {
  isWeekend,
  isRomanianHoliday,
  isNonWorkingDay,
  isNonWorkingDateString,
} from "../holidays-ro";

// Reference dates (2026 — Orthodox Easter falls on Sunday April 12):
//   Saturday:        2026-04-11
//   Easter Sunday:   2026-04-12  (also a holiday)
//   Easter Monday:   2026-04-13  (computed holiday)
//   Wednesday:       2026-04-15  (plain working day)
//   Anul Nou:        2026-01-01  (fixed holiday, falls on Thursday)
//   Ziua Națională:  2026-12-01  (fixed holiday)

const localDate = (yyyy: number, mm: number, dd: number) =>
  new Date(yyyy, mm - 1, dd);

describe("holidays-ro", () => {
  describe("isWeekend", () => {
    it("returns true for Saturday and Sunday", () => {
      expect(isWeekend(localDate(2026, 4, 11))).toBe(true);
      expect(isWeekend(localDate(2026, 4, 12))).toBe(true);
    });

    it("returns false for weekdays", () => {
      expect(isWeekend(localDate(2026, 4, 13))).toBe(false);
      expect(isWeekend(localDate(2026, 4, 15))).toBe(false);
    });
  });

  describe("isRomanianHoliday", () => {
    it("recognises fixed holidays", () => {
      expect(isRomanianHoliday(localDate(2026, 1, 1))).toBe(true);
      expect(isRomanianHoliday(localDate(2026, 12, 1))).toBe(true);
      expect(isRomanianHoliday(localDate(2026, 12, 25))).toBe(true);
    });

    it("recognises computed (Orthodox Easter) holidays", () => {
      expect(isRomanianHoliday(localDate(2026, 4, 12))).toBe(true);
      expect(isRomanianHoliday(localDate(2026, 4, 13))).toBe(true);
    });

    it("returns false for ordinary weekdays", () => {
      expect(isRomanianHoliday(localDate(2026, 4, 15))).toBe(false);
    });
  });

  describe("isNonWorkingDay", () => {
    it("is true on weekends", () => {
      expect(isNonWorkingDay(localDate(2026, 4, 11))).toBe(true);
    });

    it("is true on holidays even when on a weekday", () => {
      expect(isNonWorkingDay(localDate(2026, 1, 1))).toBe(true);
    });

    it("is false on working days", () => {
      expect(isNonWorkingDay(localDate(2026, 4, 15))).toBe(false);
    });
  });

  describe("isNonWorkingDateString", () => {
    it("returns false for empty/invalid strings (so 'required' rule wins)", () => {
      expect(isNonWorkingDateString("")).toBe(false);
      expect(isNonWorkingDateString("not-a-date")).toBe(false);
      expect(isNonWorkingDateString("2026-13-01")).toBe(false);
    });

    it("returns true for weekends", () => {
      expect(isNonWorkingDateString("2026-04-11")).toBe(true);
      expect(isNonWorkingDateString("2026-04-12")).toBe(true);
    });

    it("returns true for fixed holidays", () => {
      expect(isNonWorkingDateString("2026-12-01")).toBe(true);
    });

    it("returns true for computed Easter holidays", () => {
      expect(isNonWorkingDateString("2026-04-13")).toBe(true);
    });

    it("returns false for ordinary weekdays", () => {
      expect(isNonWorkingDateString("2026-04-15")).toBe(false);
    });
  });
});
