import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/common/Card';
import { Pagination } from '@/components/common/Pagination';
import { Toast } from '@/components/common/Toast';
import type { SortOption } from '@/components/common/SortSelect';
import { BatchToolbar } from '@/components/producer/batches/BatchToolbar';
import { BatchListTable } from '@/components/producer/batches/BatchListTable';
import type { ProducerBatch } from '@/types/batch/Batch';
import { useSession } from '@/contexts/AuthContext';
import { batchService } from '@/services/batches/BatchService';
import { ROUTES } from '@/constants/routes';
import styles from './ValidateDeliveries.module.css';

const CONFIRMED_BATCH_SORT_OPTIONS: readonly SortOption[] = [
  { value: 'all', label: 'Todos' },
  { value: 'name_asc', label: 'Nombre (A - Z)' },
  { value: 'name_desc', label: 'Nombre (Z - A)' },
  { value: 'progress_desc', label: 'Mayor progreso' },
];

const ITEMS_PER_PAGE = 6;

const applyBatchFilters = (
  items: readonly ProducerBatch[],
  searchTerm: string,
  selectedSort: string
): readonly ProducerBatch[] => {
  const query = searchTerm.trim().toLowerCase();
  const filtered = items.filter((batch) =>
    batch.batchName.toLowerCase().includes(query)
  );

  if (selectedSort === 'name_asc') {
    return [...filtered].sort((a, b) => a.batchName.localeCompare(b.batchName));
  }
  if (selectedSort === 'name_desc') {
    return [...filtered].sort((a, b) => b.batchName.localeCompare(a.batchName));
  }
  if (selectedSort === 'progress_desc') {
    return [...filtered].sort(
      (a, b) => b.currentProgressPercentage - a.currentProgressPercentage
    );
  }

  return filtered;
};

/**
 * Producer view listing confirmed batches ready for physical delivery code validation.
 */
export const ValidateDeliveries: React.FC = () => {
  const navigate = useNavigate();
  const { session } = useSession();

  const producerId = session?.userId ? Number(session.userId) : 1;

  const [confirmedBatches, setConfirmedBatches] = useState<readonly ProducerBatch[]>([]);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedSort, setSelectedSort] = useState<string>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;

    batchService
      .getConfirmedBatchesByProducer(producerId, currentPage, ITEMS_PER_PAGE)
      .then((response) => {
        if (!isCurrent) return;
        setConfirmedBatches(response.items);
        setTotalRecords(response.totalCount);
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          console.error('Error al cargar lotes confirmados:', error);
          setToastMessage('No se pudieron cargar los lotes confirmados.');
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
  }, [producerId, currentPage]);

  const filteredBatches = useMemo(
    () => applyBatchFilters(confirmedBatches, searchTerm, selectedSort),
    [confirmedBatches, searchTerm, selectedSort]
  );

  const handlePageChange = (newPage: number): void => {
    setIsLoading(true);
    setCurrentPage(newPage);
  };

  const handleSelectBatchForValidation = (batchId: number): void => {
    void navigate(
      ROUTES.PRODUCER.VALIDATE_DELIVERY_DETAIL.replace(':id', String(batchId))
    );
  };

  return (
    <div className={styles.pageContainer}>
      <header className={styles.headerSection}>
        <h1 className={styles.pageTitle}>Validar entrega</h1>
      </header>

      <section
        className={styles.batchSection}
        aria-labelledby="confirmed-batches-heading"
      >
        <h2 id="confirmed-batches-heading" className={styles.sectionTitle}>
          Lotes confirmados
        </h2>

        <Card className={styles.cardContent}>
          <BatchToolbar
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            selectedSort={selectedSort}
            onSortChange={setSelectedSort}
            sortOptions={CONFIRMED_BATCH_SORT_OPTIONS}
            searchPlaceholder="Buscar por nombre"
          />

          {isLoading ? (
            <div className={styles.loadingState}>
              <p>Cargando lotes confirmados...</p>
            </div>
          ) : (
            <BatchListTable
              batches={filteredBatches}
              variant="past"
              onSelectBatch={handleSelectBatchForValidation}
              emptyMessage="Aún no tienes lotes confirmados listos para entrega."
            />
          )}

          <footer className={styles.paginationSection}>
            <Pagination
              currentPage={currentPage}
              totalPages={Math.max(1, Math.ceil(totalRecords / ITEMS_PER_PAGE))}
              totalRecords={totalRecords}
              pageSize={ITEMS_PER_PAGE}
              onPageChange={handlePageChange}
            />
          </footer>
        </Card>
      </section>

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

export default ValidateDeliveries;