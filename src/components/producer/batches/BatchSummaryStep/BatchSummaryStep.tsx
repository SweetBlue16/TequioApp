import React, { useState } from 'react';
import { Package } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { MapboxPicker } from '@/components/common/MapboxPicker';
import mapsIcon from '@/assets/icons/common/icon_maps.png';
import type { DeliveryPoint } from '@/types/deliveryPoint/DeliveryPoint';
import type { ProductItemResponse } from '@/types/product/Product';
import type { CreateBatchPackagePayload } from '@/types/batch/Batch';
import type { BatchCampaignDraft } from '@/components/producer/batches/BatchInfoStep';
import styles from './BatchSummaryStep.module.css';

export interface BatchSummaryStepProps {
  /** Selected base product entity. */
  readonly product: ProductItemResponse;
  /** Campaign metadata from Step 2. */
  readonly campaign: BatchCampaignDraft;
  /** Configured closed packages from Step 3. */
  readonly packages: readonly CreateBatchPackagePayload[];
  /** Active authorized delivery points available for selection. */
  readonly deliveryPoints: readonly DeliveryPoint[];
  /** Indicates whether delivery points are still loading. */
  readonly isLoadingPoints: boolean;
  /** Currently selected delivery point ID. */
  readonly selectedDeliveryPointId: number | null;
  /** Updates selected delivery point ID in parent wizard. */
  readonly onSelectDeliveryPoint: (deliveryPointId: number) => void;
  /** Disables submit button while persisting batch. */
  readonly isSubmitting: boolean;
  /** Returns to Step 3 (packages). */
  readonly onBack: () => void;
  /** Triggers final batch publication. */
  readonly onSubmit: () => void;
}

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

const formatReadableDeadline = (isoLocal: string): string => {
  const parsed = new Date(isoLocal);
  if (Number.isNaN(parsed.getTime())) {
    return isoLocal;
  }
  return parsed.toLocaleString('es-MX', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * Step 4 of batch creation: selects an authorized delivery point 
 * and renders the complete confirmation summary before publishing.
 */
export const BatchSummaryStep: React.FC<BatchSummaryStepProps> = ({
  product,
  campaign,
  packages,
  deliveryPoints,
  isLoadingPoints,
  selectedDeliveryPointId,
  onSelectDeliveryPoint,
  isSubmitting,
  onBack,
  onSubmit,
}) => {
  const [selectionError, setSelectionError] = useState<string | null>(null);

  const selectedPoint =
    deliveryPoints.find((point) => point.id === selectedDeliveryPointId) ?? null;

  const totalCapacity = packages.reduce((sum, pkg) => sum + pkg.availableQuantity, 0);

  const handleConfirmSave = (): void => {
    if (!selectedPoint) {
      setSelectionError('Selecciona un punto de entrega autorizado para continuar.');
      return;
    }
    setSelectionError(null);
    onSubmit();
  };

  return (
    <section className={styles.stepSection} aria-labelledby="step-summary-heading">
      <div className={styles.stepHeader}>
        <h2 id="step-summary-heading" className={styles.stepTitle}>
          Punto de entrega y resumen
        </h2>
        <p className={styles.stepSubtitle}>
          Elige el punto físico autorizado donde entregarás los paquetes confirmados.
        </p>
      </div>

      <Card className={styles.cardContainer}>
        <div className={styles.selectorGroup}>
          <label htmlFor="delivery-point-select" className={styles.fieldLabel}>
            Punto de entrega autorizado*
          </label>

          <div className={styles.selectRow}>
            <select
              id="delivery-point-select"
              className={styles.selectInput}
              disabled={isLoadingPoints}
              value={selectedDeliveryPointId ?? ''}
              onChange={(event) => {
                setSelectionError(null);
                onSelectDeliveryPoint(Number(event.target.value));
              }}
            >
              <option value="" disabled>
                {isLoadingPoints
                  ? 'Cargando puntos de entrega...'
                  : 'Selecciona un punto de entrega'}
              </option>
              {deliveryPoints.map((point) => (
                <option key={point.id} value={point.id}>
                  {point.name} — {point.city}
                </option>
              ))}
            </select>

            <span className={styles.mapsBadge} aria-hidden="true">
              <img src={mapsIcon} alt="" className={styles.mapsIcon} />
            </span>
          </div>

          {selectionError && (
            <p role="alert" className={styles.errorText}>
              {selectionError}
            </p>
          )}
        </div>

        {selectedPoint && (
          <div className={styles.locationPreview}>
            <div className={styles.locationDetails}>
              <strong>{selectedPoint.name}</strong>
              <span>
                {selectedPoint.street} #{selectedPoint.number}, Col. {selectedPoint.neighborhood},{' '}
                {selectedPoint.city} • Horario: {selectedPoint.businessHours}
              </span>
            </div>

            <MapboxPicker
              coordinates={{
                latitude: selectedPoint.latitude,
                longitude: selectedPoint.longitude,
              }}
              interactive={false}
            />
          </div>
        )}

        <div className={styles.summaryBlock}>
          <h3 className={styles.summaryHeading}>Resumen del lote</h3>

          <div className={styles.summaryCard}>
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                className={styles.productThumb}
              />
            ) : (
              <div className={styles.placeholderThumb} aria-hidden="true">
                <Package size={32} />
              </div>
            )}

            <div className={styles.summaryContent}>
              <h4 className={styles.summaryTitle}>
                {campaign.batchName} — {product.name}
              </h4>

              <ul className={styles.summaryList}>
                <li>
                  <strong>Meta colectiva mínima:</strong> {campaign.minimumGoal} paquetes
                </li>
                <li>
                  <strong>Capacidad máxima disponible:</strong> {totalCapacity} paquetes
                </li>
                <li>
                  <strong>Fecha límite:</strong> {formatReadableDeadline(campaign.deadline)}
                </li>
                <li>
                  <strong>Presentaciones:</strong>{' '}
                  {packages
                    .map(
                      (pkg) =>
                        `${pkg.packageName} (${formatCurrency(pkg.price)} MXN • ${pkg.availableQuantity} disp.)`
                    )
                    .join(' | ')}
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className={styles.actionsRow}>
          <Button
            type="button"
            variant="primary"
            onClick={handleConfirmSave}
            isLoading={isSubmitting}
            className={styles.actionButton}
          >
            Guardar
          </Button>
          <Button
            type="button"
            variant="terracotta"
            onClick={onBack}
            disabled={isSubmitting}
            className={styles.actionButton}
          >
            Cancelar
          </Button>
        </div>
      </Card>
    </section>
  );
};

export default BatchSummaryStep;