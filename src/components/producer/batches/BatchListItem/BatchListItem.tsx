import React from 'react';
import { Star, X, Package } from 'lucide-react';
import { BatchProgressBar } from '@/components/common/BatchProgressBar';
import { buildGoogleMapsSearchUrl } from '@/utils/deliveryPointGeocoding';
import mapsIcon from '@/assets/icons/common/icon_maps.png';
import type { ProducerBatch } from '@/types/batch/Batch';
import styles from './BatchListItem.module.css';

export interface BatchListItemProps {
  /** Batch domain entity to render. */
  readonly batch: ProducerBatch;
  /** Distinguishes active batch rows from historical batch rows. */
  readonly variant: 'active' | 'past';
  /** Triggered when the producer clicks anywhere on the row to inspect the batch detail view. */
  readonly onSelectBatch: (batchId: number) => void;
  /** Triggered when the producer clicks "Editar" on an active batch. */
  readonly onEditBatch?: (batchId: number) => void;
  /** Triggered when the producer clicks "Eliminar" on an active batch. */
  readonly onDeleteBatch?: (batch: ProducerBatch) => void;
}

/**
 * Renders a single responsive batch row supporting both active and past batch tables.
 */
export const BatchListItem: React.FC<BatchListItemProps> = ({
  batch,
  variant,
  onSelectBatch,
  onEditBatch,
  onDeleteBatch,
}) => {
  const mapsUrl = buildGoogleMapsSearchUrl(
    batch.deliveryPoint.latitude,
    batch.deliveryPoint.longitude
  );

  const handleRowKeyDown = (event: React.KeyboardEvent<HTMLElement>): void => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelectBatch(batch.id);
    }
  };

  const handleEditClick = (event: React.MouseEvent<HTMLButtonElement>): void => {
    event.stopPropagation();
    onEditBatch?.(batch.id);
  };

  const handleDeleteClick = (event: React.MouseEvent<HTMLButtonElement>): void => {
    event.stopPropagation();
    onDeleteBatch?.(batch);
  };

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onSelectBatch(batch.id)}
      onKeyDown={handleRowKeyDown}
      className={`${styles.itemRow} ${variant === 'past' ? styles.rowPast : styles.rowActive}`}
      aria-label={`Ver detalle del lote ${batch.batchName}`}
    >
      <div className={styles.productCell}>
        <div className={styles.thumbnailWrapper}>
          {batch.productImageUrl ? (
            <img
              src={batch.productImageUrl}
              alt={batch.batchName}
              className={styles.thumbnail}
              loading="lazy"
            />
          ) : (
            <div className={styles.placeholderThumbnail} aria-hidden="true">
              <Package size={24} />
            </div>
          )}
        </div>

        <div className={styles.infoColumn}>
          <h3 className={styles.batchName}>{batch.batchName}</h3>

          <BatchProgressBar
            percentage={batch.currentProgressPercentage}
            goalPercentage={batch.minimumGoalPercentage}
            goalMarkerPercentage={batch.minimumGoalPercentage}
            showLabel
            size="sm"
          />
        </div>
      </div>

      <div className={styles.metaCell}>
        <span className={styles.mobileLabel}>Meta mínima:</span>
        <span className={styles.cellValue}>
          {batch.minimumGoalPercentage}% ({batch.minimumGoalPackages} paq.)
        </span>
      </div>

      {variant === 'past' && (
        <div className={styles.metaCell}>
          <span className={styles.mobileLabel}>Fecha inicio:</span>
          <span className={styles.cellValue}>{batch.startDate}</span>
        </div>
      )}

      <div className={styles.metaCell}>
        <span className={styles.mobileLabel}>
          {variant === 'past' ? 'Fecha fin:' : 'Fecha límite:'}
        </span>
        <span className={styles.cellValue}>{batch.deadline}</span>
      </div>

      <div className={styles.locationCell}>
        <span className={styles.mobileLabel}>Punto de entrega:</span>
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => event.stopPropagation()}
          className={styles.mapsButton}
          title={`Abrir ${batch.deliveryPoint.name} en Google Maps`}
          aria-label={`Abrir ${batch.deliveryPoint.name} en Google Maps`}
        >
          <img src={mapsIcon} alt="" aria-hidden="true" className={styles.mapsIcon} />
        </a>
      </div>

      {variant === 'active' ? (
        <div className={styles.actionsCell}>
          <button
            type="button"
            onClick={handleEditClick}
            className={`${styles.actionButton} ${styles.editButton}`}
            aria-label={`Editar ${batch.batchName}`}
          >
            Editar
          </button>
          <button
            type="button"
            onClick={handleDeleteClick}
            className={`${styles.actionButton} ${styles.deleteButton}`}
            aria-label={`Eliminar ${batch.batchName}`}
          >
            Eliminar
          </button>
        </div>
      ) : (
        <div className={styles.outcomeCell}>
          <span className={styles.mobileLabel}>Objetivo alcanzado:</span>
          {batch.goalReached ? (
            <span
              className={`${styles.outcomeBadge} ${styles.outcomeSuccess}`}
              title="Objetivo mínimo alcanzado"
              aria-label="Objetivo mínimo alcanzado"
            >
              <Star size={20} strokeWidth={2.5} className={styles.goalStar} aria-hidden="true" />
            </span>
          ) : (
            <span
              className={`${styles.outcomeBadge} ${styles.outcomeFailed}`}
              title="Objetivo mínimo no alcanzado"
              aria-label="Objetivo mínimo no alcanzado"
            >
              <X size={20} strokeWidth={2.8} className={styles.goalFailed} aria-hidden="true" />
            </span>
          )}
        </div>
      )}
    </article>
  );
};

export default BatchListItem;