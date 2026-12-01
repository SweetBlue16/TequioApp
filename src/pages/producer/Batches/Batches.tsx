import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Pagination } from '@/components/common/Pagination';
import { Modal } from '@/components/common/Modal';
import { Toast } from '@/components/common/Toast';
import type { SortOption } from '@/components/common/SortSelect';
import { BatchToolbar } from '@/components/producer/batches/BatchToolbar';
import { BatchListTable } from '@/components/producer/batches/BatchListTable';
import type { ProducerBatch } from '@/types/batch/Batch';
import { useSession } from '@/contexts/AuthContext';
import { batchService } from '@/services/batches/BatchService';
import { ROUTES } from '@/constants/routes';
import styles from './Batches.module.css';

const BATCH_SORT_OPTIONS: readonly SortOption[] = [
  { value: 'all', label: 'Todos' },
  { value: 'name_asc', label: 'Nombre (A - Z)' },
  { value: 'name_desc', label: 'Nombre (Z - A)' },
  { value: 'progress_desc', label: 'Mayor progreso' },
  { value: 'goal_desc', label: 'Mayor meta mínima' },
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
  if (selectedSort === 'goal_desc') {
    return [...filtered].sort(
      (a, b) => b.minimumGoalPercentage - a.minimumGoalPercentage
    );
  }

  return filtered;
};

/**
 * Orchestrator view for the producer batches management dashboard ("Mis lotes").
 */
export const Batches: React.FC = () => {
  const navigate = useNavigate();
  const { session } = useSession();

  const producerId = session?.userId ? Number(session.userId) : 1;

  // Active batches state
  const [activeBatches, setActiveBatches] = useState<readonly ProducerBatch[]>([]);
  const [activeTotal, setActiveTotal] = useState<number>(0);
  const [activePage, setActivePage] = useState<number>(1);
  const [isLoadingActive, setIsLoadingActive] = useState<boolean>(true);
  const [activeSearch, setActiveSearch] = useState<string>('');
  const [activeSort, setActiveSort] = useState<string>('all');

  // Past batches state
  const [pastBatches, setPastBatches] = useState<readonly ProducerBatch[]>([]);
  const [pastTotal, setPastTotal] = useState<number>(0);
  const [pastPage, setPastPage] = useState<number>(1);
  const [isLoadingPast, setIsLoadingPast] = useState<boolean>(true);
  const [pastSearch, setPastSearch] = useState<string>('');
  const [pastSort, setPastSort] = useState<string>('all');

  // Deletion & feedback modals
  const [batchToDelete, setBatchToDelete] = useState<ProducerBatch | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [showSuccessModal, setShowSuccessModal] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;

    batchService
      .getActiveBatchesByProducer(producerId, activePage, ITEMS_PER_PAGE)
      .then((response) => {
        if (!isCurrent) return;
        setActiveBatches(response.items);
        setActiveTotal(response.totalCount);
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          console.error('Error al cargar lotes actuales:', error);
          setToastMessage('No se pudieron cargar los lotes actuales.');
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoadingActive(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [producerId, activePage]);

  useEffect(() => {
    let isCurrent = true;

    batchService
      .getPastBatchesByProducer(producerId, pastPage, ITEMS_PER_PAGE)
      .then((response) => {
        if (!isCurrent) return;
        setPastBatches(response.items);
        setPastTotal(response.totalCount);
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          console.error('Error al cargar lotes pasados:', error);
          setToastMessage('No se pudieron cargar los lotes pasados.');
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsLoadingPast(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [producerId, pastPage]);

  const reloadAllBatches = useCallback(async (): Promise<void> => {
    try {
      setIsLoadingActive(true);
      setIsLoadingPast(true);

      const [activeRes, pastRes] = await Promise.all([
        batchService.getActiveBatchesByProducer(producerId, activePage, ITEMS_PER_PAGE),
        batchService.getPastBatchesByProducer(producerId, pastPage, ITEMS_PER_PAGE),
      ]);

      setActiveBatches(activeRes.items);
      setActiveTotal(activeRes.totalCount);
      setPastBatches(pastRes.items);
      setPastTotal(pastRes.totalCount);
    } catch (error) {
      console.error('Error al recargar lotes:', error);
      setToastMessage('No se pudo actualizar el listado de lotes.');
    } finally {
      setIsLoadingActive(false);
      setIsLoadingPast(false);
    }
  }, [producerId, activePage, pastPage]);

  const filteredActiveBatches = useMemo(
    () => applyBatchFilters(activeBatches, activeSearch, activeSort),
    [activeBatches, activeSearch, activeSort]
  );

  const filteredPastBatches = useMemo(
    () => applyBatchFilters(pastBatches, pastSearch, pastSort),
    [pastBatches, pastSearch, pastSort]
  );

  const handleActivePageChange = (newPage: number): void => {
    setIsLoadingActive(true);
    setActivePage(newPage);
  };

  const handlePastPageChange = (newPage: number): void => {
    setIsLoadingPast(true);
    setPastPage(newPage);
  };

  const handleNavigateToNewBatch = (): void => {
    void navigate(ROUTES.PRODUCER.NEW_BATCH);
  };

  const handleSelectBatch = (batchId: number): void => {
    void navigate(ROUTES.PRODUCER.BATCH_DETAIL.replace(':id', String(batchId)));
  };

  const handleEditBatch = (batchId: number): void => {
    void navigate(ROUTES.PRODUCER.EDIT_BATCH.replace(':id', String(batchId)));
  };

  const handleConfirmDeletion = async (): Promise<void> => {
    if (!batchToDelete) {
      return;
    }

    try {
      setIsDeleting(true);
      await batchService.cancelBatch(batchToDelete.id);
      setBatchToDelete(null);
      setShowSuccessModal(true);

      await reloadAllBatches();

      setTimeout(() => {
        setShowSuccessModal(false);
      }, 1500);
    } catch (error) {
      console.error('Error al eliminar lote:', error);
      setToastMessage('No se pudo cancelar el lote seleccionado.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className={styles.pageContainer}>
      <header className={styles.headerSection}>
        <h1 className={styles.pageTitle}>Mis lotes</h1>
      </header>

      <section className={styles.batchSection} aria-labelledby="active-batches-heading">
        <h2 id="active-batches-heading" className={styles.sectionTitle}>
          Lotes actuales
        </h2>

        <Card className={styles.cardContent}>
          <BatchToolbar
            searchTerm={activeSearch}
            onSearchChange={setActiveSearch}
            selectedSort={activeSort}
            onSortChange={setActiveSort}
            sortOptions={BATCH_SORT_OPTIONS}
            onAddBatch={handleNavigateToNewBatch}
            searchPlaceholder="Buscar por nombre"
          />

          {isLoadingActive ? (
            <div className={styles.loadingState}>
              <p>Cargando lotes actuales...</p>
            </div>
          ) : (
            <BatchListTable
              batches={filteredActiveBatches}
              variant="active"
              onSelectBatch={handleSelectBatch}
              onEditBatch={handleEditBatch}
              onDeleteBatch={setBatchToDelete}
              emptyMessage="Aún no tienes lotes activos publicados."
            />
          )}

          <footer className={styles.paginationSection}>
            <Pagination
              currentPage={activePage}
              totalPages={Math.max(1, Math.ceil(activeTotal / ITEMS_PER_PAGE))}
              totalRecords={activeTotal}
              pageSize={ITEMS_PER_PAGE}
              onPageChange={handleActivePageChange}
            />
          </footer>
        </Card>
      </section>

      <section className={styles.batchSection} aria-labelledby="past-batches-heading">
        <h2 id="past-batches-heading" className={styles.sectionTitle}>
          Lotes pasados
        </h2>

        <Card className={styles.cardContent}>
          <BatchToolbar
            searchTerm={pastSearch}
            onSearchChange={setPastSearch}
            selectedSort={pastSort}
            onSortChange={setPastSort}
            sortOptions={BATCH_SORT_OPTIONS}
            searchPlaceholder="Buscar por nombre"
          />

          {isLoadingPast ? (
            <div className={styles.loadingState}>
              <p>Cargando historial de lotes...</p>
            </div>
          ) : (
            <BatchListTable
              batches={filteredPastBatches}
              variant="past"
              onSelectBatch={handleSelectBatch}
              emptyMessage="No hay lotes pasados registrados."
            />
          )}

          <footer className={styles.paginationSection}>
            <Pagination
              currentPage={pastPage}
              totalPages={Math.max(1, Math.ceil(pastTotal / ITEMS_PER_PAGE))}
              totalRecords={pastTotal}
              pageSize={ITEMS_PER_PAGE}
              onPageChange={handlePastPageChange}
            />
          </footer>
        </Card>
      </section>

      <Modal
        isOpen={batchToDelete !== null}
        onClose={() => setBatchToDelete(null)}
        title="¿Estás seguro de que quieres eliminar este lote?"
        highlight={batchToDelete?.batchName}
        description="Esta acción cancelará el lote y no se puede deshacer."
      >
        <div className={styles.modalActions}>
          <Button
            variant="primary"
            onClick={handleConfirmDeletion}
            isLoading={isDeleting}
            style={{ backgroundColor: '#00bfa5', minWidth: '120px' }}
          >
            Sí
          </Button>
          <Button
            variant="terracotta"
            onClick={() => setBatchToDelete(null)}
            disabled={isDeleting}
            style={{ minWidth: '120px' }}
          >
            No
          </Button>
        </div>
      </Modal>

      <Modal isOpen={showSuccessModal} title="El lote ha sido eliminado">
        <div className={styles.successOrb} aria-hidden="true">
          <Check size={40} strokeWidth={3} />
        </div>
      </Modal>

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

export default Batches;