import React from 'react';
import { Clock, MapPin, Minus, Package, Plus } from 'lucide-react';
import type { ProducerBatch } from '@/types/batch/Batch';
import styles from './PackageSelectionStep.module.css';

/**
 * Properties contract for the PackageSelectionStep component.
 */
export interface PackageSelectionStepProps {
  /** Active batch details including closed packages */
  readonly batch: ProducerBatch;
  /** Map of packageId -> selected quantity */
  readonly quantities: Readonly<Record<number, number>>;
  /** Callback to update the quantity of a specific package */
  readonly onChangeQuantity: (packageId: number, nextQuantity: number) => void;
  /** Callback triggered when the buyer advances to simulated payment */
  readonly onProceedToPayment: () => void;
}

const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);

/**
 * Renders the package selection step and real-time order summary for a batch.
 */
export const PackageSelectionStep: React.FC<PackageSelectionStepProps> = ({
  batch,
  quantities,
  onChangeQuantity,
  onProceedToPayment,
}) => {
  const selectedLines = batch.packages
    .map((pkg) => {
      const qty = quantities[pkg.id] ?? 0;
      return {
        packageId: pkg.id,
        packageName: pkg.packageName,
        quantity: qty,
        subtotal: qty * pkg.unitPrice,
      };
    })
    .filter((line) => line.quantity > 0);

  const totalAmount = selectedLines.reduce((acc, item) => acc + item.subtotal, 0);
  const totalSelectedPackages = selectedLines.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className={styles.layout}>
      {/* Columna izquierda: Información del lote y resumen dinámico */}
      <aside className={styles.sidebarColumn}>
        <section className={styles.panelCard} aria-label="Información del lote">
          <h2 className={styles.panelTitle}>Información de lote y resumen</h2>

          <div className={styles.summaryHeader}>
            {batch.productImageUrl ? (
              <img
                src={batch.productImageUrl}
                alt={batch.productName}
                className={styles.thumbImage}
              />
            ) : (
              <div className={styles.thumbFallback} aria-hidden="true">
                <Package size={28} />
              </div>
            )}

            <div>
              <h3 className={styles.productName}>{batch.productName}</h3>
              <p className={styles.batchSubtitle}>{batch.batchName}</p>
            </div>
          </div>

          <div className={styles.infoItem}>
            <MapPin size={18} className={styles.pinIcon} aria-hidden="true" />
            <span>
              <strong>{batch.deliveryPoint.name}:</strong> {batch.deliveryPoint.addressSummary}
            </span>
          </div>

          <div>
            <div className={styles.progressHeader}>
              <span>Progreso del lote</span>
              <span className={styles.goalText}>
                Meta mínima: {batch.minimumGoalPercentage}%
              </span>
            </div>
            <div className={styles.progressTrack}>
              <div
                className={styles.progressFill}
                style={{ width: `${Math.min(100, batch.currentProgressPercentage)}%` }}
              >
                {batch.currentProgressPercentage}%
              </div>
              <span
                className={styles.goalMarker}
                style={{ left: `${Math.min(100, batch.minimumGoalPercentage)}%` }}
                aria-hidden="true"
              />
            </div>
          </div>

          <div className={styles.infoItem}>
            <Clock size={18} aria-hidden="true" />
            <span>
              <strong>Cierre:</strong> {batch.deadline}
            </span>
          </div>
        </section>

        <section className={styles.panelCard} aria-live="polite" aria-label="Resumen de compra">
          <h2 className={styles.receiptTitle}>Resumen de compra</h2>

          {selectedLines.length === 0 ? (
            <p className={styles.emptySelection}>
              Aún no has seleccionado paquetes. Usa los botones + y - para armar tu pedido.
            </p>
          ) : (
            <table className={styles.breakdownTable}>
              <thead>
                <tr>
                  <th>Paquete</th>
                  <th>Cant.</th>
                  <th style={{ textAlign: 'right' }}>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {selectedLines.map((line) => (
                  <tr key={line.packageId}>
                    <td>{line.packageName}</td>
                    <td>{line.quantity}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>
                      {formatCurrency(line.subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className={styles.totalRow}>
            <span>Total:</span>
            <span className={styles.totalAmount}>{formatCurrency(totalAmount)}</span>
          </div>
        </section>
      </aside>

      {/* Columna derecha: Selección de paquetes cerrados */}
      <section className={styles.mainCard} aria-labelledby="package-selection-heading">
        <div>
          <h1 id="package-selection-heading" className={styles.sectionHeading}>
            Selección de paquetes
          </h1>
          <p className={styles.sectionHint}>
            Elige la cantidad de paquetes cerrados que deseas apartar de este lote.
          </p>
        </div>

        <div className={styles.packageList}>
          {batch.packages.map((pkg) => {
            const currentQty = quantities[pkg.id] ?? 0;
            const isOutOfStock = pkg.availableQuantity <= 0;

            return (
              <div
                key={pkg.id}
                className={`${styles.packageRow} ${currentQty > 0 ? styles.packageRowSelected : ''}`}
              >
                <div className={styles.packageMeta}>
                  <div className={styles.packageTitleRow}>
                    <h2 className={styles.packageName}>{pkg.packageName}</h2>
                    <span className={styles.stockBadge}>
                      {isOutOfStock ? 'Agotado' : `${pkg.availableQuantity} disponibles`}
                    </span>
                  </div>
                  <p className={styles.packageContent}>{pkg.content}</p>
                  <p className={styles.packagePrice}>
                    {formatCurrency(pkg.unitPrice)} por paquete
                  </p>
                </div>

                <div className={styles.stepperControls} role="group" aria-label={`Cantidad para ${pkg.packageName}`}>
                  <button
                    type="button"
                    className={`${styles.stepBtn} ${styles.decrementBtn}`}
                    onClick={() => onChangeQuantity(pkg.id, Math.max(0, currentQty - 1))}
                    disabled={currentQty <= 0}
                    aria-label={`Disminuir cantidad de ${pkg.packageName}`}
                  >
                    <Minus size={22} strokeWidth={2.75} aria-hidden="true" />
                  </button>

                  <span className={styles.quantityBox} aria-live="polite">
                    {currentQty}
                  </span>

                  <button
                    type="button"
                    className={`${styles.stepBtn} ${styles.incrementBtn}`}
                    onClick={() =>
                      onChangeQuantity(pkg.id, Math.min(pkg.availableQuantity, currentQty + 1))
                    }
                    disabled={isOutOfStock || currentQty >= pkg.availableQuantity}
                    aria-label={`Aumentar cantidad de ${pkg.packageName}`}
                  >
                    <Plus size={22} strokeWidth={2.75} aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className={styles.footerActions}>
          <button
            type="button"
            className={styles.continueButton}
            disabled={totalSelectedPackages === 0}
            onClick={onProceedToPayment}
          >
            Continuar al pago
          </button>
        </div>
      </section>
    </div>
  );
};

export default PackageSelectionStep;