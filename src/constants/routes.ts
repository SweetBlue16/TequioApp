/**
 * Application route path constants.
 */
export const ROUTES = {
  PUBLIC: {
    HOME: '/',
    CATALOG: '/catalogo',
    BATCH_DETAIL: '/catalogo/lotes/:id',
    BATCH_CHECKOUT: '/catalogo/lotes/:id/apartar',
    CATEGORIES: '/categorias',
    CATEGORY_DETAIL: '/categorias/:slug',
    BECOME_PRODUCER: '/vendedores',
  },
  AUTH: {
    ROOT: '/auth/*',
    LOGIN: '/login',
    REGISTER: '/registro',
    VERIFY_ACCOUNT: '/verificar',
  },
  PRODUCER: {
    ROOT: '/panel-vendedor',
    PRODUCTS: '/panel-vendedor/productos',
    NEW_PRODUCT: '/panel-vendedor/productos/nuevo',
    BATCHES: '/panel-vendedor/lotes',
    BATCH_DETAIL: '/panel-vendedor/lotes/:id',
    NEW_BATCH: '/panel-vendedor/lotes/nuevo',
    EDIT_BATCH: '/panel-vendedor/lotes/edicion/:id',
    STATISTICS: '/panel-vendedor/estadisticas',
    VALIDATE_DELIVERY: '/panel-vendedor/validar-entrega',
    VALIDATE_DELIVERY_DETAIL: '/panel-vendedor/validar-entrega/:id',
  },
  BUYER: {
    MY_PURCHASES: '/mis-compras',
    CART: '/carrito',
    PROFILE: '/perfil',
  },
  ADMIN: {
    ROOT: '/admin',
    STATISTICS: '/admin/estadisticas',
    PROFILE: '/admin/perfil',
    DELIVERY_POINTS: '/admin/puntos-entrega',
    NEW_DELIVERY_POINT: '/admin/puntos-entrega/nuevo',
    EDIT_DELIVERY_POINT: '/admin/puntos-entrega/edicion/:id',
    AUTHENTICATE_USER: '/admin/autenticacion-usuarios',
    ADMINS: '/admin/administradores',
    NEW_ADMIN: '/admin/administradores/nuevo',
  },
  MASTER_ADMIN: {
    ROOT: '/adminMaestro',
  },
} as const;