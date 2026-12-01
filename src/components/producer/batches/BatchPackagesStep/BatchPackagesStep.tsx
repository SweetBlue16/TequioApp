import React, { useState } from 'react';
import { Trash2, Plus, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { BatchPackageModal } from '@/components/producer/batches/BatchPackageModal';
import type { CreateBatchPackagePayload } from '@/types/batch/Batch';
import styles from './BatchPackagesStep.module.css';

export interface BatchPackagesStepProps {
  /** Base product measurement unit shown inside the package modal. */
  readonly baseMeasurementUnit: string;
  /** Minimum package goal configured in Step 2. */
  readonly minimumGoal: number;
  /** Current list of closed package presentations. */
  readonly packages: readonly CreateBatchPackagePayload[];
  /** Appends a validated package presentation. */
  readonly onAddPackage: (pkg: CreateBatchPackagePayload) => void;
  /** Removes a package presentation by index. */
  readonly onRemovePackage: (index: number) => void;
  /** Returns to Step 2 (campaign metadata). */
  readonly onBack: () => void;
  /** Validates package coverage against minimumGoal and advances to Step 4. */
  readonly onNext: () => void;
}

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
};

/**
 * Step 3 of batch creation: manages closed package presentations 
 * and verifies that total offered stock covers the minimum community goal.
 */
export const BatchPackagesStep: React.FC<BatchPackagesStepProps> = ({
  baseMeasurementUnit,
  minimumGoal,
  packages,
  onAddPackage,
  onRemovePackage,
  onBack,
  onNext,
}) => {
  const [isPackageModalOpen, setIsPackageModalOpen] = useState<boolean>(false);
  const [stepError, setStepError] = useState<string | null>(null);

  const totalCapacity = packages.reduce((sum, pkg) => sum + pkg.availableQuantity, 0);
  const coversMinimumGoal = packages.length > 0 && totalCapacity >= minimumGoal;
  const missingPackages = Math.max(0, minimumGoal - totalCapacity);

  const handleConfirmStep = (): void => {
    if (packages.length === 0) {
      setStepError('Debes agregar al menos un paquete cerrado para continuar.');
      return;
    }
    if (totalCapacity < minimumGoal) {
      setStepError(
        `El inventario total (${totalCapacity} paquetes) no cubre la meta mínima (${minimumGoal} paquetes).`
      );
      return;
    }
    setStepError(null);
    onNext();
  };

  return (
    <section className={styles.stepSection} aria-labelledby="step-packages-heading">
      <div className={styles.stepHeader}>
        <h2 id="step-packages-heading" className={styles.stepTitle}>
          Paquetes y precios
        </h2>
        <p className={styles.stepSubtitle}>
          Toda venta en Tequio se realiza en empaque cerrado. Unidad base:{' '}
          <strong>{baseMeasurementUnit}</strong>.
        </p>
      </div>

      <Card className={styles.cardContainer}>
        <div className={styles.packagesList}>
          {packages.map((pkg, index) => (
            <div key={pkg.packageName} className={styles.packageRow}>
              <div className={styles.packageMain}>
                <strong className={styles.packageName}>{pkg.packageName}</strong>
                <span className={styles.packageContent}>{pkg.content}</span>
              </div>

              <div className={styles.packageStats}>
                <span className={styles.packagePrice}>{formatCurrency(pkg.price)} MXN</span>
                <span className={styles.packageStock}>
                  Stock: <strong>{pkg.availableQuantity}</strong>
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setStepError(null);
                    onRemovePackage(index);
                  }}
                  className={styles.removeButton}
                  aria-label={`Eliminar presentación ${pkg.packageName}`}
                >
                  <Trash2 size={18} aria-hidden="true" />
                  <span>Eliminar</span>
                </button>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={() => {
              setStepError(null);
              setIsPackageModalOpen(true);
            }}
            className={styles.addDashedButton}
          >
            <Plus size={20} aria-hidden="true" />
            <span>Agregar paquete</span>
          </button>
        </div>

        <div
          className={`${styles.capacityBanner} ${
            coversMinimumGoal ? styles.capacityValid : styles.capacityWarning
          }`}
        >
          {coversMinimumGoal ? (
            <CheckCircle2 size={20} className={styles.validIcon} aria-hidden="true" />
          ) : (
            <AlertTriangle size={20} className={styles.warnIcon} aria-hidden="true" />
          )}

          <div className={styles.capacityText}>
            <span>
              Capacidad total ofertada: <strong>{totalCapacity} paquetes</strong> (Meta mínima:{' '}
              <strong>{minimumGoal} paquetes</strong>)
            </span>
            {!coversMinimumGoal && packages.length > 0 && (
              <small>
                Faltan al menos <strong>{missingPackages}</strong> paquetes en stock para cubrir tu meta mínima.
              </small>
            )}
          </div>
        </div>

        {stepError && (
          <p role="alert" className={styles.errorAlert}>
            {stepError}
          </p>
        )}

        <div className={styles.actionsRow}>
          <Button
            type="button"
            variant="primary"
            onClick={handleConfirmStep}
            className={styles.actionButton}
          >
            Aceptar
          </Button>
          <Button
            type="button"
            variant="terracotta"
            onClick={onBack}
            className={styles.actionButton}
          >
            Cancelar
          </Button>
        </div>
      </Card>

      <BatchPackageModal
        isOpen={isPackageModalOpen}
        baseMeasurementUnit={baseMeasurementUnit}
        existingPackages={packages}
        onClose={() => setIsPackageModalOpen(false)}
        onAddPackage={(newPkg) => {
          setStepError(null);
          onAddPackage(newPkg);
        }}
      />
    </section>
  );
};

export default BatchPackagesStep;