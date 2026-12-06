import React, { useState } from 'react';
import { Toast } from '@/components/common/Toast';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Login } from '@/pages/auth/Login';
import { Register } from '@/pages/auth/Register';
import { VerifyAccount } from '@/pages/auth/VerifyAccount';
import { RecoverAccount } from '@/pages/auth/RecoverAccount';
import { useSession } from '@/contexts/AuthContext';
import { ProtectedRoutes } from './ProtectedRoutes';
import { ProfilePage } from '@/pages/profile/ProfilePage';
import { MyProducts } from '@/pages/MyProducts';
import { ProducerRoutes } from './ProducerRoutes';
import { AdminRoutes } from './AdminRoutes';
import { Catalog } from '@/pages/catalog/Catalog';
import { BatchDetail } from '@/pages/catalog/BatchDetail';
import { BatchCheckout } from '@/pages/catalog/BatchCheckout';
import { MyPurchases } from '@/pages/buyer/MyPurchases';
import { ROUTES } from '@/constants/routes';

function ProfileEntry() {
  const { session } = useSession();
  if (session?.roleId === 3 || session?.roleId === 4) {
    return <Navigate to={ROUTES.ADMIN.PROFILE} replace />;
  }
  return <ProfilePage />;
}

export const AppRouter: React.FC = () => {
  const [logoutNavigationFailed, setLogoutNavigationFailed] = useState(false);

  return (
    <>
      {logoutNavigationFailed && (
        <Toast
          message="Cerraste sesión, pero no pudimos abrir la página de acceso."
          variant="error"
          onClose={() => setLogoutNavigationFailed(false)}
        />
      )}
      <Routes>
        <Route
          path="/"
          element={
            <div
              style={{
                maxWidth: '1200px',
                margin: '40px auto',
                padding: '0 20px',
                textAlign: 'center',
              }}
            >
              <h1>Bienvenido a Tequio</h1>
              <p style={{ marginTop: '12px', color: 'var(--color-ash-brown)' }}>
                Mercado comunitario de café, miel y cosechas locales de la región.
              </p>
            </div>
          }
        />
        <Route path={ROUTES.PUBLIC.CATALOG} element={<Catalog />} />
        <Route path={ROUTES.PUBLIC.BATCH_DETAIL} element={<BatchDetail />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Register />} />
        <Route path="/verificar" element={<VerifyAccount />} />
        <Route path="/recuperar" element={<RecoverAccount />} />
        <Route element={<ProtectedRoutes />}>
          <Route path="/perfil" element={<ProfileEntry />} />
          <Route path={ROUTES.PUBLIC.BATCH_CHECKOUT} element={<BatchCheckout />} />
          <Route path={ROUTES.BUYER.MY_PURCHASES} element={<MyPurchases />} />
        </Route>
        <Route element={<ProtectedRoutes requiredRoleId={2} />}>
          <Route path="/mis-productos" element={<MyProducts />} />
        </Route>

        {/*Panel de Vendedor */}
        <Route path="/panel-vendedor/*" element={<ProducerRoutes />} />

        {/* Panel de Administrador y Administrador Maestro */}
        <Route element={<ProtectedRoutes requiredRoleId={[3, 4]} />}>
          <Route
            path="/admin/*"
            element={
              <AdminRoutes onLogoutNavigationError={() => setLogoutNavigationFailed(true)} />
            }
          />
          <Route path="/adminMaestro/*" element={<Navigate to="/admin" replace />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
};

export default AppRouter;