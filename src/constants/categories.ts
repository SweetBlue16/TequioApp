import logoAlimFrescos from '@/assets/icons/common/categories/logoAlimFrescos.png';
import logoCafeDerivados from '@/assets/icons/common/categories/logoCafeDerivados.png';
import logoLacteosEmbutidos from '@/assets/icons/common/categories/logoLacteosEmbutidos.png';
import logoConservasSalsas from '@/assets/icons/common/categories/logoConservasSalasEndulzantes.png';
import logoAbarrotesGranos from '@/assets/icons/common/categories/logoAbarrotesGranos.png';
import logoArtesanias from '@/assets/icons/common/categories/logoArtesaniasManufactura.png';
import logoViveros from '@/assets/icons/common/categories/logoViverosFloricultura.png';
import logoCuidadoPersonal from '@/assets/icons/common/categories/logoCuidadoPersonal.png';

/**
 * Contract representing an individual category or subcategory option.
 */
export interface CategoryOption {
  readonly id: number;
  readonly label: string;
}

/**
 * Contract representing a parent category grouping its icon, URL slug, and corresponding subcategories.
 */
export interface ParentCategoryGroup {
  readonly id: number;
  readonly slug: string;
  readonly label: string;
  readonly iconSrc: string;
  readonly subcategories: readonly CategoryOption[];
}

/**
 * Standard measurement units supported by the catalog according to RN-01.
 */
export const MEASUREMENT_UNITS: readonly CategoryOption[] = [
  { id: 1, label: 'Kilogramo (kg)' },
  { id: 2, label: 'Gramo (g)' },
  { id: 3, label: 'Litro (L)' },
  { id: 4, label: 'Mililitro (ml)' },
  { id: 5, label: 'Pieza' },
  { id: 6, label: 'Manojo' },
  { id: 7, label: 'Frasco' },
  { id: 8, label: 'Bolsa / Paquete' },
] as const;

/**
 * Official hierarchical category tree matching database seed records (01_InitTequio.sql).
 */
export const PRODUCT_CATEGORIES_TREE: readonly ParentCategoryGroup[] = [
  {
    id: 1,
    slug: 'alimentos-frescos',
    label: 'Alimentos Frescos y Agroecológicos',
    iconSrc: logoAlimFrescos,
    subcategories: [
      { id: 2, label: 'Frutas y Cítricos' },
      { id: 3, label: 'Hortalizas y Verduras' },
      { id: 4, label: 'Hongos y Setas' },
    ],
  },
  {
    id: 5,
    slug: 'cafe-y-derivados',
    label: 'Café y Derivados',
    iconSrc: logoCafeDerivados,
    subcategories: [
      { id: 6, label: 'Café en grano' },
      { id: 7, label: 'Café molido' },
      { id: 8, label: 'Licores y cremas de café' },
    ],
  },
  {
    id: 9,
    slug: 'lacteos-y-embutidos',
    label: 'Lácteos y Embutidos',
    iconSrc: logoLacteosEmbutidos,
    subcategories: [
      { id: 10, label: 'Quesos' },
      { id: 11, label: 'Embutidos y carnes ahumadas' },
    ],
  },
  {
    id: 12,
    slug: 'conservas-salsas-endulzantes',
    label: 'Conservas, Salsas y Endulzantes',
    iconSrc: logoConservasSalsas,
    subcategories: [
      { id: 13, label: 'Salsas y chiles secos' },
      { id: 14, label: 'Miel y derivados' },
      { id: 15, label: 'Dulces típicos y mermeladas' },
    ],
  },
  {
    id: 16,
    slug: 'abarrotes-y-granos',
    label: 'Abarrotes y Granos',
    iconSrc: logoAbarrotesGranos,
    subcategories: [
      { id: 17, label: 'Frijol, arroz y semillas' },
      { id: 18, label: 'Piloncillo y especias' },
      { id: 19, label: 'Panadería tradicional' },
    ],
  },
  {
    id: 20,
    slug: 'artesanias-manufactura-local',
    label: 'Artesanías y Manufactura Local',
    iconSrc: logoArtesanias,
    subcategories: [
      { id: 21, label: 'Alfarería y cerámica' },
      { id: 22, label: 'Talabartería y cuero' },
      { id: 23, label: 'Textiles y ropa' },
      { id: 24, label: 'Juguetes tradicionales' },
    ],
  },
  {
    id: 25,
    slug: 'viveros-y-floricultura',
    label: 'Viveros y Floricultura',
    iconSrc: logoViveros,
    subcategories: [
      { id: 26, label: 'Plantas de ornato' },
      { id: 27, label: 'Árboles frutales y maderables' },
      { id: 28, label: 'Tierra y abonos orgánicos' },
    ],
  },
  {
    id: 29,
    slug: 'cuidado-personal-herbolaria',
    label: 'Cuidado Personal y Herbolaria',
    iconSrc: logoCuidadoPersonal,
    subcategories: [
      { id: 30, label: 'Jabones artesanales' },
      { id: 31, label: 'Extractos y aceites esenciales' },
    ],
  },
] as const;