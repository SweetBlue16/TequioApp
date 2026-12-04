import React from 'react';
import { PRODUCT_CATEGORIES_TREE, type ParentCategoryGroup } from '@/constants/categories';
import styles from './CategoryGrid.module.css';

interface CategoryGridProps {
  readonly onSelectCategory: (category: ParentCategoryGroup) => void;
}

/**
 * Displays the 8 official Tequio parent categories as accessible illustrated cards.
 */
export const CategoryGrid: React.FC<CategoryGridProps> = ({ onSelectCategory }) => {
  return (
    <section className={styles.wrapper} aria-labelledby="categories-grid-title">
      <header className={styles.header}>
        <h1 id="categories-grid-title" className={styles.title}>
          Categorías
        </h1>
        <p className={styles.subtitle}>
          Elige una categoría para explorar los lotes comunitarios disponibles en tu región.
        </p>
      </header>

      <div className={styles.grid}>
        {PRODUCT_CATEGORIES_TREE.map((category) => {
          const previewText = category.subcategories.map((sub) => sub.label).join(' • ');

          return (
            <button
              key={category.id}
              type="button"
              className={styles.card}
              onClick={() => onSelectCategory(category)}
              aria-label={`Explorar categoría ${category.label}`}
            >
              <span className={styles.iconCircle} aria-hidden="true">
                <img src={category.iconSrc} alt="" className={styles.iconImage} />
              </span>
              <h2 className={styles.cardTitle}>{category.label}</h2>
              <p className={styles.subcategoriesHint}>{previewText}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default CategoryGrid;