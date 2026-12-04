import React from 'react';
import { ArrowLeft } from 'lucide-react';
import type { ParentCategoryGroup } from '@/constants/categories';

import bgAlimFrescos from '@/assets/images/categories/fondo_alimfrescosyagroecologicos.jpeg';
import bgCafeDerivados from '@/assets/images/categories/fondo_cafeyderivados.jpeg';
import bgLacteosEmbutidos from '@/assets/images/categories/fondo_lacteosembutidos.jpeg';
import bgConservasSalsas from '@/assets/images/categories/fondo_conservassalsasendulzantes.jpeg';
import bgAbarrotesGranos from '@/assets/images/categories/fondo_abarrotesygranos.jpeg';
import bgArtesanias from '@/assets/images/categories/fondo_artesaniasymanufacturalocal.jpeg';
import bgViveros from '@/assets/images/categories/fondo_viverosfloricultura.jpeg';
import bgCuidadoPersonal from '@/assets/images/categories/fondo_cuidadopersonalherbolaria.jpeg';

import styles from './CategoryHeroBanner.module.css';

interface CategoryHeroBannerProps {
  readonly category: ParentCategoryGroup;
  readonly selectedSubcategoryId: number | null;
  readonly onSelectSubcategory: (subcategoryId: number | null) => void;
  readonly onBackToCategories: () => void;
}

const CATEGORY_BANNER_BACKGROUNDS: Record<string, string> = {
  'alimentos-frescos': bgAlimFrescos,
  'cafe-y-derivados': bgCafeDerivados,
  'lacteos-y-embutidos': bgLacteosEmbutidos,
  'conservas-salsas-endulzantes': bgConservasSalsas,
  'abarrotes-y-granos': bgAbarrotesGranos,
  'artesanias-manufactura-local': bgArtesanias,
  'viveros-y-floricultura': bgViveros,
  'cuidado-personal-herbolaria': bgCuidadoPersonal,
};

/**
 * Displays the category visual hero banner alongside quick subcategory filter pills.
 */
export const CategoryHeroBanner: React.FC<CategoryHeroBannerProps> = ({
  category,
  selectedSubcategoryId,
  onSelectSubcategory,
  onBackToCategories,
}) => {
  const backgroundUrl =
    CATEGORY_BANNER_BACKGROUNDS[category.slug] ?? bgAlimFrescos;

  return (
    <section className={styles.section} aria-labelledby="selected-category-title">
      <div
        className={styles.banner}
        style={{ backgroundImage: `url("${backgroundUrl}")` }}
      >
        <div className={styles.overlay} aria-hidden="true" />
        <div className={styles.bannerInner}>
          <button
            type="button"
            className={styles.backButton}
            onClick={onBackToCategories}
          >
            <ArrowLeft size={18} aria-hidden="true" />
            <span>Todas las categorías</span>
          </button>

          <div className={styles.titleRow}>
            <h1 id="selected-category-title" className={styles.categoryTitle}>
              {category.label}
            </h1>
          </div>
        </div>
      </div>

      <div className={styles.pillsBar} role="group" aria-label="Filtrar por subcategoría">
        <button
          type="button"
          className={`${styles.pill} ${selectedSubcategoryId === null ? styles.pillActive : ''}`}
          aria-pressed={selectedSubcategoryId === null}
          onClick={() => onSelectSubcategory(null)}
        >
          Todos
        </button>

        {category.subcategories.map((sub) => {
          const isActive = selectedSubcategoryId === sub.id;
          return (
            <button
              key={sub.id}
              type="button"
              className={`${styles.pill} ${isActive ? styles.pillActive : ''}`}
              aria-pressed={isActive}
              onClick={() => onSelectSubcategory(sub.id)}
            >
              {sub.label}
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default CategoryHeroBanner;