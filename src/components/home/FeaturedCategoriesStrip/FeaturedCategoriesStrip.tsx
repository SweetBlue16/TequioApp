import React from 'react';
import { ChevronRight } from 'lucide-react';
import {
  PRODUCT_CATEGORIES_TREE,
  type ParentCategoryGroup,
} from '@/constants/categories';
import styles from './FeaturedCategoriesStrip.module.css';

interface FeaturedCategoriesStripProps {
  /** Optional ranked list of parent categories (e.g., top 3 most purchased). */
  readonly categories?: readonly ParentCategoryGroup[];
  /** Triggered when the user selects one of the main category pills. */
  readonly onSelectCategory: (category: ParentCategoryGroup) => void;
  /** Optional trigger to view the full 8-category catalog grid. */
  readonly onViewAllCategories?: () => void;
  /** Maximum number of category pills displayed on the home strip. */
  readonly maxVisible?: number;
}

/**
 * Horizontal pill strip of the top 3 primary Tequio product categories.
 */
export const FeaturedCategoriesStrip: React.FC<FeaturedCategoriesStripProps> = ({
  categories = PRODUCT_CATEGORIES_TREE,
  onSelectCategory,
  onViewAllCategories,
  maxVisible = 3,
}) => {
  const visibleCategories = categories.slice(0, maxVisible);

  return (
    <section className={styles.container} aria-labelledby="home-categories-heading">
      <div className={styles.headerRow}>
        <h2 id="home-categories-heading" className={styles.title}>
          Categorías principales
        </h2>

        {onViewAllCategories && (
          <button
            type="button"
            className={styles.viewAllButton}
            onClick={onViewAllCategories}
          >
            Ver todas
          </button>
        )}
      </div>

      <ul className={styles.pillsList}>
        {visibleCategories.map((category) => (
          <li key={category.id}>
            <button
              type="button"
              className={styles.pillButton}
              onClick={() => onSelectCategory(category)}
            >
              {category.iconSrc && (
                <img
                  src={category.iconSrc}
                  alt=""
                  aria-hidden="true"
                  className={styles.categoryIcon}
                />
              )}
              <span>{category.label}</span>
              <ChevronRight size={17} strokeWidth={2.5} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default FeaturedCategoriesStrip;