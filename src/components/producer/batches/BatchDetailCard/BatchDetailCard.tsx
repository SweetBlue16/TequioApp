import React from 'react';
import { Clock, Package } from 'lucide-react';
import { OrnamentCard } from '@/components/common/OrnamentCard';
import { BatchProgressBar } from '@/components/common/BatchProgressBar';
import { MapboxPicker } from '@/components/common/MapboxPicker';
import { buildGoogleMapsSearchUrl } from '@/utils/deliveryPointGeocoding';
import mapsIcon from '@/assets/icons/common/icon_maps.png';
import type { ProducerBatch } from '@/types/batch/Batch';
import styles from './BatchDetailCard.module.css';

export interface BatchDetailCardProps {
  /** Complete batch entity to inspect. */
  readonly batch: ProducerBatch;
}

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  }).format(amount);
};

/**
 * Renders the complete summary card for a producer batch, including packages,
 * static Mapbox preview, minimum goal marker, and closing date.
 */
export const BatchDetailCard: React.FC<BatchDetailCardProps> = ({ batch }) => {
  const mapsUrl = buildGoogleMapsSearchUrl(
    batch.deliveryPoint.latitude,
    batch.deliveryPoint.longitude
  );
  const totalPackagesCapacity = batch.packages.reduce(
    (sum, pkg) => sum + pkg.availableQuantity,
    0
  );
  const goalMarkerLabel = `${batch.minimumGoalPercentage}% (${batch.minimumGoalPackages} paq.)`;

  return (
    <OrnamentCard ribbonPosition="center">
      <div className={styles.container}>
        <header className={styles.topHeader}>
          <div className={styles.productIdentity}>
            {batch.productImageUrl ? (
              <img
                src={batch.productImageUrl}
                alt={batch.batchName}
                className={styles.productImage}
              />
            ) : (
              <div className={styles.placeholderImage} aria-hidden="true">
                <Package size={32} />
              </div>
            )}

            <div className={styles.titleBlock}>
              <span className={styles.fieldLabel}>Nombre del lote</span>
              <h2 className={styles.batchTitle}>{batch.batchName}</h2>
              {batch.description && (
                <p className={styles.batchDescription}>{batch.description}</p>
              )}
            </div>
          </div>

          <div className={styles.publicationMeta}>
            <span className={styles.publicationLabel}>Fecha publicación:</span>
            <span className={styles.publicationDate}>{batch.publicationDate}</span>
          </div>
        </header>

        <div className={styles.middleGrid}>
          <section className={styles.packagesCard} aria-labelledby="packages-detail-heading">
            <h3 id="packages-detail-heading" className={styles.cardHeading}>
              Detalle de paquetes
            </h3>

            <div className={styles.tableScroll}>
              <table className={styles.packagesTable}>
                <thead>
                  <tr>
                    <th>Paquetes</th>
                    <th>Contenido</th>
                    <th>Cantidad</th>
                    <th>Precio X Unidad</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {batch.packages.map((pkg) => (
                    <tr key={pkg.id}>
                      <td data-label="Paquete" className={styles.pkgName}>
                        {pkg.packageName}
                      </td>
                      <td data-label="Contenido">{pkg.content}</td>
                      <td data-label="Cantidad">{pkg.availableQuantity}</td>
                      <td data-label="Precio X Unidad">
                        {formatCurrency(pkg.unitPrice)}
                      </td>
                      <td data-label="Total" className={styles.pkgTotal}>
                        {formatCurrency(pkg.unitPrice * pkg.availableQuantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className={styles.capacityFooter}>
              <span>Capacidad máxima total:</span>
              <strong>{totalPackagesCapacity} paquetes</strong>
            </div>
          </section>

          <aside className={styles.locationCard} aria-labelledby="delivery-point-heading">
            <h3 id="delivery-point-heading" className={styles.cardHeading}>
              Punto de entrega
            </h3>

            <div className={styles.locationRow}>
              <img src={mapsIcon} alt="" aria-hidden="true" className={styles.mapsIcon} />
              <div className={styles.locationText}>
                <strong className={styles.locationName}>{batch.deliveryPoint.name}</strong>
                <span className={styles.locationAddress}>
                  {batch.deliveryPoint.addressSummary}
                </span>
              </div>
            </div>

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
              className={styles.mapsExternalLink}
            >
              Abrir ubicación en Google Maps
            </a>
          </aside>
        </div>

        <section className={styles.progressSection} aria-labelledby="batch-progress-heading">
          <div className={styles.progressHeader}>
            <span id="batch-progress-heading" className={styles.progressTitle}>
              Progreso del lote
            </span>
            <span className={styles.goalCaption}>
              Meta mínima: <strong>{goalMarkerLabel}</strong> (de {totalPackagesCapacity}{' '}
              ofertados)
            </span>
          </div>

          <BatchProgressBar
            percentage={batch.currentProgressPercentage}
            goalPercentage={batch.minimumGoalPercentage}
            goalMarkerPercentage={batch.minimumGoalPercentage}
            goalMarkerLabel={goalMarkerLabel}
            showLabel
            size="md"
            fullWidth
          />

          <p className={styles.progressSummary}>
            <strong>Progreso actual:</strong> {batch.currentProgressPercentage}% alcanzado
          </p>

          <div className={styles.deadlineBox}>
            <span className={styles.deadlineTitle}>Fecha y hora límite de apartado</span>
            <div className={styles.deadlineRow}>
              <span className={styles.clockBadge} aria-hidden="true">
                <Clock size={16} />
              </span>
              <span>
                Cierra el <strong>{batch.deadline}</strong>
              </span>
            </div>
          </div>
        </section>
      </div>
    </OrnamentCard>
  );
};

export default BatchDetailCard;