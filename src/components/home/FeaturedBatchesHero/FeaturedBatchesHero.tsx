import React, { useState } from 'react';
import { CalendarClock, ChevronLeft, ChevronRight, MapPin, Package, UserCheck } from 'lucide-react';
import { BatchProgressBar } from '@/components/common/BatchProgressBar';
import { Button } from '@/components/common/Button';
import { PRODUCT_CATEGORIES_TREE } from '@/constants/categories';
import type { PublicCatalogBatch } from '@/types/batch/Batch';
import styles from './FeaturedBatchesHero.module.css';

interface FeaturedBatchesHeroProps {
  readonly batches: readonly PublicCatalogBatch[];
  readonly onSelectBatch: (batchId: number) => void;
  readonly onReserveBatch: (batchId: number) => void;
}

const resolveCategoryLabel = (categoryId: number, fallbackName?: string | null): string => {
  for (const parent of PRODUCT_CATEGORIES_TREE) {
    if (parent.id === categoryId) {
      return parent.label;
    }
    const subcategory = parent.subcategories.find((sub) => sub.id === categoryId);
    if (subcategory) {
      return subcategory.label;
    }
  }
  return fallbackName ?? '';
};

const formatBasePrice = (batch: PublicCatalogBatch): string => {
  if (batch.minPackagePrice === null || Number.isNaN(batch.minPackagePrice)) {
    return 'Ver paquetes disponibles';
  }
  const prefix = batch.packageCount > 1 ? 'Desde ' : '';
  return `${prefix}$${batch.minPackagePrice.toLocaleString('es-MX')}`;
};

const formatShortDeadline = (isoDate: string): string => {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return 'Cierre próximo';
  }
  return `Cierra ${parsed.toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
  })}`;
};

/**
 * Top carousel showcasing featured community batches with fixed height and rich batch metadata.
 */
export const FeaturedBatchesHero: React.FC<FeaturedBatchesHeroProps> = ({
  batches,
  onSelectBatch,
  onReserveBatch,
}) => {
  const [activeIndex, setActiveIndex] = useState<number>(0);

  if (batches.length === 0) {
    return null;
  }

  const safeIndex = activeIndex >= batches.length ? 0 : activeIndex;
  const currentBatch = batches[safeIndex];
  const hasMultiple = batches.length > 1;
  const categoryLabel = resolveCategoryLabel(currentBatch.categoryId, currentBatch.categoryName);

  const locationText = [currentBatch.deliveryPointName, currentBatch.deliveryPointCity]
    .filter(Boolean)
    .join(', ');

  const handlePrevious = (): void => {
    setActiveIndex((prev) => (prev === 0 ? batches.length - 1 : prev - 1));
  };

  const handleNext = (): void => {
    setActiveIndex((prev) => (prev === batches.length - 1 ? 0 : prev + 1));
  };

  return (
    <section
      className={styles.heroSection}
      aria-roledescription="carrusel"
      aria-label="Lotes destacados"
    >
      <article className={styles.slideCard}>
        {hasMultiple && (
          <button
            type="button"
            className={`${styles.navArrow} ${styles.prevArrow}`}
            onClick={handlePrevious}
            aria-label="Lote destacado anterior"
          >
            <ChevronLeft size={26} strokeWidth={2.6} aria-hidden="true" />
          </button>
        )}

        <div
          className={styles.imageColumn}
          role="button"
          tabIndex={0}
          aria-label={`Ver detalle de ${currentBatch.batchName}`}
          onClick={() => onSelectBatch(currentBatch.id)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              onSelectBatch(currentBatch.id);
            }
          }}
        >
          {currentBatch.baseProductImageUrl ? (
            <img
              src={currentBatch.baseProductImageUrl}
              alt={currentBatch.batchName}
              className={styles.heroImage}
            />
          ) : (
            <div className={styles.imagePlaceholder}>Sin fotografía</div>
          )}
        </div>

        <div className={styles.contentColumn}>
          <div className={styles.topRow}>
            <div className={styles.titleBlock}>
              {categoryLabel && (
                <span className={styles.categoryTag}>{categoryLabel}</span>
              )}

              <h2
                className={styles.batchTitle}
                onClick={() => onSelectBatch(currentBatch.id)}
              >
                {currentBatch.batchName}
              </h2>

              {currentBatch.description && (
                <p className={styles.description}>{currentBatch.description}</p>
              )}

              <p className={styles.price}>
                {formatBasePrice(currentBatch)}{' '}
                {currentBatch.measurementUnit && (
                  <span className={styles.priceUnit}>/ {currentBatch.measurementUnit}</span>
                )}
              </p>
            </div>

            {locationText && (
              <div className={styles.locationBadge}>
                <MapPin size={20} className={styles.pinIcon} aria-hidden="true" />
                <span>{locationText}</span>
              </div>
            )}
          </div>

          <div className={styles.metaChipsRow}>
            <span className={styles.metaChip}>
              <UserCheck size={15} className={styles.metaChipIcon} aria-hidden="true" />
              <span>Por {currentBatch.producerName}</span>
            </span>

            <span className={styles.metaChip}>
              <CalendarClock size={15} className={styles.metaChipIcon} aria-hidden="true" />
              <span>{formatShortDeadline(currentBatch.deadline)}</span>
            </span>

            <span className={styles.metaChip}>
              <Package size={15} className={styles.metaChipIcon} aria-hidden="true" />
              <span>
                {currentBatch.totalAvailableQuantity} disponibles
                {currentBatch.packageCount > 1
                  ? ` (${currentBatch.packageCount} presentaciones)`
                  : ''}
              </span>
            </span>
          </div>

          <div className={styles.bottomRow}>
            <div className={styles.progressWrapper}>
              <span className={styles.progressCaption}>
                Progreso hacia la meta mínima ({currentBatch.minimumGoalPercentage}%)
              </span>
              <BatchProgressBar
                percentage={currentBatch.currentProgressPercentage}
                goalPercentage={currentBatch.minimumGoalPercentage}
                goalMarkerPercentage={currentBatch.minimumGoalPercentage}
                showLabel
                size="md"
                fullWidth
              />
            </div>

            <Button
              type="button"
              variant="terracotta"
              className={styles.ctaButton}
              onClick={() => onReserveBatch(currentBatch.id)}
            >
              Apartar
            </Button>
          </div>
        </div>

        {hasMultiple && (
          <button
            type="button"
            className={`${styles.navArrow} ${styles.nextArrow}`}
            onClick={handleNext}
            aria-label="Siguiente lote destacado"
          >
            <ChevronRight size={26} strokeWidth={2.6} aria-hidden="true" />
          </button>
        )}
      </article>

      {hasMultiple && (
        <div className={styles.dotsBar} role="tablist" aria-label="Seleccionar lote destacado">
          {batches.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={idx === safeIndex}
              aria-label={`Mostrar ${item.batchName}`}
              className={`${styles.dot} ${idx === safeIndex ? styles.dotActive : ''}`}
              onClick={() => setActiveIndex(idx)}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default FeaturedBatchesHero;