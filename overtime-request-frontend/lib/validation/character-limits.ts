// ============================================================
// AUTO-GENERATED FILE - DO NOT EDIT MANUALLY
// ============================================================
// Source: OvertimeRequest.DataAccess/Common/CharacterLimits.cs
// Generated: 2026-04-07T11:30:46.288Z
//
// To regenerate: npm run generate:limits
// ============================================================

/**
 * Character limits for form validation.
 * These values are auto-generated from the C# backend.
 */
export const CharacterLimits = {
  TaskName: 2000,
  TaskDescription: 10000,
  Notes: 10000,
  ProjectId: 250,
  ProjectName: 2000,
  ProjectCode: 100,
  ProjectDescription: 2000,
  ProjectType: 10,
  Location: 200,
  Upn: 256,
  DisplayName: 256,
  EntraObjectId: 100,
  UserReason: 2000,
  PMReason: 2000,
  GMReason: 2000,
} as const;

/**
 * Type representing valid character limit keys
 */
export type CharacterLimitKey = keyof typeof CharacterLimits;

/**
 * Helper function to get a character limit by key
 */
export function getCharacterLimit(key: CharacterLimitKey): number {
  return CharacterLimits[key];
}

/**
 * Helper function to validate string length against a limit
 */
export function exceedsLimit(value: string | undefined | null, key: CharacterLimitKey): boolean {
  if (!value) return false;
  return value.length > CharacterLimits[key];
}
