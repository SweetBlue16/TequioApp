import { DashboardPage } from '@/pages/dashboards/DashboardPage';
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Producer } from '@/pages/producer/Producer';
import { ProducerWelcome } from '@/components/producer/ProducerWelcome';
import { Products } from '@/pages/producer/Products';
import { AddProduct } from '@/pages/producer/AddProduct';
import { Batches } from '@/pages/producer/Batches';
import { BatchDetail } from '@/pages/producer/BatchDetail';
import { AddBatch } from '@/pages/producer/AddBatch';
import { EditBatch } from '@/pages/producer/EditBatch';
import { ValidateDeliveries } from '@/pages/producer/ValidateDeliveries';
import { BatchDeliveryValidation } from '@/pages/producer/BatchDeliveryValidation';

export const ProducerRoutes: React.FC = () => {
  return (
    <Routes>
      <Route element={<Producer />}>
        <Route path="estadisticas" element={<DashboardPage scope="producer" />} />
        <Route index element={<ProducerWelcome />} />
        <Route path="productos" element={<Products />} />
        <Route path="productos/nuevo" element={<AddProduct />} />
        <Route path="lotes" element={<Batches />} />
        <Route path="lotes/nuevo" element={<AddBatch />} />
        <Route path="lotes/edicion/:id" element={<EditBatch />} />
        <Route path="lotes/:id" element={<BatchDetail />} />
        <Route path="validar-entrega" element={<ValidateDeliveries />} />
        <Route path="validar-entrega/:id" element={<BatchDeliveryValidation />} />
        <Route path="*" element={<Navigate to="" replace />} />
      </Route>
    </Routes>
  );
};

export default ProducerRoutes;
