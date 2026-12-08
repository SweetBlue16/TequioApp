import React from 'react';
import { useSession } from '@/contexts/AuthContext';
import styles from './AdminWelcome.module.css';

/**
 * Properties contract for the AdminWelcome component.
 */
export interface AdminWelcomeProps {
  /** Optional override for administrator display name */
  userName?: string;
}

/**
 * Initial empty state view rendered when the administrator opens the panel
 * before selecting an option from the sidebar.
 */
export const AdminWelcome: React.FC<AdminWelcomeProps> = ({ userName }) => {
  const { session, profile } = useSession();

  const roleFallback =
    session?.roleId === 4 ? 'Administrador Maestro' : 'Administrador';
  const resolvedName =
    userName?.trim() || profile?.firstName?.trim() || roleFallback;

  return (
    <div className={styles.welcomeContainer}>
      <h1 className={styles.welcomeTitle}>
        Bienvenido a tu panel de administrador, {resolvedName}.
      </h1>
      <p className={styles.welcomeSubtitle}>
        Selecciona en la barra lateral la opción que desees realizar.
      </p>
    </div>
  );
};

export default AdminWelcome;