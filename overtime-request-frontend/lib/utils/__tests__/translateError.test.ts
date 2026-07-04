/**
 * Test file for translateError utility
 * This demonstrates how the utility works with sample error messages
 */

import { translateBackendError, canTranslateError } from '../translateError';

// Mock translation function for testing
const createMockTranslate = (translations: Record<string, string>) => {
  return (key: string, params?: Record<string, string | number>): string => {
    let translation = translations[key] || key;

    // Replace parameters in translation
    if (params) {
      Object.entries(params).forEach(([paramKey, value]) => {
        translation = translation.replace(`{${paramKey}}`, String(value));
      });
    }

    return translation;
  };
};

// Sample translations (Romanian)
const roTranslations: Record<string, string> = {
  'errors.api.projectNotFound': 'Proiectul {code} nu a fost găsit',
  'errors.api.projectNotActive': 'Proiectul {code} nu este activ',
  'errors.api.requesterNotFound': 'Solicitantul cu ID-ul {id} nu a fost găsit',
  'errors.api.cannotUpdateInStatus': 'Nu se poate actualiza cererea în statusul {status}',
  'errors.api.cannotSubmitWithoutGM': 'Nu se poate trimite cererea fără un GM asignat',
  'errors.api.onlyAssignedPMCanApprove': 'Doar PM-ul asignat poate aproba această cerere',
  'errors.api.reporterCannotBeOwnManager': 'Raportorul nu poate fi propriul manager',
  'errors.api.invalidManagerRole': 'Rol de manager invalid: {role}. Trebuie să fie \'PM\' sau \'GM\'',
};

// Test cases
const testCases = [
  {
    input: 'Project ABC123 not found',
    expected: 'Proiectul ABC123 nu a fost găsit',
    description: 'Dynamic error with project code'
  },
  {
    input: 'Requester with ID 456 not found',
    expected: 'Solicitantul cu ID-ul 456 nu a fost găsit',
    description: 'Dynamic error with requester ID'
  },
  {
    input: 'Cannot update request in Approved status',
    expected: 'Nu se poate actualiza cererea în statusul Approved',
    description: 'Dynamic error with status'
  },
  {
    input: 'Cannot submit request without an assigned GM',
    expected: 'Nu se poate trimite cererea fără un GM asignat',
    description: 'Static error message'
  },
  {
    input: 'Only the assigned PM can approve this request',
    expected: 'Doar PM-ul asignat poate aproba această cerere',
    description: 'Static authorization error'
  },
  {
    input: 'Reporter cannot be their own manager',
    expected: 'Raportorul nu poate fi propriul manager',
    description: 'Static validation error'
  },
  {
    input: 'Invalid manager role: ADMIN. Must be \'PM\' or \'GM\'',
    expected: 'Rol de manager invalid: ADMIN. Trebuie să fie \'PM\' sau \'GM\'',
    description: 'Dynamic error with role parameter'
  },
  {
    input: 'Some unknown error message',
    expected: 'Some unknown error message',
    description: 'Unknown error should return original message'
  }
];

// Run tests
console.log('Testing translateBackendError utility...\n');

const t = createMockTranslate(roTranslations);
let passed = 0;
let failed = 0;

testCases.forEach((testCase, index) => {
  const result = translateBackendError(testCase.input, t);
  const canTranslate = canTranslateError(testCase.input, t);
  const isPass = result === testCase.expected;

  if (isPass) {
    passed++;
    console.log(`✓ Test ${index + 1} PASSED: ${testCase.description}`);
  } else {
    failed++;
    console.log(`✗ Test ${index + 1} FAILED: ${testCase.description}`);
    console.log(`  Input:    "${testCase.input}"`);
    console.log(`  Expected: "${testCase.expected}"`);
    console.log(`  Got:      "${result}"`);
  }
  console.log(`  Can translate: ${canTranslate}\n`);
});

console.log(`\nResults: ${passed} passed, ${failed} failed out of ${testCases.length} tests`);

export { testCases, createMockTranslate };
