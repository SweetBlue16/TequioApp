import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Package } from 'lucide-react';
import { SearchBar } from '@/components/common/SearchBar';
import type { PublicCatalogBatch } from '@/types/batch/Batch';
import styles from './PublicBatchSearchBar.module.css';

interface PublicBatchSearchBarProps {
  /** Pool of active batches searched in real time (mock or fetched). */
  readonly batches: readonly PublicCatalogBatch[];
  /** Triggered when the user clicks a specific batch preview item. */
  readonly onSelectBatch: (batchId: number) => void;
  /** Triggered when the user submits the search via Enter or "Ver todos". */
  readonly onSearchSubmit?: (query: string) => void;
  readonly placeholder?: string;
}

const MAX_DROPDOWN_ITEMS = 5;

const formatReferencePrice = (price: number | null): string => {
  if (price === null || Number.isNaN(price)) {
    return 'Ver paquetes';
  }
  return `Desde $${price.toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

/**
 * Wraps the common SearchBar to provide live batch autocomplete with thumbnail and base price.
 */
export const PublicBatchSearchBar: React.FC<PublicBatchSearchBarProps> = ({
  batches,
  onSelectBatch,
  onSearchSubmit,
  placeholder = 'Buscar lotes por nombre, producto o comunidad...',
}) => {
  const [query, setQuery] = useState<string>('');
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const normalizedQuery = query.trim().toLowerCase();

  const matchingBatches = useMemo(() => {
    if (!normalizedQuery) {
      return [];
    }

    return batches
      .filter((batch) => {
        const nameMatch = batch.batchName.toLowerCase().includes(normalizedQuery);
        const productMatch = batch.baseProductName?.toLowerCase().includes(normalizedQuery);
        const cityMatch = batch.deliveryPointCity?.toLowerCase().includes(normalizedQuery);
        return Boolean(nameMatch || productMatch || cityMatch);
      })
      .slice(0, MAX_DROPDOWN_ITEMS);
  }, [batches, normalizedQuery]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent): void => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!normalizedQuery) {
      return;
    }
    setIsOpen(false);
    onSearchSubmit?.(query.trim());
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const handlePickItem = (batchId: number): void => {
    setIsOpen(false);
    onSelectBatch(batchId);
  };

  return (
    <div
      ref={containerRef}
      className={styles.wrapper}
      onFocus={() => setIsOpen(true)}
      onKeyDown={handleKeyDown}
    >
      <form role="search" onSubmit={handleFormSubmit}>
        <SearchBar
          value={query}
          onChange={(value) => {
            setQuery(value);
            setIsOpen(true);
          }}
          placeholder={placeholder}
        />
      </form>

      {isOpen && normalizedQuery.length > 0 && (
        <div className={styles.dropdown} role="region" aria-label="Resultados sugeridos de lotes">
          {matchingBatches.length === 0 ? (
            <p className={styles.emptyState}>
              No encontramos lotes activos para &ldquo;{query.trim()}&rdquo;.
            </p>
          ) : (
            <>
              <ul className={styles.resultsList}>
                {matchingBatches.map((batch) => {
                  const subLabel = [batch.producerName, batch.deliveryPointCity]
                    .filter(Boolean)
                    .join(' • ');

                  return (
                    <li key={batch.id}>
                      <button
                        type="button"
                        className={styles.resultButton}
                        onClick={() => handlePickItem(batch.id)}
                      >
                        {batch.baseProductImageUrl ? (
                          <img
                            src={batch.baseProductImageUrl}
                            alt=""
                            aria-hidden="true"
                            className={styles.thumbnail}
                          />
                        ) : (
                          <span className={styles.thumbnailFallback} aria-hidden="true">
                            <Package size={20} />
                          </span>
                        )}

                        <span className={styles.itemInfo}>
                          <span className={styles.itemTitle}>{batch.batchName}</span>
                          {subLabel && <span className={styles.itemMeta}>{subLabel}</span>}
                        </span>

                        <span className={styles.priceColumn}>
                          <span className={styles.itemPrice}>
                            {formatReferencePrice(batch.minPackagePrice)}
                          </span>
                          <span className={styles.itemProgress}>
                            {batch.currentProgressPercentage}% meta
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {onSearchSubmit && (
                <button
                  type="button"
                  className={styles.viewAllButton}
                  onClick={() => {
                    setIsOpen(false);
                    onSearchSubmit(query.trim());
                  }}
                >
                  Ver todos los resultados en el catálogo
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default PublicBatchSearchBar;