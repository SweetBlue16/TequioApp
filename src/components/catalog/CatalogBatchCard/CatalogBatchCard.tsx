import React from 'react';
import { MapPin } from 'lucide-react';
import { BatchProgressBar } from '@/components/common/BatchProgressBar';
import type { PublicCatalogBatch } from '@/types/batch/Batch';
import styles from './CatalogBatchCard.module.css';

interface CatalogBatchCardProps {
  readonly batch: PublicCatalogBatch;
  readonly onReserveClick: (batchId: number) => void;
}

/**
 * Public catalog card displaying an active community batch with progress bar and reserve CTA.
 */
export const CatalogBatchCard: React.FC<CatalogBatchCardProps> = ({
  batch,
  onReserveClick,
}) => {
  const formattedPrice =
    batch.minPackagePrice !== null
      ? `$${batch.minPackagePrice.toLocaleString('es-MX')}`
      : 'Ver paquetes';

  const locationLabel = [batch.deliveryPointName, batch.deliveryPointCity]
    .filter(Boolean)
    .join(', ');

  return (
    <article className={styles.card}>
      <div className={styles.imageContainer}>
        {batch.baseProductImageUrl ? (
          <img
            src={batch.baseProductImageUrl}
            alt={batch.batchName}
            className={styles.image}
            loading="lazy"
          />
        ) : (
          <div className={styles.placeholderImage}>Sin fotografía</div>
        )}
      </div>

      <div className={styles.body}>
        <h2 className={styles.title}>{batch.batchName}</h2>

        {batch.description && (
          <p className={styles.description}>{batch.description}</p>
        )}

        <p className={styles.price}>
          {formattedPrice}{' '}
          {batch.measurementUnit && (
            <span className={styles.priceUnit}>/ {batch.measurementUnit}</span>
          )}
        </p>

        {locationLabel && (
          <div className={styles.locationRow}>
            <MapPin size={16} className={styles.pinIcon} aria-hidden="true" />
            <span>{locationLabel}</span>
          </div>
        )}

        <div className={styles.progressSection}>
          <span className={styles.progressLabel}>Barra de progreso</span>
          <BatchProgressBar
            percentage={batch.currentProgressPercentage}
            goalPercentage={batch.minimumGoalPercentage}
            goalMarkerPercentage={batch.minimumGoalPercentage}
            showLabel={false}
            size="sm"
            fullWidth
          />
        </div>

        <button
          type="button"
          className={styles.ctaButton}
          onClick={() => onReserveClick(batch.id)}
          aria-label={`Apartar paquetes del lote ${batch.batchName}`}
        >
          Apartar
        </button>
      </div>
    </article>
  );
};

export default CatalogBatchCard;