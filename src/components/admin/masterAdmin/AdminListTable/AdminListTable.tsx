import React from 'react';
import { ShieldCheck, Trash2 } from 'lucide-react';
import type { AdminUser } from '@/types/admin/AdminUser';
import styles from './AdminListTable.module.css';

export interface AdminListTableProps {
  /** Filtered and paginated administrator accounts */
  admins: readonly AdminUser[];
  /** Triggered when the master administrator clicks to authorize a pending account */
  onAuthorizeClick: (admin: AdminUser) => void;
  /** Triggered when the master administrator clicks to delete an account */
  onDeleteClick: (admin: AdminUser) => void;
}

const formatRegistrationDate = (isoDate: string): string => {
  const parsedDate = new Date(isoDate);
  if (Number.isNaN(parsedDate.getTime())) {
    return 'Fecha no disponible';
  }
  return parsedDate.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const formatFullName = (admin: AdminUser): string => {
  return [admin.firstName, admin.paternalLastName, admin.maternalLastName]
    .filter(Boolean)
    .join(' ');
};

/**
 * Responsive directory table listing standard administrator accounts (RoleId = 3).
 */
export const AdminListTable: React.FC<AdminListTableProps> = ({
  admins,
  onAuthorizeClick,
  onDeleteClick,
}) => {
  if (admins.length === 0) {
    return (
      <p className={styles.emptyState}>
        No se encontraron administradores registrados con los filtros actuales.
      </p>
    );
  }

  return (
    <div className={styles.tableWrapper}>
      <div className={styles.tableHeader} aria-hidden="true">
        <span>Administrador</span>
        <span>Contacto</span>
        <span>Registro</span>
        <span style={{ textAlign: 'right' }}>Acciones</span>
      </div>

      <div className={styles.rowsList}>
        {admins.map((admin) => {
          const fullName = formatFullName(admin);

          return (
            <article key={admin.id} className={styles.adminRow}>
              <div className={styles.primaryColumn}>
                <h3 className={styles.adminName}>{fullName}</h3>
                <span
                  className={`${styles.statusBadge} ${
                    admin.isVerified ? styles.statusVerified : styles.statusPending
                  }`}
                >
                  {admin.isVerified ? 'Verificado' : 'Pendiente de autorización'}
                </span>
              </div>

              <div className={styles.contactColumn}>
                <p className={styles.emailText}>{admin.email}</p>
                <p className={styles.phoneText}>
                  {admin.phoneNumber ? `Tel: ${admin.phoneNumber}` : 'Sin teléfono registrado'}
                </p>
              </div>

              <div className={styles.dateColumn}>
                {formatRegistrationDate(admin.registrationDate)}
              </div>

              <div className={styles.actionsColumn}>
                {!admin.isVerified && (
                  <button
                    type="button"
                    className={styles.authorizeButton}
                    onClick={() => onAuthorizeClick(admin)}
                    aria-label={`Autorizar cuenta de ${fullName}`}
                  >
                    <ShieldCheck size={16} aria-hidden="true" />
                    <span>Autorizar</span>
                  </button>
                )}

                <button
                  type="button"
                  className={styles.deleteButton}
                  onClick={() => onDeleteClick(admin)}
                  aria-label={`Eliminar cuenta de ${fullName}`}
                >
                  <Trash2 size={16} aria-hidden="true" />
                  <span>Eliminar</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

export default AdminListTable;