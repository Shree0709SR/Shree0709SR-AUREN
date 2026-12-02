import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js';

export interface PhoneValidationResult {
  valid: boolean;
  e164?: string;
  formatted?: string;
  nationalNumber?: string;
  countryCode: CountryCode;
  error?: string;
}

export const SUPPORTED_COUNTRIES: Array<{ code: CountryCode; dial: string; label: string }> = [
  { code: 'IN', dial: '+91', label: 'India (+91)' },
  { code: 'US', dial: '+1', label: 'United States (+1)' },
  { code: 'GB', dial: '+44', label: 'United Kingdom (+44)' },
  { code: 'AE', dial: '+971', label: 'UAE (+971)' },
  { code: 'SG', dial: '+65', label: 'Singapore (+65)' },
  { code: 'AU', dial: '+61', label: 'Australia (+61)' },
];

export function formatIndianDisplay(digits10: string): string {
  const clean = digits10.replace(/\D/g, '').slice(0, 10);
  if (clean.length <= 5) return clean ? `+91 ${clean}` : '+91 ';
  return `+91 ${clean.slice(0, 5)} ${clean.slice(5)}`;
}

export function validateMobileNumber(
  rawInput: string,
  defaultCountry: CountryCode = 'IN'
): PhoneValidationResult {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) {
    return { valid: false, countryCode: defaultCountry, error: 'Enter your mobile number.' };
  }

  // Reject alphabetic characters cleanly
  if (/[a-zA-Z]/.test(trimmed)) {
    return {
      valid: false,
      countryCode: defaultCountry,
      error: 'Mobile number must not contain alphabetic characters.',
    };
  }

  // Reject unexpected symbols (allow digits, spaces, +, -, ())
  if (!/^[+\d\s()-]+$/.test(trimmed)) {
    return {
      valid: false,
      countryCode: defaultCountry,
      error: 'Mobile number contains invalid symbols.',
    };
  }

  const parsed = parsePhoneNumberFromString(trimmed, defaultCountry);
  if (!parsed || !parsed.isValid()) {
    return {
      valid: false,
      countryCode: defaultCountry,
      error:
        defaultCountry === 'IN'
          ? 'Enter a valid 10-digit Indian mobile number (e.g. +91 98765 43210).'
          : 'Enter a valid mobile number with country code.',
    };
  }

  const country = (parsed.country || defaultCountry) as CountryCode;
  const national = parsed.nationalNumber;

  if (country === 'IN') {
    if (!/^[6-9]\d{9}$/.test(national)) {
      return {
        valid: false,
        countryCode: 'IN',
        error: 'Indian mobile numbers must be 10 digits starting with 6, 7, 8, or 9 (+91 XXXXX XXXXX).',
      };
    }
    return {
      valid: true,
      e164: parsed.number,
      formatted: `+91 ${national.slice(0, 5)} ${national.slice(5)}`,
      nationalNumber: national,
      countryCode: 'IN',
    };
  }

  return {
    valid: true,
    e164: parsed.number,
    formatted: parsed.formatInternational(),
    nationalNumber: national,
    countryCode: country,
  };
}
