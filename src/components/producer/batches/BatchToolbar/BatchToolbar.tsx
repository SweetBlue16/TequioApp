import React from 'react';
import { Button } from '@/components/common/Button';
import { SearchBar } from '@/components/common/SearchBar';
import { SortSelect } from '@/components/common/SortSelect';
import type { SortOption } from '@/components/common/SortSelect';
import styles from './BatchToolbar.module.css';

export interface BatchToolbarProps {
  /** Current search query string. */
  readonly searchTerm: string;
  /** Callback triggered when the search input changes. */
  readonly onSearchChange: (value: string) => void;
  /** Currently selected sort option value. */
  readonly selectedSort: string;
  /** Callback triggered when the sort selector changes. */
  readonly onSortChange: (value: string) => void;
  /** Available sorting criteria. */
  readonly sortOptions: readonly SortOption[];
  /** Optional handler to create a new batch; when omitted, the add button is hidden. */
  readonly onAddBatch?: () => void;
  /** Optional placeholder text for the search input. */
  readonly searchPlaceholder?: string;
}

/**
 * Responsive action bar pairing an optional "Agregar nuevo lote" CTA with search and sort controls.
 */
export const BatchToolbar: React.FC<BatchToolbarProps> = ({
  searchTerm,
  onSearchChange,
  selectedSort,
  onSortChange,
  sortOptions,
  onAddBatch,
  searchPlaceholder = 'Buscar por nombre',
}) => {
  return (
    <div className={styles.toolbar}>
      {onAddBatch && (
        <Button variant="primary" onClick={onAddBatch} className={styles.addButton}>
          Agregar nuevo lote
        </Button>
      )}

      <div className={styles.filtersGroup}>
        <div className={styles.searchWrapper}>
          <SearchBar
            value={searchTerm}
            onChange={onSearchChange}
            placeholder={searchPlaceholder}
          />
        </div>

        <SortSelect
          options={sortOptions}
          selectedValue={selectedSort}
          onChange={onSortChange}
          prefixLabel="Ordenar por :"
        />
      </div>
    </div>
  );
};

export default BatchToolbar;