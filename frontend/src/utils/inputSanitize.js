// Shared keystroke-level filters for form fields that should only ever hold
// one kind of character - a person's name should never pick up a stray
// digit from a fat-fingered keystroke, and a phone/ID number field should
// never pick up a letter. These strip disallowed characters as the user
// types, rather than only validating on submit.

// Letters, spaces, and the punctuation real names use (O'Brien, Al-Noor, Md. Ali).
export const sanitizeNameInput = (value) => (value || '').replace(/[^A-Za-z\s.'-]/g, '');

// Phone numbers: digits plus the separators people commonly type (+92-300-1234567).
export const sanitizePhoneInput = (value) => (value || '').replace(/[^0-9+\-\s()]/g, '');

// CNIC / national ID: digits and hyphens only (12345-1234567-1).
export const sanitizeIdNumberInput = (value) => (value || '').replace(/[^0-9-]/g, '');
