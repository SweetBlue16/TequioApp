import React, { useState } from 'react';
import Modal from '@/components/common/Modal';
import styles from './AdminAuthorizationModal.module.css';

export interface AdminAuthorizationModalProps {
  /** Controls modal visibility */
  isOpen: boolean;
  /** Email address of the pending administrator being authorized */
  targetAdminEmail: string;
  /** Indicates whether an authorization request is currently in flight */
  isSubmitting: boolean;
  /** Indicates whether a resend-code request is currently in flight */
  isResending: boolean;
  /** Closes the modal */
  onClose: () => void;
  /** Submits the 6-digit OTP verification code */
  onConfirmCode: (code: string) => Promise<void>;
  /** Requests a fresh OTP code to be sent to the master administrator */
  onResendCode: () => Promise<void>;
}

const OTP_REQUIRED_LENGTH = 6;

/**
 * Dialog allowing the Master Administrator to enter the 6-digit OTP code
 * sent to their email in order to activate a pending administrator account.
 */
export const AdminAuthorizationModal: React.FC<AdminAuthorizationModalProps> = ({
  isOpen,
  targetAdminEmail,
  isSubmitting,
  isResending,
  onClose,
  onConfirmCode,
  onResendCode,
}) => {
  const [code, setCode] = useState('');
  const [validationError, setValidationError] = useState('');

  const handleCodeChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
    const sanitized = event.target.value.replace(/\D/g, '').slice(0, OTP_REQUIRED_LENGTH);
    setCode(sanitized);
    if (validationError) {
      setValidationError('');
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (code.length !== OTP_REQUIRED_LENGTH) {
      setValidationError('Ingresa el código de 6 dígitos enviado a tu correo.');
      return;
    }

    await onConfirmCode(code);
    setCode('');
    setValidationError('');
  };

  const handleClose = (): void => {
    if (isSubmitting) {
      return;
    }
    setCode('');
    setValidationError('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Autorizar cuenta de administrador"
    >
      <form className={styles.container} onSubmit={handleSubmit} noValidate>
        <p className={styles.description}>
          Ingresa el código de seguridad de 6 dígitos que enviamos a tu correo de
          Administrador Maestro para activar la cuenta de{' '}
          <span className={styles.targetEmail}>{targetAdminEmail}</span>.
        </p>

        <div className={styles.codeFieldGroup}>
          <label htmlFor="master-admin-otp-input" className={styles.label}>
            Código de autorización *
          </label>
          <input
            id="master-admin-otp-input"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            maxLength={OTP_REQUIRED_LENGTH}
            value={code}
            onChange={handleCodeChange}
            className={styles.otpInput}
            aria-invalid={Boolean(validationError)}
            disabled={isSubmitting}
          />
          {validationError && (
            <p className={styles.errorText} role="alert">
              {validationError}
            </p>
          )}
        </div>

        <div className={styles.resendRow}>
          <span className={styles.resendHint}>¿No recibiste el código?</span>
          <button
            type="button"
            className={styles.resendButton}
            onClick={() => void onResendCode()}
            disabled={isSubmitting || isResending}
          >
            {isResending ? 'Reenviando...' : 'Reenviar código'}
          </button>
        </div>

        <div className={styles.footerActions}>
          <button
            type="button"
            className={styles.cancelButton}
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className={styles.confirmButton}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Autorizando...' : 'Autorizar cuenta'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default AdminAuthorizationModal;