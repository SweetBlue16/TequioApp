import { DashboardPage } from '@/pages/dashboards/DashboardPage';
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProfilePage } from '@/pages/profile/ProfilePage';
import { Admin } from '@/pages/admin/Admin';
import { AdminWelcome } from '@/components/admin/AdminWelcome';
import { DeliveryPoints } from '@/pages/admin/DeliveryPoints';
import { AddDeliveryPoint } from '@/pages/admin/AddDeliveryPoint';
import { EditDeliveryPoint } from '@/pages/admin/EditDeliveryPoint';
import { ManageAdmins } from '@/pages/admin/ManageAdmins';
import { AddAdmin } from '@/pages/admin/AddAdmin';

/**
 * Dedicated sub-router for all administrator dashboard views.
 */
export const AdminRoutes: React.FC<Readonly<{ onLogoutNavigationError: () => void }>> = ({
  onLogoutNavigationError,
}) => {
  return (
    <Routes>
      <Route element={<Admin onLogoutNavigationError={onLogoutNavigationError} />}>
        <Route path="perfil" element={<ProfilePage />} />
        <Route path="estadisticas" element={<DashboardPage scope="admin" />} />
        <Route index element={<AdminWelcome />} />
        <Route path="puntos-entrega" element={<DeliveryPoints />} />
        <Route path="puntos-entrega/nuevo" element={<AddDeliveryPoint />} />
        <Route path="puntos-entrega/edicion/:id" element={<EditDeliveryPoint />} />
        <Route path="administradores" element={<ManageAdmins />} />
        <Route path="administradores/nuevo" element={<AddAdmin />} />

        <Route path="*" element={<Navigate to="" replace />} />
      </Route>
    </Routes>
  );
};

export default AdminRoutes;
