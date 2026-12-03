import React, { useState } from 'react';
import { Card } from '@/components/common/Card';
import { InputField } from '@/components/common/InputField';
import { Button } from '@/components/common/Button';
import {
  validateBatchName,
  validateBatchDescription,
  validateMinimumGoal,
  validateBatchDeadline,
  getMexicoMinDateTimeLocal,
} from '@/utils/batchValidators';
import styles from './BatchInfoStep.module.css';

export interface BatchCampaignDraft {
  readonly batchName: string;
  readonly description: string;
  readonly minimumGoal: string;
  readonly deadline: string;
}

export interface BatchInfoStepProps {
  /** Base product name displayed as context banner. */
  readonly baseProductName: string;
  /** Current draft values for campaign metadata. */
  readonly values: BatchCampaignDraft;
  /** Updates a single field in the parent wizard state. */
  readonly onChangeField: (field: keyof BatchCampaignDraft, value: string) => void;
  /** Returns to Step 1 (product selection). */
  readonly onBack: () => void;
  /** Validates fields and advances to Step 3 (closed packages). */
  readonly onNext: () => void;
}

/**
 * Step 2 of batch creation: captures descriptive title, harvest notes,
 * minimum community package goal, and reservation deadline (RN-04).
 */
export const BatchInfoStep: React.FC<BatchInfoStepProps> = ({
  baseProductName,
  values,
  onChangeField,
  onBack,
  onNext,
}) => {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const clearError = (field: string): void => {
    if (!errors[field]) return;
    setErrors((prev) => {
      const updated = { ...prev };
      delete updated[field];
      return updated;
    });
  };

  const handleDeadlineChange = (newValue: string): void => {
    onChangeField('deadline', newValue);
    const deadlineError = validateBatchDeadline(newValue);
    if (deadlineError) {
      setErrors((prev) => ({ ...prev, deadline: deadlineError }));
    } else {
      clearError('deadline');
    }
  };

  const handleSubmitStep = (event: React.FormEvent): void => {
    event.preventDefault();

    const nextErrors: Record<string, string> = {};
    const nameError = validateBatchName(values.batchName);
    if (nameError) nextErrors.batchName = nameError;

    const descError = validateBatchDescription(values.description);
    if (descError) nextErrors.description = descError;

    const goalError = validateMinimumGoal(values.minimumGoal);
    if (goalError) nextErrors.minimumGoal = goalError;

    const deadlineError = validateBatchDeadline(values.deadline);
    if (deadlineError) nextErrors.deadline = deadlineError;

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onNext();
  };

  return (
    <section className={styles.stepSection} aria-labelledby="step-info-heading">
      <div className={styles.stepHeader}>
        <h2 id="step-info-heading" className={styles.stepTitle}>
          Datos de lote
        </h2>
        <p className={styles.stepSubtitle}>
          Producto seleccionado: <strong>{baseProductName}</strong>
        </p>
      </div>

      <Card className={styles.cardContainer}>
        <form className={styles.form} onSubmit={handleSubmitStep} noValidate>
          <InputField
            id="batch-name"
            label="Nombre descriptivo del lote*"
            placeholder="Ej. Cosecha de Café Noviembre 2026"
            value={values.batchName}
            onChange={(e) => {
              onChangeField('batchName', e.target.value);
              clearError('batchName');
            }}
            errorMessage={errors.batchName}
            maxLength={150}
          />

          <div className={styles.fieldGroup}>
            <label htmlFor="batch-description" className={styles.label}>
              Descripción del lote*
            </label>
            <textarea
              id="batch-description"
              className={`${styles.textArea} ${errors.description ? styles.textAreaError : ''}`}
              placeholder="Describe la calidad, origen, métodos de cultivo o detalles de esta cosecha..."
              value={values.description}
              onChange={(e) => {
                onChangeField('description', e.target.value);
                clearError('description');
              }}
              maxLength={600}
            />
            <div className={styles.metaRow}>
              {errors.description ? (
                <span className={styles.errorText}>{errors.description}</span>
              ) : (
                <span className={styles.helperText}>Mínimo 10 caracteres.</span>
              )}
              <span className={styles.charCounter}>{values.description.length}/600</span>
            </div>
          </div>

          <div className={styles.twoColumns}>
            <div className={styles.goalInputWrapper}>
              <InputField
                id="batch-min-goal"
                label="Meta mínima comunitaria (paquetes)*"
                type="number"
                step="1"
                min="1"
                placeholder="50"
                value={values.minimumGoal}
                onChange={(e) => {
                  onChangeField('minimumGoal', e.target.value);
                  clearError('minimumGoal');
                }}
                errorMessage={errors.minimumGoal}
              />
            </div>

            <InputField
              id="batch-deadline"
              label="Fecha y hora límite de apartado*"
              type="datetime-local"
              min={getMexicoMinDateTimeLocal()}
              value={values.deadline}
              onChange={(e) => handleDeadlineChange(e.target.value)}
              errorMessage={errors.deadline}
            />
          </div>

          <div className={styles.actionsRow}>
            <Button type="submit" variant="primary" className={styles.actionButton}>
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
        </form>
      </Card>
    </section>
  );
};

export default BatchInfoStep;