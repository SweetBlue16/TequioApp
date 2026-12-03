import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { OrnamentCard } from '@/components/common/OrnamentCard';
import { Toast } from '@/components/common/Toast';
import { RegisterAdminForm } from '@/components/admin/masterAdmin/RegisterAdminForm';
import { useAuthService } from '@/contexts/AuthContext';
import { ROUTES } from '@/constants/routes';
import type { RegisterAdminRequest } from '@/types/admin/AdminUser';
import styles from './AddAdmin.module.css';

/**
 * Page orchestrator for registering a new standard administrator (RoleId = 3).
 * On success, redirects to the administrators list and passes the pending email
 * so the Master Administrator can enter the OTP verification code immediately.
 */
export const AddAdmin: React.FC = () => {
  const navigate = useNavigate();
  const authService = useAuthService();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorToast, setErrorToast] = useState<string | null>(null);

  const handleRegisterSubmit = async (payload: RegisterAdminRequest): Promise<void> => {
    setIsSubmitting(true);
    setErrorToast(null);

    try {
      await authService.registerAdmin(payload);
      void navigate(ROUTES.ADMIN.ADMINS, {
        replace: true,
        state: {
          pendingAuthorizationEmail: payload.email,
          feedbackMessage: 'Administrador registrado. Ingresa el código enviado a tu correo para autorizarlo.',
        },
      });
    } catch (error) {
      const apiMessage = isAxiosError(error)
        ? (error.response?.data as { error?: string; mensaje?: string } | undefined)?.error ??
          (error.response?.data as { mensaje?: string } | undefined)?.mensaje
        : undefined;
      setErrorToast(
        apiMessage || 'No se pudo registrar al administrador. Verifica los datos e intenta nuevamente.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className={styles.pageWrapper} aria-labelledby="add-admin-heading">
      <header className={styles.header}>
        <h1 id="add-admin-heading" className={styles.title}>
          Registrar nuevo administrador
        </h1>
        <p className={styles.subtitle}>
          Completa los tres pasos para dar de alta una cuenta de administrador estándar y enviar el código de autorización.
        </p>
      </header>

      <OrnamentCard ribbonPosition="top">
        <RegisterAdminForm
          isSubmitting={isSubmitting}
          onCancel={() => void navigate(ROUTES.ADMIN.ADMINS)}
          onSubmit={handleRegisterSubmit}
        />
      </OrnamentCard>

      {errorToast && (
        <div className={styles.toastViewport}>
          <Toast
            message={errorToast}
            variant="error"
            duration={5000}
            onClose={() => setErrorToast(null)}
          />
        </div>
      )}
    </section>
  );
};

export default AddAdmin;