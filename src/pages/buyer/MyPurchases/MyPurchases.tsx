import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Printer, Receipt, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Toast } from '@/components/common/Toast';
import { OrderReceiptCard } from '@/components/orders/OrderReceiptCard/OrderReceiptCard';
import { ROUTES } from '@/constants/routes';
import { useSession } from '@/contexts/AuthContext';
import { orderService } from '@/services/orders/OrderService';
import type { BuyerOrderReceipt } from '@/types/order/Order';
import styles from './MyPurchases.module.css';

type DeliveryFilter = 'all' | 'pending' | 'delivered';

const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

/**
 * Displays the authenticated buyer's purchase history and interactive digital receipts.
 */
export const MyPurchases: React.FC = () => {
  const navigate = useNavigate();
  const { profile } = useSession();

  const [orders, setOrders] = useState<readonly BuyerOrderReceipt[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasError, setHasError] = useState<boolean>(false);
  const [attempt, setAttempt] = useState<number>(0);
  const [filter, setFilter] = useState<DeliveryFilter>('all');
  const [downloadError, setDownloadError] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<BuyerOrderReceipt | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadOrders = async (): Promise<void> => {
      try {
        const result = await orderService.getMyOrders();
        if (isMounted) {
          setOrders(result);
        }
      } catch (error) {
        console.error('Could not load buyer purchase history.', error);
        if (isMounted) {
          setHasError(true);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadOrders();
    return () => {
      isMounted = false;
    };
  }, [attempt]);

  const filteredOrders = useMemo(() => {
    if (filter === 'pending') {
      return orders.filter((o) => o.deliveryStatus.trim().toLowerCase() !== 'delivered');
    }
    if (filter === 'delivered') {
      return orders.filter((o) => o.deliveryStatus.trim().toLowerCase() === 'delivered');
    }
    return orders;
  }, [orders, filter]);

  const buyerFullName = profile
    ? `${profile.firstName} ${profile.paternalLastName}`.trim()
    : undefined;

  const handleRetry = (): void => {
    setHasError(false);
    setIsLoading(true);
    setAttempt((prev) => prev + 1);
  };

  async function downloadReceipt(order: BuyerOrderReceipt) {
    setDownloadError(false);
    setDownloading(true);
    try {
      await orderService.downloadReceipt(order.orderId);
    } catch {
      setDownloadError(true);
    } finally {
      setDownloading(false);
    }
  }

  if (selectedOrder) {
    return (
      <main className={styles.pageContainer}>
        <div className={styles.receiptDetailHeader}>
          <button
            type="button"
            className={styles.backButton}
            onClick={() => setSelectedOrder(null)}
            aria-label="Volver al listado de mis compras"
          >
            <ArrowLeft size={22} strokeWidth={2.5} aria-hidden="true" />
            <span>Mis compras</span>
          </button>

          {selectedOrder.receiptAvailable && <Button variant="outline" disabled={downloading} onClick={() => downloadReceipt(selectedOrder)}>
            <Printer size={18} aria-hidden="true" />
            <span>Descargar comprobante PDF</span>
          </Button>}
          {downloadError && <Toast variant="error" message="No pudimos descargar el comprobante." />}
        </div>

        <OrderReceiptCard receipt={selectedOrder} buyerName={buyerFullName} />
      </main>
    );
  }

  return (
    <main className={styles.pageContainer}>
      <header className={styles.header}>
        <h1 className={styles.title}>Mis compras</h1>
        <p className={styles.subtitle}>
          Consulta tus apartados confirmados y muestra tu código único al recoger tu pedido.
        </p>
      </header>

      <div className={styles.filterBar} role="group" aria-label="Filtrar compras por estado">
        <button
          type="button"
          className={`${styles.filterPill} ${filter === 'all' ? styles.filterPillActive : ''}`}
          onClick={() => setFilter('all')}
        >
          Todas ({orders.length})
        </button>
        <button
          type="button"
          className={`${styles.filterPill} ${filter === 'pending' ? styles.filterPillActive : ''}`}
          onClick={() => setFilter('pending')}
        >
          Pendientes de entrega
        </button>
        <button
          type="button"
          className={`${styles.filterPill} ${filter === 'delivered' ? styles.filterPillActive : ''}`}
          onClick={() => setFilter('delivered')}
        >
          Entregadas
        </button>
      </div>

      {isLoading && (
        <div className={styles.emptyBox}>
          <output>Cargando historial de compras…</output>
        </div>
      )}

      {!isLoading && hasError && (
        <div className={styles.emptyBox}>
          <Toast message="No pudimos cargar tu historial de compras." variant="error" />
          <Button onClick={handleRetry}>Reintentar</Button>
        </div>
      )}

      {!isLoading && !hasError && filteredOrders.length === 0 && (
        <div className={styles.emptyBox}>
          <ShoppingBag size={40} color="var(--color-ash-brown, #63584f)" aria-hidden="true" />
          <p className={styles.subtitle}>
            Aún no tienes apartados registrados en esta sección.
          </p>
          <Button onClick={() => navigate(ROUTES.PUBLIC.CATALOG)}>
            Explorar catálogo
          </Button>
        </div>
      )}

      {!isLoading && !hasError && filteredOrders.length > 0 && (
        <ul className={styles.ordersGrid} aria-label="Listado de órdenes realizadas">
          {filteredOrders.map((order) => {
            const isDelivered = order.deliveryStatus.trim().toLowerCase() === 'delivered';
            return (
              <li key={order.orderId} className={styles.orderSummaryCard}>
                <div className={styles.orderMainInfo}>
                  <div className={styles.folioRow}>
                    <span className={styles.folioTag}>{order.orderFolio}</span>
                    <span
                      className={`${styles.statusBadge} ${isDelivered ? styles.statusBadgeDelivered : ''}`}
                    >
                      {isDelivered ? 'Entregado' : 'Listo para recoger'}
                    </span>
                  </div>

                  <h2 className={styles.productTitle}>
                    {order.baseProductName} — {order.batchName}
                  </h2>

                  <p className={styles.metaLine}>
                    <strong>Productor:</strong> {order.producerName} ·{' '}
                    <strong>Fecha:</strong> {order.formattedTransactionDate}
                  </p>
                  <p className={styles.metaLine}>
                    <strong>Punto de entrega:</strong> {order.deliveryPointName}
                  </p>
                </div>

                <div className={styles.orderRightSide}>
                  <span className={styles.totalAmount}>{formatCurrency(order.totalPaid)}</span>
                  <Button onClick={() => { setDownloadError(false); setSelectedOrder(order); }}>
                    <Receipt size={18} aria-hidden="true" />
                    <span>Ver comprobante</span>
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
};

export default MyPurchases;