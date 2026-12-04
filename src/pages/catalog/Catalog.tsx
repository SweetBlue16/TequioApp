import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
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
import styles from './Catalog.module.css';

const PAGE_SIZE = 12;

type SortCriterion = 'default' | 'price_asc' | 'price_desc' | 'progress_desc';

interface CategoryFilterState {
  readonly slug: string | null;
  readonly subcategoryId: number | null;
  readonly searchTerm: string;
  readonly sortBy: SortCriterion;
  readonly pageIndex: number;
}

interface BatchQueryState {
  readonly requestKey: string;
  readonly page: PublicBatchPageResponse | null;
}

/**
 * Orchestrates the public category exploration grid and filtered active batch catalog.
 */
export const Catalog: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const categorySlug = searchParams.get('categoria');
  const selectedCategory: ParentCategoryGroup | null = useMemo(
    () =>
      categorySlug
        ? PRODUCT_CATEGORIES_TREE.find((cat) => cat.slug === categorySlug) ?? null
        : null,
    [categorySlug]
  );

  const [filterState, setFilterState] = useState<CategoryFilterState>({
    slug: categorySlug,
    subcategoryId: null,
    searchTerm: '',
    sortBy: 'default',
    pageIndex: 1,
  });

  // Derive active filters scoped to the current URL slug without synchronous setState in useEffect
  const activeFilters: CategoryFilterState =
    filterState.slug === categorySlug
      ? filterState
      : {
          slug: categorySlug,
          subcategoryId: null,
          searchTerm: '',
          sortBy: 'default',
          pageIndex: 1,
        };

  const [attempt, setAttempt] = useState<number>(0);
  const [queryState, setQueryState] = useState<BatchQueryState | null>(null);

  const activeCategoryId = selectedCategory
    ? (activeFilters.subcategoryId ?? selectedCategory.id)
    : null;

  const requestKey = `${activeCategoryId ?? 'none'}:${activeFilters.searchTerm.trim()}:${activeFilters.pageIndex}:${attempt}`;
  const currentResult = queryState?.requestKey === requestKey ? queryState : null;

  useEffect(() => {
    if (activeCategoryId === null) {
      return;
    }

    const controller = new AbortController();

    const loadBatches = async (): Promise<void> => {
      try {
        const response = await batchService.getPublicActiveBatches(
          {
            categoryId: activeCategoryId,
            search: activeFilters.searchTerm.trim() || undefined,
            page: activeFilters.pageIndex,
            pageSize: PAGE_SIZE,
          },
          controller.signal
        );

        if (!controller.signal.aborted) {
          setQueryState({ requestKey, page: response });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error('Could not load active batches for category.', error);
          setQueryState({ requestKey, page: null });
        }
      }
    };

    void loadBatches();
    return () => controller.abort();
  }, [activeCategoryId, activeFilters.searchTerm, activeFilters.pageIndex, requestKey]);

  const sortedBatches: readonly PublicCatalogBatch[] = useMemo(() => {
    const items = currentResult?.page?.items ?? [];
    if (activeFilters.sortBy === 'price_asc') {
      return [...items].sort(
        (a, b) =>
          (a.minPackagePrice ?? Number.MAX_SAFE_INTEGER) -
          (b.minPackagePrice ?? Number.MAX_SAFE_INTEGER)
      );
    }
    if (activeFilters.sortBy === 'price_desc') {
      return [...items].sort(
        (a, b) => (b.minPackagePrice ?? 0) - (a.minPackagePrice ?? 0)
      );
    }
    if (activeFilters.sortBy === 'progress_desc') {
      return [...items].sort(
        (a, b) => b.currentProgressPercentage - a.currentProgressPercentage
      );
    }
    return items;
  }, [currentResult, activeFilters.sortBy]);

  const totalCount = currentResult?.page?.totalCount ?? 0;

  const handleSelectCategory = (category: ParentCategoryGroup): void => {
    setFilterState({
      slug: category.slug,
      subcategoryId: null,
      searchTerm: '',
      sortBy: 'default',
      pageIndex: 1,
    });
    setSearchParams({ categoria: category.slug });
  };

  const handleBackToCategories = (): void => {
    setSearchParams({});
  };

  const handleReserveClick = (batchId: number): void => {
    navigate(`${ROUTES.PUBLIC.CATALOG}/lotes/${batchId}`);
  };

  // Level 1: No category chosen -> Mercado Libre style 8-category card grid
  if (!selectedCategory) {
    return (
      <main className={styles.page}>
        <CategoryGrid onSelectCategory={handleSelectCategory} />
      </main>
    );
  }

  // Level 2: Category chosen -> Hero banner + subcategory pills + active batches
  return (
    <main className={styles.page}>
      <CategoryHeroBanner
        category={selectedCategory}
        selectedSubcategoryId={activeFilters.subcategoryId}
        onSelectSubcategory={(subId) =>
          setFilterState({
            ...activeFilters,
            slug: categorySlug,
            subcategoryId: subId,
            pageIndex: 1,
          })
        }
        onBackToCategories={handleBackToCategories}
      />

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
                placeholder="Buscar por nombre"
                aria-label="Buscar lote por nombre"
                value={activeFilters.searchTerm}
                onChange={(event) =>
                  setFilterState({
                    ...activeFilters,
                    slug: categorySlug,
                    searchTerm: event.target.value,
                    pageIndex: 1,
                  })
                }
              />
            </div>

            <select
              className={styles.sortSelect}
              aria-label="Ordenar lotes por"
              value={activeFilters.sortBy}
              onChange={(event) =>
                setFilterState({
                  ...activeFilters,
                  slug: categorySlug,
                  sortBy: event.target.value as SortCriterion,
                })
              }
            >
              <option value="default">Ordenar por: Todos</option>
              <option value="price_asc">Menor precio</option>
              <option value="price_desc">Mayor precio</option>
              <option value="progress_desc">Mayor progreso</option>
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
            <Toast message="No pudimos cargar los lotes de esta categoría." variant="error" />
            <Button onClick={() => setAttempt((prev) => prev + 1)}>Reintentar</Button>
          </div>
        )}

        {currentResult?.page && sortedBatches.length === 0 && (
          <div className={styles.feedbackState}>
            <output>No hay lotes activos disponibles en esta categoría por el momento.</output>
          </div>
        )}

        {sortedBatches.length > 0 && (
          <ul className={styles.batchesGrid} aria-label="Lotes activos de la categoría">
            {sortedBatches.map((batch) => (
              <li key={batch.id}>
                <CatalogBatchCard batch={batch} onReserveClick={handleReserveClick} />
              </li>
            ))}
          </ul>
        )}

        {totalCount > PAGE_SIZE && (
          <Pagination
            currentPage={activeFilters.pageIndex}
            totalPages={Math.ceil(totalCount / PAGE_SIZE)}
            totalRecords={totalCount}
            pageSize={PAGE_SIZE}
            onPageChange={(newPage) =>
              setFilterState({
                ...activeFilters,
                slug: categorySlug,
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