import React, { useState } from 'react';
import { ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react';
import type { ConfirmedBatchDeliveryItem } from '@/types/order/Order';
import styles from './ConfirmedDeliveriesTable.module.css';

export interface ConfirmedDeliveriesTableProps {
  /** Paginated slice of confirmed physical deliveries to render. */
  readonly items: readonly ConfirmedBatchDeliveryItem[];
}

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

/**
 * Renders confirmed physical deliveries with expandable package breakdown rows.
 */
export const ConfirmedDeliveriesTable: React.FC<ConfirmedDeliveriesTableProps> = ({
  items,
}) => {
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);

  const toggleExpand = (orderId: number): void => {
    setExpandedOrderId((prev) => (prev === orderId ? null : orderId));
  };

  if (items.length === 0) {
    return (
      <div className={styles.emptyState}>
        <p>Aún no has validado entregas físicas para este lote.</p>
      </div>
    );
  }

  return (
    <div className={styles.tableWrapper}>
      <div className={styles.tableHeader} aria-hidden="true">
        <span>Folio</span>
        <span>Comprador</span>
        <span>Paquetes</span>
        <span>Total pagado</span>
        <span>Fecha entrega</span>
      </div>

      {items.map((item) => {
        const isExpanded = expandedOrderId === item.orderId;
        const totalPackagesCount = item.packages.reduce(
          (sum, pkg) => sum + pkg.quantity,
          0
        );

        return (
          <article key={item.orderId} className={styles.rowCard}>
            <div className={styles.mainRow}>
              <div className={styles.cell}>
                <span className={styles.mobileLabel}>Orden:</span>
                <span className={styles.folioBadge}>
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>#{item.orderId}</span>
                </span>
              </div>

              <div className={styles.cell}>
                <span className={styles.mobileLabel}>Comprador:</span>
                <strong className={styles.buyerName}>{item.buyerFullName}</strong>
              </div>

              <div className={styles.cell}>
                <span className={styles.mobileLabel}>Paquetes:</span>
                <button
                  type="button"
                  className={styles.expandButton}
                  onClick={() => toggleExpand(item.orderId)}
                  aria-expanded={isExpanded}
                >
                  <span>
                    {totalPackagesCount}{' '}
                    {totalPackagesCount === 1 ? 'paquete' : 'paquetes'}
                  </span>
                  {isExpanded ? (
                    <ChevronUp size={16} aria-hidden="true" />
                  ) : (
                    <ChevronDown size={16} aria-hidden="true" />
                  )}
                </button>
              </div>

              <div className={styles.cell}>
                <span className={styles.mobileLabel}>Total:</span>
                <span className={styles.amountText}>
                  {formatCurrency(item.totalPaid)}
                </span>
              </div>

              <div className={styles.cell}>
                <span className={styles.mobileLabel}>Entregado:</span>
                <span className={styles.dateText}>
                  {item.formattedValidationDate}
                </span>
              </div>
            </div>

            {isExpanded && item.packages.length > 0 && (
              <div className={styles.packagesDrawer}>
                <ul className={styles.packagesList}>
                  {item.packages.map((pkg, index) => (
                    <li
                      key={`${item.orderId}-${pkg.packageName}-${index}`}
                      className={styles.packageLine}
                    >
                      <span>
                        <strong>{pkg.quantity}x</strong> {pkg.packageName}
                      </span>
                      <span>{formatCurrency(pkg.subtotal)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
};

export default ConfirmedDeliveriesTable;