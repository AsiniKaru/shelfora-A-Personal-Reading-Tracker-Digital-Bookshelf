// Small input checks shared by the auth screens.

export function isBlank(value: string): boolean {
  return value.trim().length === 0;
}

export function isEmpty(value: string): boolean {
  return value.length === 0;
}

export function hasMinLength(value: string, min: number): boolean {
  return value.length >= min;
}
