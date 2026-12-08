import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Pagination } from '@/components/common/Pagination';
import { Toast } from '@/components/common/Toast';
import { CategoryGrid } from '@/components/catalog/CategoryGrid/CategoryGrid';
import { CategoryHeroBanner } from '@/components/catalog/CategoryHeroBanner/CategoryHeroBanner';
import { CatalogBatchCard } from '@/components/catalog/CatalogBatchCard/CatalogBatchCard';
import {
  PRODUCT_CATEGORIES_TREE,
  type ParentCategoryGroup,
} from '@/constants/categories';
import { ROUTES } from '@/constants/routes';
import { batchService } from '@/services/batches/BatchService';
import type { PublicBatchPageResponse, PublicCatalogBatch } from '@/types/batch/Batch';
import { deliveryPointService } from '@/services/deliveryPoints/DeliveryPointService';
import type { DeliveryPoint } from '@/types/deliveryPoint/DeliveryPoint';
import styles from './Catalog.module.css';

const PAGE_SIZE = 12;
const PRODUCER_FETCH_SIZE = 60;

type SortCriterion = 'default' | 'price_asc' | 'price_desc' | 'progress_desc' | 'deadline_asc';

interface CatalogFilterState {
  readonly scopeKey: string;
  readonly subcategoryId: number | null;
  readonly deliveryPointId?: number;
  readonly searchTerm: string;
  readonly sortBy: SortCriterion;
  readonly pageIndex: number;
}

interface BatchQueryState {
  readonly requestKey: string;
  readonly page: PublicBatchPageResponse | null;
}

const normalizeSortParam = (rawOrder: string | null): SortCriterion => {
  if (
    rawOrder === 'price_asc' ||
    rawOrder === 'price_desc' ||
    rawOrder === 'progress_desc' ||
    rawOrder === 'deadline_asc'
  ) {
    return rawOrder;
  }
  return 'default';
};

const normalizeText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const applyCatalogSort = (
  items: readonly PublicCatalogBatch[],
  sortBy: SortCriterion
): readonly PublicCatalogBatch[] => {
  if (sortBy === 'price_asc') {
    return [...items].sort(
      (a, b) =>
        (a.minPackagePrice ?? Number.MAX_SAFE_INTEGER) -
        (b.minPackagePrice ?? Number.MAX_SAFE_INTEGER)
    );
  }
  if (sortBy === 'price_desc') {
    return [...items].sort(
      (a, b) => (b.minPackagePrice ?? 0) - (a.minPackagePrice ?? 0)
    );
  }
  if (sortBy === 'progress_desc') {
    return [...items].sort(
      (a, b) => b.currentProgressPercentage - a.currentProgressPercentage
    );
  }
  if (sortBy === 'deadline_asc') {
    return [...items].sort(
      (a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
    );
  }
  return items;
};

/**
 * Orchestrates the public category exploration grid and filtered active batch catalog.
 */
export const Catalog: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const categorySlug = searchParams.get('categoria');
  const initialQuery = searchParams.get('q') ?? '';
  const initialOrder = normalizeSortParam(searchParams.get('orden'));
  const producerNameParam = searchParams.get('productor')?.trim() ?? '';

  const selectedCategory: ParentCategoryGroup | null = useMemo(
    () =>
      categorySlug
        ? PRODUCT_CATEGORIES_TREE.find((cat) => cat.slug === categorySlug) ?? null
        : null,
    [categorySlug]
  );

  const isExploringBatches = Boolean(
    selectedCategory ||
      initialQuery.trim() ||
      producerNameParam ||
      initialOrder !== 'default'
  );

  const scopeKey = `${categorySlug ?? ''}|${initialQuery}|${producerNameParam}|${initialOrder}`;

  const [filterState, setFilterState] = useState<CatalogFilterState>({
    scopeKey,
    subcategoryId: null,
    searchTerm: initialQuery,
    sortBy: initialOrder,
    pageIndex: 1,
  });

  const activeFilters: CatalogFilterState =
    filterState.scopeKey === scopeKey
      ? filterState
      : {
          scopeKey,
          subcategoryId: null,
          searchTerm: initialQuery,
          sortBy: initialOrder,
          pageIndex: 1,
        };

  const { subcategoryId, searchTerm, sortBy, pageIndex } = activeFilters;

  const [attempt, setAttempt] = useState<number>(0);
  const [queryState, setQueryState] = useState<BatchQueryState | null>(null);

  const activeCategoryId = selectedCategory
    ? (subcategoryId ?? selectedCategory.id)
    : undefined;

  const effectivePageSize = producerNameParam ? PRODUCER_FETCH_SIZE : PAGE_SIZE;
  const effectivePage = producerNameParam ? 1 : pageIndex;

  const [points, setPoints] = useState<readonly DeliveryPoint[]>([]);
  const [pointsFailed, setPointsFailed] = useState(false);
  const [pointAttempt, setPointAttempt] = useState(0);

  useEffect(() => {
    if (!isExploringBatches) return;

    let active = true;

    async function loadPoints() {
      try {
        const available: DeliveryPoint[] = [];
        let page = 1;
        let loaded = 0;

        while (active) {
          const response = await deliveryPointService.getDeliveryPoints(page, 100);
          available.push(...response.items.filter(point => point.isActive));
          loaded += response.items.length;

          if (!response.items.length || loaded >= response.totalCount) break;

          page++;
        }

        if (active) {
          setPoints(available);
          setPointsFailed(false);
        }
      } catch {
        if (active) setPointsFailed(true);
      }
    }

    void loadPoints();

    return () => { active = false; };
  }, [isExploringBatches, pointAttempt]);

  const requestKey = `${activeCategoryId ?? 'all'}:${producerNameParam}:${activeFilters.deliveryPointId ?? 'all'}:${searchTerm.trim()}:${effectivePage}:${effectivePageSize}:${attempt}`;
  const currentResult = queryState?.requestKey === requestKey ? queryState : null;

  useEffect(() => {
    if (!isExploringBatches) {
      return;
    }

    const controller = new AbortController();

    const loadBatches = async (): Promise<void> => {
      try {
        const response = await batchService.getPublicActiveBatches(
          {
            categoryId: activeCategoryId,
            deliveryPointId: activeFilters.deliveryPointId,
            search: searchTerm.trim() || undefined,
            page: effectivePage,
            pageSize: effectivePageSize,
          },
          controller.signal
        );

        if (!controller.signal.aborted) {
          setQueryState({ requestKey, page: response });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error('Could not load active batches for catalog.', error);
          setQueryState({ requestKey, page: null });
        }
      }
    };

    void loadBatches();
    return () => controller.abort();
  }, [
    isExploringBatches,
    activeCategoryId,
    activeFilters.deliveryPointId,
    searchTerm,
    effectivePage,
    effectivePageSize,
    requestKey,
  ]);

  const rawItems = currentResult?.page?.items ?? [];
  const producerFilteredItems = producerNameParam
    ? rawItems.filter(
        (batch) => normalizeText(batch.producerName) === normalizeText(producerNameParam)
      )
    : rawItems;

  const sortedBatches = applyCatalogSort(producerFilteredItems, sortBy);
  const totalCount = producerNameParam
    ? sortedBatches.length
    : (currentResult?.page?.totalCount ?? 0);

  const handleSelectCategory = (category: ParentCategoryGroup): void => {
    setSearchParams({ categoria: category.slug });
  };

  const handleBackToCategories = (): void => {
    setSearchParams({});
  };

  const handleReserveClick = (batchId: number): void => {
    navigate(`${ROUTES.PUBLIC.CATALOG}/lotes/${batchId}`);
  };

  if (!isExploringBatches) {
    return (
      <main className={styles.page}>
        <CategoryGrid onSelectCategory={handleSelectCategory} />
      </main>
    );
  }

  const headerTitle = producerNameParam
    ? `Lotes de ${producerNameParam}`
    : initialQuery.trim()
      ? `Resultados para "${initialQuery.trim()}"`
      : initialOrder === 'deadline_asc'
        ? 'Lotes próximos a cerrar'
        : 'Explorar lotes activos';

  return (
    <main className={styles.page}>
      {selectedCategory ? (
        <CategoryHeroBanner
          category={selectedCategory}
          selectedSubcategoryId={subcategoryId}
          onSelectSubcategory={(subId) =>
            setFilterState({
              ...activeFilters,
              scopeKey,
              subcategoryId: subId,
              pageIndex: 1,
            })
          }
          onBackToCategories={handleBackToCategories}
        />
      ) : (
        <div className={styles.content} style={{ paddingBottom: 0 }}>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
              marginBottom: '0.5rem',
            }}
          >
            <button
              type="button"
              onClick={handleBackToCategories}
              style={{
                alignSelf: 'flex-start',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                border: 'none',
                background: 'transparent',
                color: '#d9481e',
                fontWeight: 700,
                fontSize: '0.92rem',
                cursor: 'pointer',
                padding: '0.35rem 0',
              }}
            >
              <ArrowLeft size={17} aria-hidden="true" />
              <span>Explorar por categorías</span>
            </button>
            <h1
              style={{
                margin: 0,
                fontSize: 'clamp(1.4rem, 2.5vw, 1.9rem)',
                fontWeight: 800,
                color: '#18110a',
              }}
            >
              {headerTitle}
            </h1>
          </div>
        </div>
      )}

      <div className={styles.content}>
        <div className={styles.toolbar}>
          <p className={styles.resultsCount}>
            {currentResult?.page
              ? `${totalCount} ${totalCount === 1 ? 'lote disponible' : 'lotes disponibles'}`
              : 'Explorando lotes'}
          </p>

          <div className={styles.controls}>
            <div className={styles.searchBox}>
              <Search size={18} className={styles.searchIcon} aria-hidden="true" />
              <input
                type="search"
                className={styles.searchInput}
                placeholder="Buscar lote por nombre"
                aria-label="Buscar lote por nombre"
                value={searchTerm}
                onChange={(event) =>
                  setFilterState({
                    ...activeFilters,
                    scopeKey,
                    searchTerm: event.target.value,
                    pageIndex: 1,
                  })
                }
              />
            </div>

            {pointsFailed && (
              <div>
                <Toast message="No pudimos cargar los puntos de entrega." variant="error" />
                <Button onClick={() => setPointAttempt(value => value + 1)}>Reintentar puntos</Button>
              </div>
            )}
            <select
              aria-label="Punto de entrega"
              className={styles.sortSelect}
              value={activeFilters.deliveryPointId ?? ''}
              onChange={event => setFilterState({
                ...activeFilters,
                deliveryPointId: Number(event.target.value) || undefined,
                pageIndex: 1,
              })}
            >
              <option value="">Todos los puntos de entrega</option>
              {points.map(point => <option key={point.id} value={point.id}>{point.name}</option>)}
            </select>
            <select
              className={styles.sortSelect}
              aria-label="Ordenar lotes por"
              value={sortBy}
              onChange={(event) =>
                setFilterState({
                  ...activeFilters,
                  scopeKey,
                  sortBy: event.target.value as SortCriterion,
                })
              }
            >
              <option value="default">Ordenar por: Todos</option>
              <option value="deadline_asc">Próximos a cerrar</option>
              <option value="progress_desc">Mayor progreso</option>
              <option value="price_asc">Menor precio</option>
              <option value="price_desc">Mayor precio</option>
            </select>
          </div>
        </div>

        {!currentResult && (
          <div className={styles.feedbackState}>
            <output>Cargando lotes disponibles…</output>
          </div>
        )}

        {currentResult && !currentResult.page && (
          <div className={styles.feedbackState}>
            <Toast message="No pudimos cargar los lotes disponibles." variant="error" />
            <Button onClick={() => setAttempt((prev) => prev + 1)}>Reintentar</Button>
          </div>
        )}

        {currentResult?.page && sortedBatches.length === 0 && (
          <div className={styles.feedbackState}>
            <output>No hay lotes activos que coincidan con este filtro por el momento.</output>
          </div>
        )}

        {sortedBatches.length > 0 && (
          <ul className={styles.batchesGrid} aria-label="Lotes activos">
            {sortedBatches.map((batch) => (
              <li key={batch.id}>
                <CatalogBatchCard batch={batch} onReserveClick={handleReserveClick} />
              </li>
            ))}
          </ul>
        )}

        {!producerNameParam && totalCount > PAGE_SIZE && (
          <Pagination
            currentPage={pageIndex}
            totalPages={Math.ceil(totalCount / PAGE_SIZE)}
            totalRecords={totalCount}
            pageSize={PAGE_SIZE}
            onPageChange={(newPage) =>
              setFilterState({
                ...activeFilters,
                scopeKey,
                pageIndex: newPage,
              })
            }
          />
        )}
      </div>
    </main>
  );
};

export default Catalog;