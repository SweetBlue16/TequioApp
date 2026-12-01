import React from 'react';
import styles from './BatchProgressBar.module.css';

export interface BatchProgressBarProps {
  /** Current accumulated reservation percentage (0 to 100). */
  readonly percentage: number;
  /** Target minimum goal percentage used to compute color proximity (default 100). */
  readonly goalPercentage?: number;
  /** Optional minimum goal threshold marker (0 to 100), displayed on detail views. */
  readonly goalMarkerPercentage?: number;
  /** Whether to show the "Barra de progreso" caption above the track. */
  readonly showLabel?: boolean;
  /** Track height variant. */
  readonly size?: 'sm' | 'md';
  /** Expands the progress bar to fill its parent container width. */
  readonly fullWidth?: boolean;
}

type ProgressTone = 'low' | 'medium' | 'high';

const resolveProgressTone = (percentage: number, goalPercentage: number): ProgressTone => {
  if (goalPercentage <= 0) {
    return 'high';
  }
  const ratio = percentage / goalPercentage;
  if (ratio < 0.5) {
    return 'low';
  }
  if (ratio < 0.9) {
    return 'medium';
  }
  return 'high';
};

/**
 * Renders the horizontal progress bar whose color shifts dynamically from red to orange
 * to green as batch reservations approach the minimum goal.
 */
export const BatchProgressBar: React.FC<BatchProgressBarProps> = ({
  percentage,
  goalPercentage = 100,
  goalMarkerPercentage,
  showLabel = true,
  size = 'sm',
  fullWidth = false,
}) => {
  const clampedPercentage = Math.min(100, Math.max(0, Math.round(percentage)));
  const clampedMarker =
    goalMarkerPercentage !== undefined
      ? Math.min(100, Math.max(0, Math.round(goalMarkerPercentage)))
      : undefined;

  const tone = resolveProgressTone(clampedPercentage, goalPercentage);

  const toneClassMap: Record<ProgressTone, string> = {
    low: styles.fillLow,
    medium: styles.fillMedium,
    high: styles.fillHigh,
  };

  return (
    <div className={`${styles.wrapper} ${fullWidth ? styles.fullWidth : ''}`.trim()}>
      {showLabel && <span className={styles.label}>Barra de progreso</span>}

      <div
        className={`${styles.track} ${size === 'md' ? styles.trackMd : styles.trackSm}`}
        role="progressbar"
        aria-valuenow={clampedPercentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Progreso del lote: ${clampedPercentage}%`}
      >
        <div
          className={`${styles.fill} ${toneClassMap[tone]}`}
          style={{ width: `${clampedPercentage}%` }}
        >
          {clampedPercentage >= 18 && (
            <span className={styles.percentageText}>{clampedPercentage}%</span>
          )}
        </div>

        {clampedPercentage < 18 && (
          <span className={styles.percentageTextOutside}>{clampedPercentage}%</span>
        )}

        {clampedMarker !== undefined && (
          <span
            className={styles.goalMarker}
            style={{ left: `${clampedMarker}%` }}
            title={`Meta mínima: ${clampedMarker}%`}
            aria-hidden="true"
          />
        )}
      </div>
    </div>
  );
};

export default BatchProgressBar;