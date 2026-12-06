import React from 'react';
import { PackageCheck } from 'lucide-react';
import styles from './DeliveryProgressBanner.module.css';

export interface DeliveryProgressBannerProps {
  /** Number of paid orders already physically handed over. */
  readonly deliveredOrders: number;
  /** Total number of paid orders belonging to this batch. */
  readonly totalPaidOrders: number;
}

/**
 * Displays physical handover completion progress ("Llevas X de Y pedidos entregados").
 */
export const DeliveryProgressBanner: React.FC<DeliveryProgressBannerProps> = ({
  deliveredOrders,
  totalPaidOrders,
}) => {
  const safeTotal = Math.max(0, totalPaidOrders);
  const safeDelivered = Math.min(safeTotal, Math.max(0, deliveredOrders));
  const percentage =
    safeTotal > 0 ? Math.round((safeDelivered / safeTotal) * 100) : 0;

  return (
    <section
      className={styles.banner}
      aria-label="Progreso de entregas físicas del lote"
    >
      <div className={styles.topRow}>
        <div className={styles.titleGroup}>
          <span className={styles.iconBadge} aria-hidden="true">
            <PackageCheck size={22} />
          </span>
          <p className={styles.headline}>
            Llevas <strong>{safeDelivered}</strong> de{' '}
            <strong>{safeTotal}</strong> pedidos entregados
          </p>
        </div>

        <span className={styles.percentageBadge}>{percentage}%</span>
      </div>

      <div
        className={styles.track}
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Entregas completadas: ${safeDelivered} de ${safeTotal}`}
      >
        <div
          className={styles.fill}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </section>
  );
};

export default DeliveryProgressBanner;