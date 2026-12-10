export class ValidationUtils {
  static isRequired(value: string) {
    return value.trim().length > 0;
  }

  static isPasswordStrong(password: string) {
    return password.length >= 6;
  }

  static sanitizePhone(value: string, maxLength = 10) {
    return value.replace(/\D/g, '').slice(0, maxLength);
  }

  static isValidPhone(value: string) {
    return /^\d{10}$/.test(value.trim());
  }

  static isValidEmail(value: string) {
    const trimmed = value.trim();
    if (!trimmed) return true;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
  }
}
