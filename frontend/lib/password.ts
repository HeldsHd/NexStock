const passwordPattern = /^[A-Za-z0-9!@#$%&*?_-]+$/;
const unsupportedPasswordCharacters = /[^A-Za-z0-9!@#$%&*?_-]/g;

export function sanitizePassword(value: string): string {
  return value.replace(unsupportedPasswordCharacters, "");
}

export function isValidPassword(value: string): boolean {
  return passwordPattern.test(value);
}
