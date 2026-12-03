import React, { useState } from 'react';
import { Stepper, type StepDefinition } from '@/components/common/Stepper';
import { InputField } from '@/components/common/InputField';
import { DateInputField } from '@/components/common/DateInputField';
import { Button } from '@/components/common/Button';
import type { RegisterAdminRequest } from '@/types/admin/AdminUser';
import {
  executeFieldValidation,
  validateRequiredField,
  validateAlphabeticTextOnly,
  validateEmailAddress,
  validateTelephoneNumber,
  validateLegalAdultAge,
  evaluatePasswordComplexity,
  validatePasswordConfirmationMatch,
  validateMaximumLength,
} from '@/utils/formValidators';
import styles from './RegisterAdminForm.module.css';

export interface RegisterAdminFormProps {
  /** Indicates whether the registration request is currently in flight */
  isSubmitting: boolean;
  /** Cancels creation and navigates back to the administrators directory */
  onCancel: () => void;
  /** Submits the validated payload (RoleId = 3) to the parent orchestrator */
  onSubmit: (payload: RegisterAdminRequest) => Promise<void>;
}

const ADMIN_REGISTRATION_STEPS: StepDefinition[] = [
  { stepNumber: 1, label: 'Identidad' },
  { stepNumber: 2, label: 'Contacto' },
  { stepNumber: 3, label: 'Seguridad' },
];

const STANDARD_ADMIN_ROLE_ID = 3;

/**
 * Multi-step wizard form for registering a new standard administrator account (RoleId = 3).
 * Uses Stepper and formValidators to keep cyclomatic complexity low.
 */
export const RegisterAdminForm: React.FC<RegisterAdminFormProps> = ({
  isSubmitting,
  onCancel,
  onSubmit,
}) => {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [formData, setFormData] = useState({
    firstName: '',
    paternalLastName: '',
    maternalLastName: '',
    email: '',
    phoneNumber: '',
    birthDate: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const passwordStatus = evaluatePasswordComplexity(formData.password);
  const todayIsoDate = new Date().toISOString().split('T')[0];

  const handleFieldChange = (fieldName: string, value: string): void => {
    setFormData((prev) => ({ ...prev, [fieldName]: value }));
    if (fieldErrors[fieldName]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[fieldName];
        return next;
      });
    }
  };

  const validateStepOne = (): boolean => {
    const errors: Record<string, string> = {};

    const firstNameError = executeFieldValidation(formData.firstName, [
      validateRequiredField('Nombre'),
      validateAlphabeticTextOnly('Nombre'),
      validateMaximumLength('Nombre', 40),
    ]);
    const paternalError = executeFieldValidation(formData.paternalLastName, [
      validateRequiredField('Apellido paterno'),
      validateAlphabeticTextOnly('Apellido paterno'),
      validateMaximumLength('Apellido paterno', 40),
    ]);

    if (firstNameError) errors.firstName = firstNameError;
    if (paternalError) errors.paternalLastName = paternalError;

    if (formData.maternalLastName.trim().length > 0) {
      const maternalError = executeFieldValidation(formData.maternalLastName, [
        validateAlphabeticTextOnly('Apellido materno'),
        validateMaximumLength('Apellido materno', 40),
      ]);
      if (maternalError) errors.maternalLastName = maternalError;
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateStepTwo = (): boolean => {
    const errors: Record<string, string> = {};

    const emailError = executeFieldValidation(formData.email, [
      validateEmailAddress,
      validateMaximumLength('Correo electrónico', 80),
    ]);
    const ageError = executeFieldValidation(formData.birthDate, [validateLegalAdultAge]);

    if (emailError) errors.email = emailError;
    if (ageError) errors.birthDate = ageError;

    if (formData.phoneNumber.trim().length > 0) {
      const phoneError = executeFieldValidation(formData.phoneNumber, [validateTelephoneNumber]);
      if (phoneError) errors.phoneNumber = phoneError;
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateStepThree = (): boolean => {
    const errors: Record<string, string> = {};

    const passwordLengthError = executeFieldValidation(formData.password, [
      validateMaximumLength('Contraseña', 64),
    ]);
    if (passwordLengthError) {
      errors.password = passwordLengthError;
    } else if (!passwordStatus.isFullyValid) {
      errors.password = 'La contraseña no cumple con todos los requisitos de seguridad.';
    }

    const confirmResult = validatePasswordConfirmationMatch(
      formData.password,
      formData.confirmPassword
    );
    if (!confirmResult.isValid && confirmResult.errorMessage) {
      errors.confirmPassword = confirmResult.errorMessage;
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNextOrSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();

    if (currentStep === 1 && validateStepOne()) {
      setCurrentStep(2);
      return;
    }

    if (currentStep === 2 && validateStepTwo()) {
      setCurrentStep(3);
      return;
    }

    if (currentStep === 3 && validateStepThree()) {
      await onSubmit({
        email: formData.email.trim(),
        password: formData.password,
        firstName: formData.firstName.trim(),
        paternalLastName: formData.paternalLastName.trim(),
        maternalLastName: formData.maternalLastName.trim() || undefined,
        birthDate: formData.birthDate,
        phoneNumber: formData.phoneNumber.trim() || undefined,
        roleId: STANDARD_ADMIN_ROLE_ID,
      });
    }
  };

  const handlePrevious = (): void => {
    setFieldErrors({});
    if (currentStep === 1) {
      onCancel();
    } else {
      setCurrentStep((prev) => Math.max(prev - 1, 1));
    }
  };

  return (
    <div className={styles.form}>
      <Stepper
        steps={ADMIN_REGISTRATION_STEPS}
        currentStep={currentStep}
        onStepClick={(step) => {
          if (step < currentStep && !isSubmitting) {
            setCurrentStep(step);
          }
        }}
      />

      <form className={styles.form} onSubmit={handleNextOrSubmit} noValidate>
        {currentStep === 1 && (
          <>
            <InputField
              label="Nombre*"
              placeholder="Ej. Laura"
              value={formData.firstName}
              onChange={(e) => handleFieldChange('firstName', e.target.value)}
              errorMessage={fieldErrors.firstName}
              maxLength={40}
              required
            />
            <InputField
              label="Apellido paterno*"
              placeholder="Ej. Méndez"
              value={formData.paternalLastName}
              onChange={(e) => handleFieldChange('paternalLastName', e.target.value)}
              errorMessage={fieldErrors.paternalLastName}
              maxLength={40}
              required
            />
            <InputField
              label="Apellido materno"
              placeholder="Opcional"
              value={formData.maternalLastName}
              onChange={(e) => handleFieldChange('maternalLastName', e.target.value)}
              errorMessage={fieldErrors.maternalLastName}
              maxLength={40}
            />
          </>
        )}

        {currentStep === 2 && (
          <>
            <InputField
              label="Correo electrónico*"
              type="email"
              placeholder="admin@tequio.mx"
              value={formData.email}
              onChange={(e) => handleFieldChange('email', e.target.value)}
              errorMessage={fieldErrors.email}
              maxLength={80}
              required
            />
            <InputField
              label="Teléfono"
              type="tel"
              placeholder="10 dígitos (opcional)"
              maxLength={10}
              value={formData.phoneNumber}
              onChange={(e) =>
                handleFieldChange('phoneNumber', e.target.value.replace(/\D/g, ''))
              }
              errorMessage={fieldErrors.phoneNumber}
            />
            <DateInputField
              label="Fecha de nacimiento*"
              value={formData.birthDate}
              onChange={(e) => handleFieldChange('birthDate', e.target.value)}
              max={todayIsoDate}
              errorMessage={fieldErrors.birthDate}
              required
            />
          </>
        )}

        {currentStep === 3 && (
          <>
            <InputField
              label="Contraseña*"
              type="password"
              placeholder="Crea una contraseña temporal"
              value={formData.password}
              onChange={(e) => handleFieldChange('password', e.target.value)}
              errorMessage={fieldErrors.password}
              maxLength={64}
              required
            />

            <div className={styles.requirementsBox}>
              <div className={styles.requirementsTitle}>Requisitos de contraseña:</div>
              <ul className={styles.requirementsList}>
                <li
                  className={`${styles.requirementItem} ${
                    passwordStatus.hasMinimumLength ? styles.requirementMet : ''
                  }`}
                >
                  {passwordStatus.hasMinimumLength ? '✓' : '○'} Mínimo 8 caracteres
                </li>
                <li
                  className={`${styles.requirementItem} ${
                    passwordStatus.hasUppercaseLetter ? styles.requirementMet : ''
                  }`}
                >
                  {passwordStatus.hasUppercaseLetter ? '✓' : '○'} Al menos una mayúscula
                </li>
                <li
                  className={`${styles.requirementItem} ${
                    passwordStatus.hasNumericDigit ? styles.requirementMet : ''
                  }`}
                >
                  {passwordStatus.hasNumericDigit ? '✓' : '○'} Al menos un número
                </li>
                <li
                  className={`${styles.requirementItem} ${
                    passwordStatus.hasSpecialCharacter ? styles.requirementMet : ''
                  }`}
                >
                  {passwordStatus.hasSpecialCharacter ? '✓' : '○'} Al menos un carácter especial (!@#$...)
                </li>
              </ul>
            </div>

            <InputField
              label="Confirmar contraseña*"
              type="password"
              placeholder="Repite la contraseña"
              value={formData.confirmPassword}
              onChange={(e) => handleFieldChange('confirmPassword', e.target.value)}
              errorMessage={fieldErrors.confirmPassword}
              maxLength={64}
              required
            />
          </>
        )}

        <div className={styles.actionsRow}>
          <Button
            type="button"
            variant="outline"
            onClick={handlePrevious}
            disabled={isSubmitting}
          >
            {currentStep === 1 ? 'Cancelar' : 'Atrás'}
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            {currentStep < 3 ? 'Continuar' : 'Registrar y enviar código'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default RegisterAdminForm;