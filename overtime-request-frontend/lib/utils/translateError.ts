/**
 * Utility function to translate backend error messages
 * Maps English error messages from the API to localized versions
 */

type TranslateFunction = (key: string, params?: Record<string, string | number>) => string;

interface ErrorPattern {
  regex: RegExp;
  key: string;
  extract: (match: RegExpMatchArray) => Record<string, string>;
}

/**
 * Translates backend error messages to the current locale
 * @param errorMessage - The error message from the backend API
 * @param t - The translation function from next-intl
 * @returns Translated error message or original if no translation found
 */
export function translateBackendError(errorMessage: string, t: TranslateFunction): string {
  if (!errorMessage) return errorMessage;

  // Pattern matching for dynamic error messages
  const patterns: ErrorPattern[] = [
    {
      regex: /Project (.+) not found/,
      key: 'errors.api.projectNotFound',
      extract: (match: RegExpMatchArray) => ({ code: match[1] })
    },
    {
      regex: /Project (.+) is not active/,
      key: 'errors.api.projectNotActive',
      extract: (match: RegExpMatchArray) => ({ code: match[1] })
    },
    {
      regex: /Requester with ID (.+) not found/,
      key: 'errors.api.requesterNotFound',
      extract: (match: RegExpMatchArray) => ({ id: match[1] })
    },
    {
      regex: /Cannot update request in (.+) status/,
      key: 'errors.api.cannotUpdateInStatus',
      extract: (match: RegExpMatchArray) => ({ status: match[1] })
    },
    {
      regex: /Cannot delete request in (.+) status/,
      key: 'errors.api.cannotDeleteInStatus',
      extract: (match: RegExpMatchArray) => ({ status: match[1] })
    },
    {
      regex: /Cannot submit request in (.+) status/,
      key: 'errors.api.cannotSubmitInStatus',
      extract: (match: RegExpMatchArray) => ({ status: match[1] })
    },
    {
      regex: /Invalid manager role: (.+)\. Must be 'PM' or 'GM'/,
      key: 'errors.api.invalidManagerRole',
      extract: (match: RegExpMatchArray) => ({ role: match[1] })
    }
  ];

  // Try to match pattern-based error messages
  for (const pattern of patterns) {
    const match = errorMessage.match(pattern.regex);
    if (match) {
      const params = pattern.extract(match);
      return t(pattern.key, params);
    }
  }

  // Exact message matching for static error messages
  const exactMatches: Record<string, string> = {
    'Cannot submit request without an assigned GM': 'errors.api.cannotSubmitWithoutGM',
    'Cannot submit request without an assigned PM': 'errors.api.cannotSubmitWithoutPM',
    'Only the assigned PM can approve this request': 'errors.api.onlyAssignedPMCanApprove',
    'Only the assigned GM can approve this request': 'errors.api.onlyAssignedGMCanApprove',
    'Reporter cannot be their own manager': 'errors.api.reporterCannotBeOwnManager',
    'Cache refreshed successfully': 'errors.api.cacheRefreshedSuccessfully',
    'Error refreshing cache': 'errors.api.errorRefreshingCache',
    'Project is valid': 'errors.api.projectIsValid',
    'Project not found or inactive': 'errors.api.projectNotFoundOrInactive'
  };

  const exactKey = exactMatches[errorMessage];
  if (exactKey) {
    return t(exactKey);
  }

  // Fallback: try to create a sanitized key from the error message
  const sanitizedKey = `errors.api.${errorMessage.replace(/[^a-zA-Z0-9]/g, '_')}`;
  const translated = t(sanitizedKey);

  // If translation key is not found, t() returns the key itself
  // Return original message if no translation was found
  return translated !== sanitizedKey ? translated : errorMessage;
}

/**
 * Helper function to check if an error message can be translated
 * Useful for debugging or logging purposes
 */
export function canTranslateError(errorMessage: string, t: TranslateFunction): boolean {
  const translated = translateBackendError(errorMessage, t);
  return translated !== errorMessage;
}
