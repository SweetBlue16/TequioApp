import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { User, Menu, X } from 'lucide-react';
import { ROUTES } from '@/constants/routes';

import logoEditarPerfil from '@/assets/images/adminSideBar/logo_editarPerfil.png';
import logoEditarPuntos from '@/assets/images/adminSideBar/logo_editarPuntos.png';
import logoAutenticar from '@/assets/images/adminSideBar/logo_autenticar.png';
import logoCerrarSesion from '@/assets/images/adminSideBar/logo_cerrarSesion.png';
import logoTequio from '@/assets/images/logoTequio.png';

import styles from './AdminSidebar.module.css';

/**
 * Navigation item contract for the administrator sidebar.
 */
interface AdminNavOption {
  readonly label: string;
  readonly to: string;
  readonly iconSrc: string;
}

/**
 * Properties contract for the AdminSidebar component.
 */
export interface AdminSidebarProps {
  /** Administrator display name resolved from active session */
  userName?: string;
  /** Role identifier (3 = Admin, 4 = MasterAdmin) */
  roleId?: number;
  /** Optional profile picture URL */
  avatarUrl?: string;
  /** Callback triggered when the administrator requests logout */
  onLogout?: () => void;
}

const statisticsOption: AdminNavOption = {
  label: 'Consultar estadísticas',
  to: ROUTES.ADMIN.STATISTICS,
  iconSrc: logoTequio,
};

const ADMIN_NAV_OPTIONS: readonly AdminNavOption[] = [
  statisticsOption,
  {
    label: 'Gestionar perfil',
    to: ROUTES.ADMIN.PROFILE,
    iconSrc: logoEditarPerfil,
  },
  {
    label: 'Puntos de entrega',
    to: ROUTES.ADMIN.DELIVERY_POINTS,
    iconSrc: logoEditarPuntos,
  },
  {
    label: 'Autenticar usuario',
    to: ROUTES.ADMIN.AUTHENTICATE_USER,
    iconSrc: logoAutenticar,
  },
] as const;

const MASTER_ADMIN_NAV_OPTIONS: readonly AdminNavOption[] = [
  statisticsOption,
  {
    label: 'Gestionar perfil',
    to: ROUTES.ADMIN.PROFILE,
    iconSrc: logoEditarPerfil,
  },
  {
    label: 'Gestionar administradores',
    to: ROUTES.ADMIN.ADMINS,
    iconSrc: logoAutenticar,
  },
] as const;

/**
 * Responsive navigation sidebar for the Tequio administrator panel.
 * Adapts navigation options and color palette for standard (roleId = 3)
 * and master administrators (roleId = 4).
 */
export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  userName,
  roleId = 3,
  avatarUrl,
  onLogout,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isMasterAdmin = roleId === 4;
  const navOptions = isMasterAdmin ? MASTER_ADMIN_NAV_OPTIONS : ADMIN_NAV_OPTIONS;
  const roleLabel = isMasterAdmin ? 'Administrador Maestro' : 'Administrador';
  const resolvedName = userName?.trim() || roleLabel;

  const toggleMobileMenu = (): void => setIsMobileMenuOpen((prev) => !prev);
  const closeMobileMenu = (): void => setIsMobileMenuOpen(false);

  return (
    <aside
      className={`${styles.sidebar} ${isMasterAdmin ? styles.masterSidebar : ''}`.trim()}
      aria-label="Menú de administración"
    >
      <div className={styles.topGroup}>
        <div className={styles.mobileHeaderRow}>
          <div className={styles.profileSection}>
            <div className={styles.avatarCircle}>
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={`Foto de ${resolvedName}`}
                  className={styles.avatarImage}
                />
              ) : (
                <User
                  className={styles.avatarIcon}
                  color="#ffffff"
                  aria-hidden="true"
                />
              )}
            </div>
            <div className={styles.profileText}>
              <p className={styles.greeting}>Hola, {resolvedName}</p>
              <p className={styles.roleLabel}>{roleLabel}</p>
            </div>
          </div>

          <button
            type="button"
            className={styles.mobileMenuToggle}
            onClick={toggleMobileMenu}
            aria-expanded={isMobileMenuOpen}
            aria-label={
              isMobileMenuOpen
                ? 'Cerrar menú de administración'
                : 'Abrir menú de administración'
            }
          >
            {isMobileMenuOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>

        <nav
          className={`${styles.navList} ${isMobileMenuOpen ? styles.navListOpen : ''}`.trim()}
        >
          {navOptions.map((option) => (
            <NavLink
              key={option.to}
              to={option.to}
              title={option.label}
              aria-label={option.label}
              onClick={closeMobileMenu}
              className={({ isActive }) =>
                `${styles.navItem} ${isActive ? styles.navItemActive : ''}`.trim()
              }
            >
              <span className={styles.iconWrapper} aria-hidden="true">
                <img
                  src={option.iconSrc}
                  alt=""
                  className={styles.iconImage}
                />
              </span>
              <span className={styles.navLabel}>{option.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div
        className={`${styles.bottomGroup} ${isMobileMenuOpen ? styles.bottomGroupOpen : ''}`.trim()}
      >
        <div className={styles.logoutSection}>
          <button
            type="button"
            onClick={() => {
              closeMobileMenu();
              onLogout?.();
            }}
            title="Cerrar sesión"
            aria-label="Cerrar sesión de administrador"
            className={styles.navItem}
          >
            <span className={styles.iconWrapper} aria-hidden="true">
              <img
                src={logoCerrarSesion}
                alt=""
                className={styles.iconImage}
              />
            </span>
            <span className={styles.navLabel}>Cerrar sesión</span>
          </button>
        </div>
      </div>

      <img
        src={logoTequio}
        alt=""
        aria-hidden="true"
        className={styles.bottomWatermark}
      />
    </aside>
  );
};

export default AdminSidebar;