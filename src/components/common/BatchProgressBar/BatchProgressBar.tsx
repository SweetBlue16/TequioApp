import React from 'react';
import styles from './BatchProgressBar.module.css';

export interface BatchProgressBarProps {
  /** Current progress percentage (0 - 100). */
  readonly percentage: number;
  /** Minimum goal percentage threshold marker (0 - 100). */
  readonly goalPercentage?: number;
  /** Explicit override for the goal marker position (0 - 100). */
  readonly goalMarkerPercentage?: number;
  /** Optional text rendered above the goal marker (e.g. "59% (20 paq.)"). */
  readonly goalMarkerLabel?: string;
  /** Shows the numeric percentage inside/beside the track. */
  readonly showLabel?: boolean;
  /** Compact size for table rows vs standard size for detail view. */
  readonly size?: 'sm' | 'md';
  /** Expands container width to 100% instead of capping at 320px. */
  readonly fullWidth?: boolean;
}

const resolveFillClass = (percentage: number, goalPercentage: number): string => {
  if (percentage >= goalPercentage) return styles.fillHigh;
  if (percentage >= goalPercentage * 0.5) return styles.fillMedium;
  return styles.fillLow;
};

/**
 * Progress bar with dynamic color gradient and minimum community goal marker.
 */
export const BatchProgressBar: React.FC<BatchProgressBarProps> = ({
  percentage,
  goalPercentage = 100,
  goalMarkerPercentage,
  goalMarkerLabel,
  showLabel = true,
  size = 'md',
  fullWidth = false,
}) => {
  const clampedProgress = Math.max(0, Math.min(100, percentage));
  const clampedGoal = Math.max(
    0,
    Math.min(100, goalMarkerPercentage ?? goalPercentage)
  );
  const fillClass = resolveFillClass(clampedProgress, clampedGoal);
  const isLabelInside = clampedProgress >= 18;

  return (
    <div
      className={`${styles.wrapper} ${fullWidth ? styles.fullWidth : ''} ${
        goalMarkerLabel ? styles.wrapperWithMarkerLabel : ''
      }`}
    >
      <div
        className={`${styles.track} ${size === 'sm' ? styles.trackSm : styles.trackMd}`}
        role="progressbar"
        aria-valuenow={clampedProgress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`${styles.fill} ${fillClass}`}
          style={{ width: `${Math.max(clampedProgress, clampedProgress > 0 ? 4 : 3)}%` }}
        >
          {showLabel && isLabelInside && (
            <span className={styles.percentageText}>{clampedProgress}%</span>
          )}
        </div>

        {showLabel && !isLabelInside && (
          <span className={styles.percentageTextOutside}>{clampedProgress}%</span>
        )}

        {clampedGoal > 0 && clampedGoal <= 100 && (
          <div
            className={styles.goalMarker}
            style={{ left: `${clampedGoal}%` }}
            title={`Meta mínima: ${clampedGoal}%`}
          >
            {goalMarkerLabel && (
              <span className={styles.goalMarkerTag}>{goalMarkerLabel}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default BatchProgressBar;