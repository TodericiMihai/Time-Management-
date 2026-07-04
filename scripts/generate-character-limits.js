/**
 * Character Limits Code Generator
 *
 * Reads CharacterLimits.cs and generates a TypeScript equivalent.
 * Run: node scripts/generate-character-limits.js
 * Or:  npm run generate:limits (from frontend directory)
 */

const fs = require('fs');
const path = require('path');

// Paths
const rootDir = path.join(__dirname, '..');
const csPath = path.join(rootDir, 'OvertimeRequest.DataAccess/Common/CharacterLimits.cs');
const tsPath = path.join(rootDir, 'overtime-request-frontend/lib/validation/character-limits.ts');

// Ensure output directory exists
const tsDir = path.dirname(tsPath);
if (!fs.existsSync(tsDir)) {
  fs.mkdirSync(tsDir, { recursive: true });
}

// Read C# source
const csContent = fs.readFileSync(csPath, 'utf-8');

// Parse constants: public const int Name = Value;
const pattern = /public const int (\w+) = (\d+);/g;
const limits = {};

let match;
while ((match = pattern.exec(csContent)) !== null) {
  limits[match[1]] = parseInt(match[2], 10);
}

if (Object.keys(limits).length === 0) {
  console.error('ERROR: No character limits found in C# file');
  process.exit(1);
}

// Generate TypeScript content
const timestamp = new Date().toISOString();
const tsContent = `// ============================================================
// AUTO-GENERATED FILE - DO NOT EDIT MANUALLY
// ============================================================
// Source: OvertimeRequest.DataAccess/Common/CharacterLimits.cs
// Generated: ${timestamp}
//
// To regenerate: npm run generate:limits
// ============================================================

/**
 * Character limits for form validation.
 * These values are auto-generated from the C# backend.
 */
export const CharacterLimits = {
${Object.entries(limits).map(([key, value]) => `  ${key}: ${value},`).join('\n')}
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
`;

// Write TypeScript file
fs.writeFileSync(tsPath, tsContent, 'utf-8');

console.log(`✓ Generated ${Object.keys(limits).length} character limits`);
console.log(`  Source: ${csPath}`);
console.log(`  Output: ${tsPath}`);
