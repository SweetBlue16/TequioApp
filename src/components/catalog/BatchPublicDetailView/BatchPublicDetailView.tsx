import React from 'react';
import { ArrowLeft, Clock, ExternalLink, MapPin, Package, User } from 'lucide-react';
import { ColorBar } from '@/components/common/ColorBar';
import { BatchProgressBar } from '@/components/common/BatchProgressBar';
import { MapboxPicker } from '@/components/common/MapboxPicker';
import { buildGoogleMapsSearchUrl } from '@/utils/deliveryPointGeocoding';
import type { ProducerBatch } from '@/types/batch/Batch';
import styles from './BatchPublicDetailView.module.css';

/**
 * Properties contract for the BatchPublicDetailView component.
 */
export interface BatchPublicDetailViewProps {
  /** Complete batch information to display */
  readonly batch: ProducerBatch;
  /** Callback triggered when the user navigates back */
  readonly onBack: () => void;
  /** Callback triggered when the user clicks the reserve button */
  readonly onReserve: () => void;
}

const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);

const computeRemainingTimeText = (deadlineIso?: string, fallbackFormatted?: string): string => {
  if (!deadlineIso) {
    return fallbackFormatted ?? 'Vigencia activa';
  }

  const trimmed = deadlineIso.trim();
  const hasZone = /([zZ]|[+-]\d{2}:\d{2})$/.test(trimmed);
  const targetMs = new Date(hasZone ? trimmed : `${trimmed}Z`).getTime();

  if (Number.isNaN(targetMs)) {
    return fallbackFormatted ?? 'Vigencia activa';
  }

  const diffMs = targetMs - Date.now();
  if (diffMs <= 0) {
    return 'Campaña cerrada';
  }

  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  return `${days} días, ${hours} horas, ${minutes} minutos`;
};

/**
 * Renders the public detail view of an active community batch for buyers.
 */
export const BatchPublicDetailView: React.FC<BatchPublicDetailViewProps> = ({
  batch,
  onBack,
  onReserve,
}) => {
  const lowestPrice =
    batch.packages.length > 0
      ? Math.min(...batch.packages.map((pkg) => pkg.unitPrice))
      : null;

  const hasAvailableStock = batch.packages.some((pkg) => pkg.availableQuantity > 0);
  const isReservable = batch.status === 'active' && hasAvailableStock;

  const remainingText = computeRemainingTimeText(batch.deadlineIso, batch.deadline);
  const mapsUrl = buildGoogleMapsSearchUrl(
    batch.deliveryPoint.latitude,
    batch.deliveryPoint.longitude
  );

  return (
    <section className={styles.wrapper} aria-labelledby="public-batch-title">
      <button
        type="button"
        className={styles.backButton}
        onClick={onBack}
        aria-label="Volver al catálogo"
      >
        <ArrowLeft size={24} strokeWidth={2.5} aria-hidden="true" />
        <span>Volver</span>
      </button>

      <article className={styles.card}>
        <ColorBar height={6} />

        <div className={styles.cardBody}>
          {/* Encabezado del producto y lote */}
          <div className={styles.heroSection}>
            <div className={styles.imageBox}>
              {batch.productImageUrl ? (
                <img
                  src={batch.productImageUrl}
                  alt={batch.productName}
                  className={styles.productImage}
                />
              ) : (
                <div className={styles.imagePlaceholder}>
                  <Package size={36} aria-hidden="true" />
                  <span>Sin fotografía</span>
                </div>
              )}
            </div>

            <div className={styles.heroInfo}>
              <div className={styles.metaHeader}>
                <span className={styles.batchBadge}>{batch.batchName}</span>
                <p className={styles.publicationDate}>
                  Fecha publicación: <strong>{batch.publicationDate}</strong>
                </p>
              </div>

              <h1 id="public-batch-title" className={styles.productTitle}>
                {batch.productName}
              </h1>

              <p className={styles.description}>{batch.description}</p>

              {lowestPrice !== null && (
                <p className={styles.startingPrice}>
                  Desde {formatCurrency(lowestPrice)}
                  {batch.measurementUnit ? ` / ${batch.measurementUnit}` : ''}
                </p>
              )}
            </div>
          </div>

          {/* Bloque central: Vendedor | Detalle de paquetes | Punto de entrega */}
          <div className={styles.detailsGrid}>
            <section className={styles.subCard} aria-label="Información del vendedor">
              <h2 className={styles.subCardTitle}>Vendedor</h2>
              <div className={styles.producerRow}>
                <div className={styles.producerAvatar} aria-hidden="true">
                  <User size={24} />
                </div>
                <div>
                  <p className={styles.producerName}>
                    {batch.producerName ?? 'Productor local'}
                  </p>
                  {batch.producerLocality && (
                    <p className={styles.producerLocality}>{batch.producerLocality}</p>
                  )}
                </div>
              </div>
            </section>

            <section className={styles.subCard} aria-label="Detalle de paquetes">
              <h2 className={styles.subCardTitle}>Detalle de paquetes</h2>
              <div className={styles.tableWrapper}>
                <table className={styles.packagesTable}>
                  <thead>
                    <tr>
                      <th>Paquetes</th>
                      <th>Contenido</th>
                      <th>Precio</th>
                      <th>Disponibles</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batch.packages.map((pkg) => (
                      <tr key={pkg.id}>
                        <td className={styles.packageNameCell}>{pkg.packageName}</td>
                        <td>{pkg.content}</td>
                        <td className={styles.packagePriceCell}>
                          {formatCurrency(pkg.unitPrice)}
                        </td>
                        <td>{pkg.availableQuantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className={styles.subCard} aria-label="Punto de entrega">
              <h2 className={styles.subCardTitle}>Punto de entrega</h2>
              <div className={styles.deliveryAddress}>
                <MapPin size={20} className={styles.pinIcon} aria-hidden="true" />
                <div>
                  <strong>{batch.deliveryPoint.name}</strong>
                  <div>{batch.deliveryPoint.addressSummary}</div>
                </div>
              </div>

              {batch.deliveryPoint.businessHours && (
                <p className={styles.hoursNote}>
                  <strong>Horario:</strong> {batch.deliveryPoint.businessHours}
                </p>
              )}

              <MapboxPicker
                coordinates={{
                  latitude: batch.deliveryPoint.latitude,
                  longitude: batch.deliveryPoint.longitude,
                }}
                interactive={false}
              />

              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.mapLink}
              >
                <span>Ver ubicación en mapa</span>
                <ExternalLink size={16} aria-hidden="true" />
              </a>
            </section>
          </div>

          {/* Progreso comunitario, cuenta regresiva y acción Apartar */}
          <div className={styles.bottomSection}>
            <div className={styles.progressBlock}>
              <div className={styles.progressLabels}>
                <span>Progreso del lote</span>
                <span className={styles.goalLabel}>
                  Meta mínima: {batch.minimumGoalPercentage}%
                </span>
              </div>

              <BatchProgressBar
                percentage={batch.currentProgressPercentage}
                goalPercentage={batch.minimumGoalPercentage}
                goalMarkerPercentage={batch.minimumGoalPercentage}
                showLabel
                size="md"
                fullWidth
              />

              <p className={styles.progressCaption}>
                Progreso actual: <strong>{batch.currentProgressPercentage}% alcanzado</strong>
              </p>

              <div className={styles.deadlineRow}>
                <Clock size={18} aria-hidden="true" />
                <span>
                  <strong>Tiempo restante:</strong> {remainingText} (Cierra el {batch.deadline})
                </span>
              </div>
            </div>

            <div className={styles.ctaWrapper}>
              <button
                type="button"
                className={styles.reserveButton}
                disabled={!isReservable}
                onClick={onReserve}
              >
                {isReservable ? 'Apartar' : 'No disponible'}
              </button>
            </div>
          </div>
        </div>
      </article>
    </section>
  );
};

export default BatchPublicDetailView;