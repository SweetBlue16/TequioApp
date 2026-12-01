import React from 'react';
import { PackageOpen } from 'lucide-react';
import { BatchListItem } from '@/components/producer/batches/BatchListItem';
import type { ProducerBatch } from '@/types/batch/Batch';
import styles from './BatchListTable.module.css';

export interface BatchListTableProps {
  /** List of batches to render in the table. */
  readonly batches: readonly ProducerBatch[];
  /** Distinguishes active batch columns from past batch columns. */
  readonly variant: 'active' | 'past';
  /** Triggered when the producer clicks a batch to inspect its details. */
  readonly onSelectBatch: (batchId: number) => void;
  /** Triggered when the producer clicks "Editar" on an active batch. */
  readonly onEditBatch?: (batchId: number) => void;
  /** Triggered when the producer clicks "Eliminar" on an active batch. */
  readonly onDeleteBatch?: (batch: ProducerBatch) => void;
  /** Custom empty-state message when no batches match. */
  readonly emptyMessage?: string;
}

/**
 * Displays the structured table of producer batches with responsive headers.
 */
export const BatchListTable: React.FC<BatchListTableProps> = ({
  batches,
  variant,
  onSelectBatch,
  onEditBatch,
  onDeleteBatch,
  emptyMessage = 'No se encontraron lotes registrados en esta sección.',
}) => {
  if (batches.length === 0) {
    return (
      <div className={styles.emptyState}>
        <PackageOpen size={40} className={styles.emptyIcon} aria-hidden="true" />
        <p className={styles.emptyText}>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={styles.tableWrapper}>
      <div
        className={`${styles.tableHeader} ${
          variant === 'past' ? styles.headerPast : styles.headerActive
        }`}
        aria-hidden="true"
      >
        <span>Nombre</span>
        <span>Meta mínima</span>
        {variant === 'past' && <span>Fecha inicio</span>}
        <span>{variant === 'past' ? 'Fecha fin' : 'Fecha límite'}</span>
        <span>Punto de entrega</span>
        {variant === 'past' ? <span>Objetivo alcanzado</span> : <span />}
      </div>

      <div className={styles.tableBody}>
        {batches.map((batch) => (
          <BatchListItem
            key={batch.id}
            batch={batch}
            variant={variant}
            onSelectBatch={onSelectBatch}
            onEditBatch={onEditBatch}
            onDeleteBatch={onDeleteBatch}
          />
        ))}
      </div>
    </div>
  );
};

export default BatchListTable;