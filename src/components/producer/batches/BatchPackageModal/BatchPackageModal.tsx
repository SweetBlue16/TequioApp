import React, { useState } from 'react';
import { Modal } from '@/components/common/Modal';
import { InputField } from '@/components/common/InputField';
import { Button } from '@/components/common/Button';
import { validatePackageDraft } from '@/utils/batchValidators';
import type { CreateBatchPackagePayload } from '@/types/batch/Batch';
import styles from './BatchPackageModal.module.css';

export interface BatchPackageModalProps {
  /** Controls visibility of the modal dialog. */
  readonly isOpen: boolean;
  /** Base product measurement unit shown as contextual hint (e.g. "Kilogramo (kg)"). */
  readonly baseMeasurementUnit: string;
  /** Existing packages already added to the batch to enforce unique package names. */
  readonly existingPackages: readonly CreateBatchPackagePayload[];
  /** Closes the modal without adding a package. */
  readonly onClose: () => void;
  /** Emits the validated closed package payload to the parent step. */
  readonly onAddPackage: (pkg: CreateBatchPackagePayload) => void;
}

/**
 * Accessible modal dialog to configure and validate a closed package presentation.
 */
export const BatchPackageModal: React.FC<BatchPackageModalProps> = ({
  isOpen,
  baseMeasurementUnit,
  existingPackages,
  onClose,
  onAddPackage,
}) => {
  const [packageName, setPackageName] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [price, setPrice] = useState<string>('');
  const [availableQuantity, setAvailableQuantity] = useState<string>('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const resetForm = (): void => {
    setPackageName('');
    setContent('');
    setPrice('');
    setAvailableQuantity('');
    setErrors({});
  };

  const handleClose = (): void => {
    resetForm();
    onClose();
  };

  const clearFieldError = (field: string): void => {
    if (!errors[field]) return;
    setErrors((prev) => {
      const updated = { ...prev };
      delete updated[field];
      return updated;
    });
  };

  const handleConfirmPackage = (event: React.FormEvent): void => {
    event.preventDefault();

    const validationErrors = validatePackageDraft(
      { packageName, content, price, availableQuantity },
      existingPackages
    );

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    onAddPackage({
      packageName: packageName.trim(),
      content: content.trim(),
      price: Number(Number(price).toFixed(2)),
      availableQuantity: Number(availableQuantity),
    });

    resetForm();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Agregar paquete al lote"
      description={`Define una presentación en empaque cerrado. Unidad base: ${baseMeasurementUnit}.`}
    >
      <form className={styles.form} onSubmit={handleConfirmPackage} noValidate>
        <InputField
          id="pkg-name"
          label="Nombre del paquete / presentación*"
          placeholder="Ej. Bolsa de 500 g"
          value={packageName}
          onChange={(e) => {
            setPackageName(e.target.value);
            clearFieldError('packageName');
          }}
          errorMessage={errors.packageName}
          maxLength={150}
        />

        <InputField
          id="pkg-content"
          label="Contenido del empaque cerrado*"
          placeholder="Ej. Bolsa sellada con válvula (0.5 kg de producto)"
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            clearFieldError('content');
          }}
          errorMessage={errors.content}
          maxLength={300}
        />

        <div className={styles.twoColumns}>
          <InputField
            id="pkg-price"
            label="Precio unitario (MXN)*"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="120.00"
            value={price}
            onChange={(e) => {
              setPrice(e.target.value);
              clearFieldError('price');
            }}
            errorMessage={errors.price}
          />

          <InputField
            id="pkg-quantity"
            label="Stock / Cantidad disponible*"
            type="number"
            step="1"
            min="1"
            placeholder="100"
            value={availableQuantity}
            onChange={(e) => {
              setAvailableQuantity(e.target.value);
              clearFieldError('availableQuantity');
            }}
            errorMessage={errors.availableQuantity}
          />
        </div>

        <div className={styles.actionsRow}>
          <Button type="submit" variant="primary" className={styles.actionButton}>
            Agregar
          </Button>
          <Button
            type="button"
            variant="terracotta"
            onClick={handleClose}
            className={styles.actionButton}
          >
            Cancelar
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default BatchPackageModal;