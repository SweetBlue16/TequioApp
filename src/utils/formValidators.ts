/**
 * Result structure returned by every validation rule.
 */
export interface ValidationResult {
  isValid: boolean;
  errorMessage: string | null;
}

/**
 * Universal validator function contract.
 */
export type ValidatorFunction<ValueType = string> = (value: ValueType) => ValidationResult;

/**
 * Helper to build an approved validation result.
 */
const createSuccessResult = (): ValidationResult => ({
  isValid: true,
  errorMessage: null,
});

/**
 * Helper to build a rejected validation result.
 */
const createFailureResult = (errorMessage: string): ValidationResult => ({
  isValid: false,
  errorMessage,
});

// ============================================================================
// ATOMIC VALIDATORS (Cyclomatic Complexity <= 3)
// ============================================================================

/**
 * Validates that an input string is not empty or composed solely of whitespace.
 */
export const validateRequiredField = (fieldDisplayName: string): ValidatorFunction => {
  return (value: string): ValidationResult => {
    return value.trim().length > 0
      ? createSuccessResult()
      : createFailureResult(`Ingresa tu ${fieldDisplayName.toLowerCase()}.`);
  };
};

/**
 * Validates that an input contains only alphabetical characters, Spanish accents, and spaces.
 */
export const validateAlphabeticTextOnly = (fieldDisplayName: string): ValidatorFunction => {
  return (value: string): ValidationResult => {
    const trimmedValue = value.trim();
    if (!trimmedValue) {
      return createSuccessResult();
    }

    const alphabeticRegularExpression = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;
    return alphabeticRegularExpression.test(trimmedValue)
      ? createSuccessResult()
      : createFailureResult(`El ${fieldDisplayName.toLowerCase()} solo debe contener letras.`);
  };
};

/**
 * Checks the email shape accepted by the registration form.
 */
export const validateEmailAddress: ValidatorFunction = (emailAddress: string): ValidationResult => {
  const trimmedEmail = emailAddress.trim();
  if (!trimmedEmail) {
    return createFailureResult('Ingresa tu correo electrónico.');
  }

  const separator = trimmedEmail.indexOf('@');
  const domain = trimmedEmail.slice(separator + 1);
  const domainDot = domain.indexOf('.', 1);
  const hasInteriorDot = domainDot !== -1 && domainDot < domain.length - 1;

  return separator > 0 &&
    !trimmedEmail.includes('@', separator + 1) &&
    !/\s/.test(trimmedEmail) &&
    hasInteriorDot
    ? createSuccessResult()
    : createFailureResult('Ingresa un correo electrónico con formato válido.');
};

/**
 * Validates that a mobile telephone string contains exactly 10 numeric digits.
 */
export const validateTelephoneNumber: ValidatorFunction = (
  telephoneNumber: string
): ValidationResult => {
  const numericDigitsOnly = telephoneNumber.replace(/\D/g, '');
  if (!numericDigitsOnly) {
    return createFailureResult('Ingresa tu número de teléfono.');
  }

  return numericDigitsOnly.length === 10
    ? createSuccessResult()
    : createFailureResult('El teléfono debe contener exactamente 10 dígitos.');
};

/**
 * Validate that a string does not exceed a specified maximum length.
 */
export const validateMaximumLength = (
  fieldDisplayName: string,
  maxLength: number
): ValidatorFunction => {
  return (value: string): ValidationResult => {
    return value.trim().length <= maxLength
      ? createSuccessResult()
      : createFailureResult(
          `El ${fieldDisplayName.toLowerCase()} no puede exceder los ${maxLength} caracteres.`
        );
  };
};

/**
 * Calculates full chronological age based on a birth date string (YYYY-MM-DD).
 */
export const calculateAgeFromBirthDate = (birthDateString: string): number => {
  const birthDate = new Date(birthDateString);
  const currentDate = new Date();

  // Date-only ISO inputs are parsed at midnight UTC. Keep their calendar day intact.
  if (!Number.isFinite(birthDate.getTime()) ||
      birthDate.toISOString().slice(0, 10) !== birthDateString.slice(0, 10)) {
    return 0;
  }
  let calculatedAge = currentDate.getFullYear() - birthDate.getUTCFullYear();
  const monthDifference = currentDate.getMonth() - birthDate.getUTCMonth();

  if (
    monthDifference < 0 ||
    (monthDifference === 0 && currentDate.getDate() < birthDate.getUTCDate())
  ) {
    calculatedAge -= 1;
  }
  return Number.isNaN(calculatedAge) ? 0 : calculatedAge;
};

/**
 * Validates that the provided birth date corresponds to a legal adult (at least 18 years old)
 * and does not exceed a reasonable human lifespan (maximum 100 years).
 */
export const validateLegalAdultAge: ValidatorFunction = (
  birthDateString: string
): ValidationResult => {
  if (!birthDateString) {
    return createFailureResult('Selecciona tu fecha de nacimiento.');
  }

  const birthDate = new Date(birthDateString);
  const currentYear = new Date().getFullYear();
  const birthYear = birthDate.getUTCFullYear();

  // Valida que el año no sea ilógico (ej. 1800 o menor a 100 años atrás)
  if (birthYear < currentYear - 100) {
    return createFailureResult('Ingresa una fecha de nacimiento válida (máximo 100 años).');
  }

  const calculatedAge = calculateAgeFromBirthDate(birthDateString);

  if (calculatedAge < 18) {
    return createFailureResult('Debes tener al menos 18 años para comerciar en la plataforma.');
  }

  return createSuccessResult();
};

// ============================================================================
// PASSWORD CRITERIA EVALUATION
// ============================================================================

export interface PasswordRequirementsStatus {
  hasMinimumLength: boolean;
  hasUppercaseLetter: boolean;
  hasNumericDigit: boolean;
  hasSpecialCharacter: boolean;
  isFullyValid: boolean;
}

/**
 * Pure function providing real-time boolean states for password checklist feedback.
 */
export const evaluatePasswordComplexity = (password: string): PasswordRequirementsStatus => {
  const hasMinimumLength = password.length >= 8;
  const hasUppercaseLetter = /[A-Z]/.test(password);
  const hasNumericDigit = /\d/.test(password);
  const hasSpecialCharacter = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password);

  return {
    hasMinimumLength,
    hasUppercaseLetter,
    hasNumericDigit,
    hasSpecialCharacter,
    isFullyValid: hasMinimumLength && hasUppercaseLetter && hasNumericDigit && hasSpecialCharacter,
  };
};

/**
 * Validates exact string match between password and password confirmation fields.
 */
export const validatePasswordConfirmationMatch = (
  originalPassword: string,
  confirmationPassword: string
): ValidationResult => {
  if (!confirmationPassword) {
    return createFailureResult('Confirma tu contraseña.');
  }
  return originalPassword === confirmationPassword
    ? createSuccessResult()
    : createFailureResult('Las contraseñas no coinciden.');
};

// ============================================================================
// FILE & MEDIA ATOMIC VALIDATORS (RN-12)
// ============================================================================

const MAXIMUM_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MiB
const ACCEPTED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

/**
 * Validates that an image file exists, adheres to permitted MIME formats,
 * and does not exceed the platform's 5 MiB limit (RN-12).
 */
export const validateImageFile = (file: File | null): ValidationResult => {
  if (!file) {
    return createFailureResult('Debes seleccionar una fotografía.');
  }

  if (!ACCEPTED_IMAGE_MIME_TYPES.has(file.type)) {
    return createFailureResult('Solo se admiten fotografías en formato JPG, PNG o WebP.');
  }

  if (file.size > MAXIMUM_FILE_SIZE_BYTES) {
    return createFailureResult('La fotografía no debe superar los 5 MB de tamaño.');
  }

  return createSuccessResult();
};

// ============================================================================
// FIELD RUNNER EXECUTOR
// ============================================================================

/**
 * Executes a sequence of validator functions on a target value and returns the first error message.
 */
export const executeFieldValidation = (
  value: string,
  validatorSequence: ValidatorFunction[]
): string | null => {
  for (const validateRule of validatorSequence) {
    const result = validateRule(value);
    if (!result.isValid) {
      return result.errorMessage;
    }
  }
  return null;
};
