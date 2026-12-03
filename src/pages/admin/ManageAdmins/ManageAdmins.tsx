import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { isAxiosError } from 'axios';
import { Card } from '@/components/common/Card';
import { SearchBar } from '@/components/common/SearchBar';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { Toast } from '@/components/common/Toast';
import { AdminListTable } from '@/components/admin/masterAdmin/AdminListTable';
import { AdminAuthorizationModal } from '@/components/admin/masterAdmin/AdminAuthorizationModal';
import { useAuthService } from '@/contexts/AuthContext';
import { ROUTES } from '@/constants/routes';
import type { AdminUser } from '@/types/admin/AdminUser';
import styles from './ManageAdmins.module.css';

type StatusFilter = 'all' | 'verified' | 'pending';

interface LocationFeedbackState {
  readonly pendingAuthorizationEmail?: string;
  readonly feedbackMessage?: string;
}

const extractErrorMessage = (error: unknown, fallback: string): string => {
  if (!isAxiosError(error)) {
    return fallback;
  }
  const data = error.response?.data as { error?: string; mensaje?: string } | undefined;
  return data?.error ?? data?.mensaje ?? fallback;
};

/**
 * Main orchestrator page for the Master Administrator to list, authorize via OTP,
 * and remove standard administrator accounts.
 */
export const ManageAdmins: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const authService = useAuthService();

  const initialNavState = location.state as LocationFeedbackState | null;

  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [authorizingEmail, setAuthorizingEmail] = useState<string | null>(
    () => initialNavState?.pendingAuthorizationEmail ?? null
  );
  const [isAuthorizing, setIsAuthorizing] = useState(false);
  const [isResendingCode, setIsResendingCode] = useState(false);

  const [adminToDelete, setAdminToDelete] = useState<AdminUser | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [notification, setNotification] = useState<{
    message: string;
    variant: 'info' | 'error';
  } | null>(() =>
    initialNavState?.feedbackMessage
      ? { message: initialNavState.feedbackMessage, variant: 'info' }
      : null
  );

  const reloadAdmins = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      const records = await authService.getAdmins();
      setAdmins(records);
    } catch (error) {
      setNotification({
        message: extractErrorMessage(error, 'No se pudo cargar la lista de administradores.'),
        variant: 'error',
      });
    } finally {
      setIsLoading(false);
    }
  }, [authService]);

  useEffect(() => {
    let isCurrent = true;

    authService
      .getAdmins()
      .then((records) => {
        if (isCurrent) {
          setAdmins(records);
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setNotification({
            message: extractErrorMessage(error, 'No se pudo cargar la lista de administradores.'),
            variant: 'error',
          });
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoading(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [authService]);

  useEffect(() => {
    if (location.state) {
      void navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const filteredAdmins = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();
    return admins.filter((admin) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'verified' && admin.isVerified) ||
        (statusFilter === 'pending' && !admin.isVerified);

      if (!matchesStatus) {
        return false;
      }

      if (!normalizedSearch) {
        return true;
      }

      const fullName = `${admin.firstName} ${admin.paternalLastName} ${admin.maternalLastName ?? ''}`.toLowerCase();
      return (
        fullName.includes(normalizedSearch) ||
        admin.email.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [admins, searchQuery, statusFilter]);

  const handleConfirmAuthorization = async (code: string): Promise<void> => {
    if (!authorizingEmail) {
      return;
    }
    setIsAuthorizing(true);
    try {
      const response = await authService.authorizeAdmin({
        newAdminEmail: authorizingEmail,
        verificationCode: code,
      });
      setAuthorizingEmail(null);
      setNotification({
        message: response.mensaje || 'Cuenta de administrador autorizada correctamente.',
        variant: 'info',
      });
      await reloadAdmins();
    } catch (error) {
      setNotification({
        message: extractErrorMessage(error, 'Código inválido o expirado. Intenta nuevamente.'),
        variant: 'error',
      });
    } finally {
      setIsAuthorizing(false);
    }
  };

  const handleResendCode = async (): Promise<void> => {
    if (!authorizingEmail) {
      return;
    }
    setIsResendingCode(true);
    try {
      const response = await authService.resendAdminAuthorization(authorizingEmail);
      setNotification({
        message: response.mensaje || 'Se ha enviado un nuevo código de autorización a tu correo.',
        variant: 'info',
      });
    } catch (error) {
      setNotification({
        message: extractErrorMessage(error, 'No se pudo reenviar el código de autorización.'),
        variant: 'error',
      });
    } finally {
      setIsResendingCode(false);
    }
  };

  const handleConfirmDelete = async (): Promise<void> => {
    if (!adminToDelete) {
      return;
    }
    setIsDeleting(true);
    try {
      const response = await authService.deleteAdmin(adminToDelete.id);
      setAdminToDelete(null);
      setNotification({
        message: response.mensaje || 'Administrador eliminado correctamente.',
        variant: 'info',
      });
      await reloadAdmins();
    } catch (error) {
      setNotification({
        message: extractErrorMessage(error, 'No se pudo eliminar la cuenta del administrador.'),
        variant: 'error',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <section className={styles.pageContainer} aria-labelledby="manage-admins-heading">
      <header className={styles.headerRow}>
        <div className={styles.titleGroup}>
          <h1 id="manage-admins-heading" className={styles.title}>
            Gestionar administradores
          </h1>
          <p className={styles.subtitle}>
            Consulta, autoriza con código OTP o revoca el acceso de los administradores operativos.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          onClick={() => void navigate(ROUTES.ADMIN.NEW_ADMIN)}
        >
          <UserPlus size={18} aria-hidden="true" />
          <span>Registrar administrador</span>
        </Button>
      </header>

      <Card>
        <div className={styles.toolbar}>
          <div className={styles.searchWrapper}>
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Buscar por nombre o correo..."
            />
          </div>

          <select
            aria-label="Filtrar por estado de verificación"
            className={styles.filterSelect}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          >
            <option value="all">Estado: Todos</option>
            <option value="verified">Verificados</option>
            <option value="pending">Pendientes de autorización</option>
          </select>
        </div>

        {isLoading ? (
          <p className={styles.loadingText}>Cargando administradores...</p>
        ) : (
          <AdminListTable
            admins={filteredAdmins}
            onAuthorizeClick={(admin) => setAuthorizingEmail(admin.email)}
            onDeleteClick={(admin) => setAdminToDelete(admin)}
          />
        )}
      </Card>

      <AdminAuthorizationModal
        isOpen={Boolean(authorizingEmail)}
        targetAdminEmail={authorizingEmail ?? ''}
        isSubmitting={isAuthorizing}
        isResending={isResendingCode}
        onClose={() => setAuthorizingEmail(null)}
        onConfirmCode={handleConfirmAuthorization}
        onResendCode={handleResendCode}
      />

      <Modal
        isOpen={Boolean(adminToDelete)}
        onClose={() => {
          if (!isDeleting) {
            setAdminToDelete(null);
          }
        }}
        title="¿Eliminar administrador?"
      >
        <div className={styles.confirmBody}>
          <p className={styles.confirmText}>
            Estás a punto de eliminar la cuenta de{' '}
            <strong>
              {adminToDelete
                ? `${adminToDelete.firstName} ${adminToDelete.paternalLastName}`
                : ''}
            </strong>{' '}
            ({adminToDelete?.email}). Esta acción no se puede deshacer.
          </p>
          <div className={styles.confirmActions}>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAdminToDelete(null)}
              disabled={isDeleting}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="primary"
              isLoading={isDeleting}
              onClick={() => void handleConfirmDelete()}
            >
              Sí, eliminar
            </Button>
          </div>
        </div>
      </Modal>

      {notification && (
        <div className={styles.toastViewport}>
          <Toast
            message={notification.message}
            variant={notification.variant}
            duration={5000}
            onClose={() => setNotification(null)}
          />
        </div>
      )}
    </section>
  );
};

export default ManageAdmins;