import React, { useEffect, useRef, useState } from 'react';
import { PRODUCT_CATEGORIES_TREE } from '@/constants/categories';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { ColorBar } from '@/components/common/ColorBar';
import { NavTextButton } from '@/components/common/NavTextButton';
import { Avatar } from '@/components/common/Avatar';
import { useSession } from '@/contexts/AuthContext';
import { ROUTES } from '@/constants/routes';
import tequioLogo from '@/assets/images/tequioLogoTexto.png';
import { Toast } from '@/components/common/Toast';
import styles from './Navbar.module.css';

export const Navbar: React.FC = () => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleCategoriesMouseEnter = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setIsCategoriesOpen(true);
  };

  const handleCategoriesMouseLeave = () => {
    closeTimerRef.current = setTimeout(() => {
      setIsCategoriesOpen(false);
    }, 150);
  };

  const closeCategoriesMenu = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setIsCategoriesOpen(false);
  };

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const { session, profile, logout } = useSession();
  const navigate = useNavigate();
  const [navigationError, setNavigationError] = useState(false);

  const userName = profile?.firstName || 'Mi cuenta';

  const toggleMobile = () => setIsMobileOpen((prev) => !prev);
  const closeMobile = () => setIsMobileOpen(false);

  const handleLogout = async () => {
    closeMobile();
    closeCategoriesMenu();
    logout();
    try {
      await navigate(ROUTES.PUBLIC.HOME, { replace: true });
    } catch (error) {
      console.error('Could not navigate after signing out.', error);
      setNavigationError(true);
    }
  };

  return (
    <header className={styles.header}>
      <ColorBar height={6} />
      {navigationError && (
        <Toast
          message="Cerraste sesión, pero no pudimos abrir el inicio."
          variant="error"
          onClose={() => setNavigationError(false)}
        />
      )}

      <div className={styles.container}>
        <Link
          to="/"
          className={styles.brand}
          onClick={closeMobile}
          aria-label="Ir al inicio de Tequio"
        >
          <img src={tequioLogo} alt="Logotipo de Tequio" className={styles.logoImage} />
        </Link>

        <div className={styles.navSection}>
          <nav className={styles.navLinks} aria-label="Navegación principal">
            <div
              className={styles.categoriesWrapper}
              onMouseEnter={handleCategoriesMouseEnter}
              onMouseLeave={handleCategoriesMouseLeave}
              onFocus={handleCategoriesMouseEnter}
              onBlur={event => {
                if (!event.currentTarget.contains(event.relatedTarget)) closeCategoriesMenu();
              }}
              onKeyDown={event => {
                if (event.key === 'Escape' && isCategoriesOpen) {
                  event.currentTarget.querySelector('a')?.focus();
                  closeCategoriesMenu();
                }
              }}
            >
              <NavTextButton
                label="Categorías"
                to={ROUTES.PUBLIC.CATALOG}
                onClick={closeCategoriesMenu}
              />

              {isCategoriesOpen && (
                <div
                  className={styles.categoriesDropdown}
                  role="region"
                  aria-label="Lista rápida de categorías"
                >
                  <div className={styles.dropdownHeader}>
                    <span className={styles.dropdownTitle}>Categorías</span>
                  </div>

                  <ul className={styles.categoryList}>
                    {PRODUCT_CATEGORIES_TREE.map((category) => (
                      <li key={category.id}>
                        <Link
                          to={`${ROUTES.PUBLIC.CATALOG}?categoria=${category.slug}`}
                          className={styles.categoryItem}
                          onClick={closeCategoriesMenu}
                        >
                          <span className={styles.categoryIconWrapper} aria-hidden="true">
                            <img
                              src={category.iconSrc}
                              alt=""
                              className={styles.categoryIcon}
                            />
                          </span>
                          <span className={styles.categoryLabel}>{category.label}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {session && (
              <>
                <NavTextButton label="Mis compras" to={ROUTES.BUYER.MY_PURCHASES} />
                <NavTextButton label="Panel de vendedor" to={ROUTES.PRODUCER.ROOT} />
              </>
            )}
            {session?.roleId === 3 && (
              <NavTextButton label="Panel de administración" to={ROUTES.ADMIN.ROOT} />
            )}
            {!session && (
              <>
                <NavTextButton label="Iniciar sesión" to="/login" />
                <NavTextButton label="Registrarse" to="/registro" />
              </>
            )}
          </nav>

          {session && (
            <>
              <Link to="/perfil" className={styles.userProfile} onClick={closeMobile}>
                <div className={styles.avatarWrapper}>
                  <Avatar
                    key={profile?.profilePictureUrl ?? 'no-photo'}
                    src={profile?.profilePictureUrl}
                    altName={userName}
                  />
                </div>
                <span className={styles.userName}>Hola, {userName}</span>
              </Link>

              <button type="button" className={styles.logoutButton} onClick={handleLogout}>
                Salir
              </button>
            </>
          )}

          <button
            type="button"
            className={styles.mobileToggle}
            aria-label={isMobileOpen ? 'Cerrar menú' : 'Abrir menú de navegación'}
            aria-expanded={isMobileOpen}
            onClick={toggleMobile}
          >
            {isMobileOpen ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>
      </div>

      {isMobileOpen && (
        <nav className={styles.mobileDrawer} aria-label="Menú móvil">
          <NavTextButton label="Categorías" to={ROUTES.PUBLIC.CATALOG} onClick={closeMobile} />
          {session ? (
            <>
              <NavTextButton
                label="Panel de vendedor"
                to={ROUTES.PRODUCER.ROOT}
                onClick={closeMobile}
              />
              <NavTextButton
                label="Mis compras"
                to={ROUTES.BUYER.MY_PURCHASES}
                onClick={closeMobile}
              />
              {session.roleId === 3 && (
                <NavTextButton
                  label="Panel de administración"
                  to={ROUTES.ADMIN.ROOT}
                  onClick={closeMobile}
                />
              )}
              <NavTextButton label="Mi perfil" to="/perfil" onClick={closeMobile} />
              <button
                type="button"
                className={styles.logoutButton}
                onClick={handleLogout}
                style={{ textAlign: 'left', padding: '0.75rem 1rem' }}
              >
                Cerrar sesión
              </button>
            </>
          ) : (
            <>
              <NavTextButton label="Iniciar sesión" to="/login" onClick={closeMobile} />
              <NavTextButton label="Registrarse" to="/registro" onClick={closeMobile} />
            </>
          )}
        </nav>
      )}
    </header>
  );
};

export default Navbar;
