import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { BatchDetailCard } from '@/components/producer/batches/BatchDetailCard';
import { Toast } from '@/components/common/Toast';
import type { ProducerBatch } from '@/types/batch/Batch';
import { batchService } from '@/services/batches/BatchService';
import { ROUTES } from '@/constants/routes';
import styles from './BatchDetail.module.css';

/**
 * Producer view displaying full metrics, package breakdown, and delivery location of a batch.
 */
export const BatchDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const batchId = Number(id);
  const isValidBatchId = Number.isFinite(batchId) && batchId > 0;

  const [batch, setBatch] = useState<ProducerBatch | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isValidBatchId);
  const [toastMessage, setToastMessage] = useState<string | null>(() =>
    isValidBatchId ? null : 'El identificador del lote no es válido.'
  );

  useEffect(() => {
    if (!isValidBatchId) {
      return;
    }

    let isCurrent = true;

    batchService
      .getBatchById(batchId)
      .then((data) => {
        if (!isCurrent) return;
        setBatch(data);
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          console.error('Error al cargar detalle del lote:', error);
          setToastMessage('No se pudo cargar la información del lote.');
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoading(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [batchId, isValidBatchId]);

  const handleBack = (): void => {
    void navigate(ROUTES.PRODUCER.BATCHES);
  };

  return (
    <div className={styles.pageContainer}>
      <header className={styles.headerRow}>
        <button
          type="button"
          onClick={handleBack}
          className={styles.backButton}
          aria-label="Volver a Mis lotes"
        >
          <ChevronLeft size={34} strokeWidth={2.8} />
        </button>

        <h1 className={styles.pageTitle}>Detalle lote</h1>
      </header>

      {isLoading && (
        <div className={styles.statusBox}>
          <p>Cargando información del lote...</p>
        </div>
      )}

      {!isLoading && batch && <BatchDetailCard batch={batch} />}

      {!isLoading && !batch && (
        <div className={styles.statusBox}>
          <p>No encontramos el lote solicitado.</p>
        </div>
      )}

      {toastMessage && (
        <Toast
          message={toastMessage}
          variant="error"
          onClose={() => setToastMessage(null)}
        />
      )}
    </div>
  );
};

export default BatchDetail;