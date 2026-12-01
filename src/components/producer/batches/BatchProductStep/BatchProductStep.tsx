import React, { useState, useMemo } from 'react';
import { Package, CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { SearchBar } from '@/components/common/SearchBar';
import { SortSelect } from '@/components/common/SortSelect';
import type { SortOption } from '@/components/common/SortSelect';
import { Pagination } from '@/components/common/Pagination';
import { Button } from '@/components/common/Button';
import { PRODUCT_CATEGORIES_TREE } from '@/constants/categories';
import type { ProductItemResponse } from '@/types/product/Product';
import styles from './BatchProductStep.module.css';

export interface BatchProductStepProps {
  /** Active base products owned by the authenticated producer. */
  readonly products: readonly ProductItemResponse[];
  /** Indicates whether the producer catalog is still loading. */
  readonly isLoading: boolean;
  /** Currently selected base product identifier, if any. */
  readonly selectedProductId: number | null;
  /** Emits the chosen base product and advances to step 2. */
  readonly onSelectProduct: (product: ProductItemResponse) => void;
}

const PRODUCT_SORT_OPTIONS: readonly SortOption[] = [
  { value: 'all', label: 'Todos' },
  { value: 'name_asc', label: 'Nombre (A - Z)' },
  { value: 'name_desc', label: 'Nombre (Z - A)' },
];

const ITEMS_PER_PAGE = 6;

const resolveCategoryNames = (
  categoryId?: number
): { category: string; subcategory: string } => {
  if (!categoryId) {
    return { category: 'General', subcategory: 'General' };
  }
  for (const parent of PRODUCT_CATEGORIES_TREE) {
    if (parent.id === categoryId) {
      return { category: parent.label, subcategory: parent.label };
    }
    const sub = parent.subcategories.find((item) => item.id === categoryId);
    if (sub) {
      return { category: parent.label, subcategory: sub.label };
    }
  }
  return { category: 'General', subcategory: 'General' };
};

/**
 * Step 1 of batch creation: selects a single active base product from the producer catalog.
 */
export const BatchProductStep: React.FC<BatchProductStepProps> = ({
  products,
  isLoading,
  selectedProductId,
  onSelectProduct,
}) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedSort, setSelectedSort] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);

  const filteredProducts = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const activeOnly = products.filter(
      (item) => (item.isActive ?? true) && item.name.toLowerCase().includes(query)
    );

    if (selectedSort === 'name_asc') {
      return [...activeOnly].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (selectedSort === 'name_desc') {
      return [...activeOnly].sort((a, b) => b.name.localeCompare(a.name));
    }
    return activeOnly;
  }, [products, searchTerm, selectedSort]);

  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  const handleSearchChange = (value: string): void => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  return (
    <section className={styles.stepSection} aria-labelledby="step-product-heading">
      <div className={styles.stepHeader}>
        <h2 id="step-product-heading" className={styles.stepTitle}>
          Elige el producto base
        </h2>
        <p className={styles.stepSubtitle}>
          Cada lote corresponde a un único producto activo de tu catálogo.
        </p>
      </div>

      <Card className={styles.cardContainer}>
        <div className={styles.toolbar}>
          <div className={styles.searchWrapper}>
            <SearchBar
              value={searchTerm}
              onChange={handleSearchChange}
              placeholder="Buscar por nombre"
            />
          </div>

          <SortSelect
            options={PRODUCT_SORT_OPTIONS}
            selectedValue={selectedSort}
            onChange={setSelectedSort}
            prefixLabel="Ordenar por :"
          />
        </div>

        {isLoading ? (
          <div className={styles.emptyState}>
            <p>Cargando tus productos activos...</p>
          </div>
        ) : paginatedProducts.length === 0 ? (
          <div className={styles.emptyState}>
            <p>No tienes productos activos disponibles para crear un lote.</p>
          </div>
        ) : (
          <div className={styles.listWrapper}>
            <div className={styles.tableHeader} aria-hidden="true">
              <span>Nombre</span>
              <span>Categoría</span>
              <span>Subcategoría / Unidad</span>
              <span />
            </div>

            {paginatedProducts.map((product) => {
              const { category, subcategory } = resolveCategoryNames(product.categoryId);
              const isSelected = selectedProductId === product.id;

              return (
                <article
                  key={product.id}
                  className={`${styles.productRow} ${isSelected ? styles.selectedRow : ''}`}
                >
                  <div className={styles.identityCell}>
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className={styles.thumbnail}
                        loading="lazy"
                      />
                    ) : (
                      <div className={styles.placeholderThumb} aria-hidden="true">
                        <Package size={24} />
                      </div>
                    )}

                    <div className={styles.nameBlock}>
                      <strong className={styles.productName}>{product.name}</strong>
                      <span className={styles.unitHint}>
                        Unidad base: {product.measurementUnit || 'Pieza'}
                      </span>
                    </div>
                  </div>

                  <div className={styles.metaCell}>
                    <span className={styles.mobileLabel}>Categoría:</span>
                    <span>{category}</span>
                  </div>

                  <div className={styles.metaCell}>
                    <span className={styles.mobileLabel}>Subcategoría:</span>
                    <span>{subcategory}</span>
                  </div>

                  <div className={styles.actionCell}>
                    <Button
                      variant={isSelected ? 'primary' : 'outline'}
                      onClick={() => onSelectProduct(product)}
                      className={styles.chooseButton}
                      aria-label={`Elegir ${product.name}`}
                    >
                      {isSelected ? (
                        <>
                          <CheckCircle2 size={18} aria-hidden="true" />
                          <span>Elegido</span>
                        </>
                      ) : (
                        'Elegir'
                      )}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <footer className={styles.paginationFooter}>
          <Pagination
            currentPage={currentPage}
            totalPages={Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE))}
            totalRecords={filteredProducts.length}
            pageSize={ITEMS_PER_PAGE}
            onPageChange={setCurrentPage}
          />
        </footer>
      </Card>
    </section>
  );
};

export default BatchProductStep;