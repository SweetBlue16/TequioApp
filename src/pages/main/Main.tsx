import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CatalogBatchCard } from '@/components/catalog/CatalogBatchCard/CatalogBatchCard';
import { Toast } from '@/components/common/Toast';
import { PublicBatchSearchBar } from '@/components/home/PublicBatchSearchBar/PublicBatchSearchBar';
import { FeaturedBatchesHero } from '@/components/home/FeaturedBatchesHero/FeaturedBatchesHero';
import { FeaturedCategoriesStrip } from '@/components/home/FeaturedCategoriesStrip/FeaturedCategoriesStrip';
import {
  FeaturedProducersCard,
  type FeaturedProducerSummary,
} from '@/components/home/FeaturedProducersCard/FeaturedProducersCard';
import { JoinTequioModal } from '@/components/home/JoinTequioModal';
import { ROUTES } from '@/constants/routes';
import {
  PRODUCT_CATEGORIES_TREE,
  type ParentCategoryGroup,
} from '@/constants/categories';
import { useSession } from '@/contexts/AuthContext';
import { batchService } from '@/services/batches/BatchService';
import type { PublicCatalogBatch } from '@/types/batch/Batch';
import styles from './Main.module.css';

const PUBLIC_HOME_FETCH_SIZE = 60;
const INITIAL_VISIBLE_BATCHES = 6;
const BATCHES_INCREMENT_STEP = 6;
const MAX_HERO_SLIDES = 5;
const MAX_FEATURED_PRODUCERS = 6;
const MAX_TOP_CATEGORIES = 3;

const buildBatchDetailPath = (batchId: number): string =>
  ROUTES.PUBLIC.BATCH_DETAIL.replace(':id', String(batchId));

const buildBatchCheckoutPath = (batchId: number): string =>
  ROUTES.PUBLIC.BATCH_CHECKOUT.replace(':id', String(batchId));

const isNotExpired = (deadlineIso: string): boolean => {
  const parsed = new Date(deadlineIso).getTime();
  return Number.isNaN(parsed) || parsed > Date.now();
};

const getTopPurchasedCategories = (
  batches: readonly PublicCatalogBatch[]
): ParentCategoryGroup[] => {
  const demandByParentId = new Map<number, number>();

  for (const batch of batches) {
    const parent = PRODUCT_CATEGORIES_TREE.find(
      (cat) =>
        cat.id === batch.categoryId ||
        cat.subcategories.some((sub) => sub.id === batch.categoryId)
    );
    if (!parent) continue;

    const weight = (batch.soldQuantity ?? 0) + 1;
    demandByParentId.set(parent.id, (demandByParentId.get(parent.id) ?? 0) + weight);
  }

  return [...PRODUCT_CATEGORIES_TREE]
    .sort((a, b) => (demandByParentId.get(b.id) ?? 0) - (demandByParentId.get(a.id) ?? 0))
    .slice(0, MAX_TOP_CATEGORIES);
};

const extractFeaturedProducers = (
  batches: readonly PublicCatalogBatch[]
): FeaturedProducerSummary[] => {
  const byProducer = new Map<
    number,
    {
      producerId: number;
      producerName: string;
      locality: string;
      activeCount: number;
    }
  >();

  for (const batch of batches) {
    if (!batch.producerId) continue;

    const existing = byProducer.get(batch.producerId);
    if (existing) {
      existing.activeCount += 1;
    } else {
      byProducer.set(batch.producerId, {
        producerId: batch.producerId,
        producerName: batch.producerName || 'Productor local',
        locality: batch.deliveryPointCity,
        activeCount: 1,
      });
    }
  }

  return Array.from(byProducer.values())
    .sort((a, b) => b.activeCount - a.activeCount)
    .slice(0, MAX_FEATURED_PRODUCERS)
    .map((item) => ({
      producerId: item.producerId,
      producerName: item.producerName,
      locality: item.locality,
      completedBatchesCount: item.activeCount,
    }));
};

export const Main: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, session } = useSession();

  const [activeBatches, setActiveBatches] = useState<readonly PublicCatalogBatch[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [ownBatchWarning, setOwnBatchWarning] = useState<string | null>(null);
  const [guestTargetBatch, setGuestTargetBatch] = useState<PublicCatalogBatch | null>(null);
  const [seasonalLimit, setSeasonalLimit] = useState<number>(INITIAL_VISIBLE_BATCHES);
  const [closingLimit, setClosingLimit] = useState<number>(INITIAL_VISIBLE_BATCHES);

  useEffect(() => {
    const controller = new AbortController();

    batchService
      .getPublicActiveBatches({ page: 1, pageSize: PUBLIC_HOME_FETCH_SIZE }, controller.signal)
      .then((response) => {
        const validItems = response.items.filter((item) => isNotExpired(item.deadline));
        setActiveBatches(validItems);
      })
      .catch((error: unknown) => {
        if ((error as { name?: string })?.name === 'CanceledError' || controller.signal.aborted) {
          return;
        }
        console.error('Error al cargar lotes activos en inicio:', error);
        setErrorMessage('No pudimos cargar los lotes comunitarios. Intenta de nuevo más tarde.');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  const heroBatches = useMemo(
    () =>
      [...activeBatches]
        .sort((a, b) => b.currentProgressPercentage - a.currentProgressPercentage)
        .slice(0, MAX_HERO_SLIDES),
    [activeBatches]
  );

  const topCategories = useMemo(
    () => getTopPurchasedCategories(activeBatches),
    [activeBatches]
  );

  const allSeasonalBatches = useMemo(
    () =>
      [...activeBatches].sort(
        (a, b) =>
          new Date(b.publicationDate).getTime() - new Date(a.publicationDate).getTime()
      ),
    [activeBatches]
  );

  const visibleSeasonalBatches = useMemo(
    () => allSeasonalBatches.slice(0, seasonalLimit),
    [allSeasonalBatches, seasonalLimit]
  );

  const allClosingSoonBatches = useMemo(
    () =>
      [...activeBatches].sort(
        (a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
      ),
    [activeBatches]
  );

  const visibleClosingSoonBatches = useMemo(
    () => allClosingSoonBatches.slice(0, closingLimit),
    [allClosingSoonBatches, closingLimit]
  );

  const featuredProducers = useMemo(
    () => extractFeaturedProducers(activeBatches),
    [activeBatches]
  );

  const handleOpenBatchDetail = (batchId: number): void => {
    navigate(buildBatchDetailPath(batchId));
  };

  const handleReserveBatch = (batchId: number): void => {
    const found = activeBatches.find((item) => item.id === batchId) ?? null;

    if (!isAuthenticated || !session) {
      setGuestTargetBatch(found);
      return;
    }

    if (
      found?.producerId !== undefined &&
      Number(session.userId) === Number(found.producerId)
    ) {
      setOwnBatchWarning(
        'Es tu propio lote, no puedes apartar paquetes de tu propia producción.'
      );
      return;
    }

    navigate(buildBatchCheckoutPath(batchId));
  };

  const handleSearchSubmit = (searchQuery: string): void => {
    navigate(`${ROUTES.PUBLIC.CATALOG}?q=${encodeURIComponent(searchQuery)}`);
  };

  const handleSelectCategory = (category: ParentCategoryGroup): void => {
    navigate(`${ROUTES.PUBLIC.CATALOG}?categoria=${encodeURIComponent(category.slug)}`);
  };

  const handleSelectProducer = (producer: FeaturedProducerSummary): void => {
    navigate(`${ROUTES.PUBLIC.CATALOG}?productor=${encodeURIComponent(producer.producerName)}`);
  };

  const handleGuestRedirect = (authRoute: string): void => {
    const returnPath = guestTargetBatch
      ? buildBatchCheckoutPath(guestTargetBatch.id)
      : ROUTES.PUBLIC.HOME;

    setGuestTargetBatch(null);
    navigate(authRoute, { state: { from: returnPath } });
  };

  return (
    <main className={styles.pageWrapper}>
      <div className={styles.container}>
        <header className={styles.searchHeader}>
          <PublicBatchSearchBar
            batches={activeBatches}
            onSelectBatch={handleOpenBatchDetail}
            onSearchSubmit={handleSearchSubmit}
          />
        </header>

        {isLoading ? (
          <div className={styles.loadingState} role="status" aria-live="polite">
            Cargando cosechas y lotes comunitarios...
          </div>
        ) : heroBatches.length > 0 ? (
          <FeaturedBatchesHero
            batches={heroBatches}
            onSelectBatch={handleOpenBatchDetail}
            onReserveBatch={handleReserveBatch}
          />
        ) : (
          <div className={styles.emptyBanner}>
            Aún no hay lotes activos publicados en este momento. ¡Vuelve pronto!
          </div>
        )}

        <div className={styles.mainGrid}>
          <div className={styles.leftColumn}>
            <FeaturedCategoriesStrip
              categories={topCategories}
              maxVisible={MAX_TOP_CATEGORIES}
              onSelectCategory={handleSelectCategory}
              onViewAllCategories={() => navigate(ROUTES.PUBLIC.CATALOG)}
            />

            <section className={styles.batchSection} aria-labelledby="seasonal-batches-heading">
              <div className={styles.sectionHeader}>
                <h2 id="seasonal-batches-heading" className={styles.sectionTitle}>
                  Productos de temporada
                </h2>
                <button
                  type="button"
                  className={styles.seeMoreLink}
                  onClick={() => navigate(ROUTES.PUBLIC.CATALOG)}
                >
                  Ver catálogo completo
                </button>
              </div>

              {isLoading ? (
                <div className={styles.emptyCard}>Cargando productos de temporada...</div>
              ) : visibleSeasonalBatches.length === 0 ? (
                <div className={styles.emptyCard}>
                  No hay productos de temporada disponibles por ahora.
                </div>
              ) : (
                <>
                  <div className={styles.cardsGrid}>
                    {visibleSeasonalBatches.map((batch) => (
                      <CatalogBatchCard
                        key={batch.id}
                        batch={batch}
                        onReserveClick={handleOpenBatchDetail}
                      />
                    ))}
                  </div>

                  {seasonalLimit < allSeasonalBatches.length && (
                    <div className={styles.loadMoreWrapper}>
                      <button
                        type="button"
                        className={styles.loadMoreButton}
                        onClick={() =>
                          setSeasonalLimit((prev) => prev + BATCHES_INCREMENT_STEP)
                        }
                      >
                        Mostrar más lotes ({allSeasonalBatches.length - seasonalLimit} restantes)
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>

            <section className={styles.batchSection} aria-labelledby="closing-soon-heading">
              <div className={styles.sectionHeader}>
                <h2 id="closing-soon-heading" className={styles.sectionTitle}>
                  ¡A punto de cerrar!
                </h2>
                <button
                  type="button"
                  className={styles.seeMoreLink}
                  onClick={() => navigate(`${ROUTES.PUBLIC.CATALOG}?orden=deadline_asc`)}
                >
                  Ver todos
                </button>
              </div>

              {isLoading ? (
                <div className={styles.emptyCard}>Cargando lotes por cerrar...</div>
              ) : visibleClosingSoonBatches.length === 0 ? (
                <div className={styles.emptyCard}>
                  No hay lotes próximos a cerrar en este momento.
                </div>
              ) : (
                <>
                  <div className={styles.cardsGrid}>
                    {visibleClosingSoonBatches.map((batch) => (
                      <CatalogBatchCard
                        key={batch.id}
                        batch={batch}
                        onReserveClick={handleOpenBatchDetail}
                      />
                    ))}
                  </div>

                  {closingLimit < allClosingSoonBatches.length && (
                    <div className={styles.loadMoreWrapper}>
                      <button
                        type="button"
                        className={styles.loadMoreButton}
                        onClick={() =>
                          setClosingLimit((prev) => prev + BATCHES_INCREMENT_STEP)
                        }
                      >
                        Mostrar más lotes ({allClosingSoonBatches.length - closingLimit} restantes)
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>

          <aside className={styles.rightSidebar} aria-label="Productores destacados">
            <FeaturedProducersCard
              producers={featuredProducers}
              onSelectProducer={handleSelectProducer}
            />
          </aside>
        </div>
      </div>

      <JoinTequioModal
        isOpen={guestTargetBatch !== null}
        batchName={guestTargetBatch?.batchName}
        onClose={() => setGuestTargetBatch(null)}
        onGoToRegister={() => handleGuestRedirect(ROUTES.AUTH.REGISTER)}
        onGoToLogin={() => handleGuestRedirect(ROUTES.AUTH.LOGIN)}
      />

      {ownBatchWarning && (
        <Toast
          message={ownBatchWarning}
          variant="error"
          onClose={() => setOwnBatchWarning(null)}
        />
      )}

      {errorMessage && (
        <Toast
          message={errorMessage}
          variant="error"
          onClose={() => setErrorMessage(null)}
        />
      )}
    </main>
  );
};

export default Main;