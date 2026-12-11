'use client';
// START_MODULE_CONTRACT
// PURPOSE: Draw the current-day line at the chart's calendar coordinate.
// SCOPE: Indicator position and hover label.
// INPUTS: Calendar origin, day width and optional hover callbacks.
// OUTPUTS: Visual line positioned using the same geometry as task bars.
// END_MODULE_CONTRACT

import React from 'react';
import { getTodayLocalUtcDate } from '../../utils/dateUtils';
import { calculateTaskBar } from '../../utils/geometry';
import './TodayIndicator.css';

export interface TodayIndicatorProps {
  /** Start of the month for positioning calculations */
  monthStart: Date;
  /** Width of each day column in pixels */
  dayWidth: number;
  /** Optional hover callback used to show a shared sticky tooltip */
  onHover?: (payload: { label: string; left: number; color: string }) => void;
  /** Called when hover/focus leaves the indicator */
  onHoverEnd?: () => void;
}

/**
 * TodayIndicator component - displays a vertical line at the current date
 *
 * Only renders when the current date is within the visible month range.
 * Satisfies REND-04 requirement for visual today indicator.
 */
const TodayIndicator: React.FC<TodayIndicatorProps> = ({ monthStart, dayWidth, onHover, onHoverEnd }) => {
  const todayLocal = getTodayLocalUtcDate();

  const { left: position } = calculateTaskBar(todayLocal, todayLocal, monthStart, dayWidth);
  const todayLabel = `${String(todayLocal.getUTCDate()).padStart(2, '0')}.${String(todayLocal.getUTCMonth() + 1).padStart(2, '0')}.${String(todayLocal.getUTCFullYear()).slice(-2)} — Сегодня`;

  // Allow negative positions (today before monthStart) - parent handles visibility
  if (isNaN(position)) {
    return null;
  }

  return (
    <div
      className="gantt-ti-indicator"
      style={{
        left: `${position}px`,
        backgroundColor: 'var(--gantt-today-indicator-color)',
      }}
      aria-label="Today"
    >
      <div
        className="gantt-ti-hitArea"
        onMouseEnter={() => onHover?.({ label: todayLabel, left: position, color: 'var(--gantt-danger-solid-background, #dc2626)' })}
        onMouseLeave={onHoverEnd}
      />
    </div>
  );
};

export default TodayIndicator;
