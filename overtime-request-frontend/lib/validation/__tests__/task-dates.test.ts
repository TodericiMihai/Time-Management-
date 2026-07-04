import { validateTaskDates } from "../task-dates";

// Echo the key — easier to assert which translation slot the helper hit.
const t = (key: string) => key;

describe("validateTaskDates", () => {
  describe("required", () => {
    it("flags empty start and end dates", () => {
      const errors = validateTaskDates({ startDate: "", endDate: "" }, t);
      expect(errors.startDate).toBe("validation.startDateRequired");
      expect(errors.endDate).toBe("validation.endDateRequired");
    });
  });

  describe("non-working day", () => {
    it("rejects a weekend start date", () => {
      const errors = validateTaskDates(
        { startDate: "2026-04-11", endDate: "2026-04-15" },
        t
      );
      expect(errors.startDate).toBe("validation.startDateNonWorking");
    });

    it("rejects a holiday end date", () => {
      const errors = validateTaskDates(
        { startDate: "2026-04-15", endDate: "2026-12-01" },
        t
      );
      expect(errors.endDate).toBe("validation.endDateNonWorking");
    });

    it("accepts two ordinary working days", () => {
      const errors = validateTaskDates(
        { startDate: "2026-04-15", endDate: "2026-04-16" },
        t
      );
      expect(errors).toEqual({});
    });
  });

  describe("ordering", () => {
    it("flags end date before start date", () => {
      const errors = validateTaskDates(
        { startDate: "2026-04-16", endDate: "2026-04-15" },
        t
      );
      expect(errors.endDate).toBe("validation.endDateInvalid");
    });

    it("end-date check runs only after the non-working check passes", () => {
      // If end date is non-working, we want the more actionable
      // 'non-working' error, not the ordering error.
      const errors = validateTaskDates(
        { startDate: "2026-04-16", endDate: "2026-04-12" },
        t
      );
      expect(errors.endDate).toBe("validation.endDateNonWorking");
    });
  });

  describe("dirty check (edit mode legacy data)", () => {
    it("does not flag a non-working start date if it equals the original", () => {
      // Legacy task whose start date was already a Saturday.
      const errors = validateTaskDates(
        { startDate: "2026-04-11", endDate: "2026-04-15" },
        t,
        { originalStartDate: "2026-04-11", originalEndDate: "2026-04-15" }
      );
      expect(errors.startDate).toBeUndefined();
    });

    it("re-flags the rule once the user changes the date to another non-working day", () => {
      const errors = validateTaskDates(
        { startDate: "2026-04-12", endDate: "2026-04-15" },
        t,
        { originalStartDate: "2026-04-11", originalEndDate: "2026-04-15" }
      );
      expect(errors.startDate).toBe("validation.startDateNonWorking");
    });

    it("dirty check does not bypass the required rule", () => {
      const errors = validateTaskDates(
        { startDate: "", endDate: "2026-04-15" },
        t,
        { originalStartDate: "2026-04-11", originalEndDate: "2026-04-15" }
      );
      expect(errors.startDate).toBe("validation.startDateRequired");
    });
  });
});
