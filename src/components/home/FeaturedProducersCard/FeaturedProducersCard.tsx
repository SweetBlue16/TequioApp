import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Avatar } from '@/components/common/Avatar';
import { Card } from '@/components/common/Card';
import styles from './FeaturedProducersCard.module.css';

export interface FeaturedProducerSummary {
  readonly producerId: number;
  readonly producerName: string;
  readonly avatarUrl?: string | null;
  readonly locality?: string | null;
  readonly completedBatchesCount?: number;
}

interface FeaturedProducersCardProps {
  readonly producers: readonly FeaturedProducerSummary[];
  readonly onSelectProducer: (producer: FeaturedProducerSummary) => void;
}

/**
 * Displays top community producers with generous spacing, full name readability, and active batch count.
 */
export const FeaturedProducersCard: React.FC<FeaturedProducersCardProps> = ({
  producers,
  onSelectProducer,
}) => {
  if (producers.length === 0) {
    return null;
  }

  return (
    <Card className={styles.card}>
      <div className={styles.topContent}>
        <div className={styles.headerBlock}>
          <h2 className={styles.title}>Productores destacados</h2>
          <p className={styles.subtitle}>
            Productores locales con mayor entrega comunitaria en la región.
          </p>
        </div>

        <ul className={styles.producersList}>
          {producers.map((producer) => (
            <li key={producer.producerId}>
              <button
                type="button"
                className={styles.producerButton}
                onClick={() => onSelectProducer(producer)}
              >
                <div className={styles.avatarBox}>
                  <Avatar
                    src={producer.avatarUrl}
                    altName={producer.producerName}
                  />
                </div>

                <div className={styles.producerMeta}>
                  <span className={styles.producerName}>{producer.producerName}</span>
                  {producer.locality && (
                    <span className={styles.producerLocality}>{producer.locality}</span>
                  )}
                  {typeof producer.completedBatchesCount === 'number' && (
                    <span className={styles.batchesBadge}>
                      {producer.completedBatchesCount}{' '}
                      {producer.completedBatchesCount === 1 ? 'lote activo' : 'lotes activos'}
                    </span>
                  )}
                </div>

                <ChevronRight size={20} color="#63584f" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </div>

      <p className={styles.footerNote}>
        Selecciona un productor para explorar todos sus lotes disponibles en la comunidad.
      </p>
    </Card>
  );
};

export default FeaturedProducersCard;