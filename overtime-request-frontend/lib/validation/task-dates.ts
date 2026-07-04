import { isNonWorkingDateString } from "@/lib/utils/holidays-ro";

export interface TaskDateFields {
  startDate?: string;
  endDate?: string;
}

export interface TaskDateErrors {
  startDate?: string;
  endDate?: string;
}

export interface TaskDateValidationOptions {
  // When provided, the non-working-day rule is skipped if the new value
  // matches the original — so legacy tasks already on a weekend/holiday
  // remain editable in other fields without forcing a date change.
  originalStartDate?: string;
  originalEndDate?: string;
}

type Translator = (key: string) => string;

export function validateTaskDates(
  { startDate, endDate }: TaskDateFields,
  t: Translator,
  options: TaskDateValidationOptions = {}
): TaskDateErrors {
  const errors: TaskDateErrors = {};

  if (!startDate) {
    errors.startDate = t("validation.startDateRequired");
  } else if (
    startDate !== options.originalStartDate &&
    isNonWorkingDateString(startDate)
  ) {
    errors.startDate = t("validation.startDateNonWorking");
  }

  if (!endDate) {
    errors.endDate = t("validation.endDateRequired");
  } else if (
    endDate !== options.originalEndDate &&
    isNonWorkingDateString(endDate)
  ) {
    errors.endDate = t("validation.endDateNonWorking");
  } else if (startDate && endDate < startDate) {
    errors.endDate = t("validation.endDateInvalid");
  }

  return errors;
}
