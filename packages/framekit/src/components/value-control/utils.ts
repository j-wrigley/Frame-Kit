import { useCallback, type KeyboardEvent, type PointerEvent } from 'react';

export type ValueControlSize = 'sm' | 'md' | 'lg';

export interface ValueControlOptions {
  value: number;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  fineStep?: number;
  coarseStep?: number;
  /** Response curve: the exponent mapping track position to value. Above 1
   *  gives the low end (or, across zero, the values near zero) more travel;
   *  below 1 favours the high end. Keys still step in real units. @default 1 */
  curve?: number;
  onValueChange: (value: number) => void;
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function decimalPlaces(value: number) {
  const valueAsText = String(value);
  const exponent = valueAsText.match(/e-(\d+)$/i);
  if (exponent) return Number(exponent[1]);
  return valueAsText.includes('.') ? valueAsText.split('.')[1]!.length : 0;
}

export function snapValue(value: number, min: number, max: number, step: number) {
  const safeStep = step > 0 ? step : 1;
  const snapped = min + Math.round((clamp(value, min, max) - min) / safeStep) * safeStep;
  const precision = Math.min(
    10,
    Math.max(decimalPlaces(min), decimalPlaces(max), decimalPlaces(safeStep))
  );
  return Number(clamp(snapped, min, max).toFixed(precision));
}

/** Track position (0–1) of a value under a response curve. A range that
 *  crosses zero curves away from zero on each side, so zero keeps its place. */
export function valueToPosition(value: number, min: number, max: number, curve = 1) {
  if (max <= min) return 0;
  const v = clamp(value, min, max);
  const linear = (v - min) / (max - min);
  if (!(curve > 0) || curve === 1) return linear;
  if (min < 0 && max > 0) {
    const zero = -min / (max - min);
    return v >= 0
      ? zero + (1 - zero) * Math.pow(v / max, 1 / curve)
      : zero - zero * Math.pow(v / min, 1 / curve);
  }
  return Math.pow(linear, 1 / curve);
}

/** The value at a track position (0–1): the inverse of valueToPosition. */
export function positionToValue(position: number, min: number, max: number, curve = 1) {
  const p = clamp(position, 0, 1);
  if (max <= min) return min;
  if (!(curve > 0) || curve === 1) return min + p * (max - min);
  if (min < 0 && max > 0) {
    const zero = -min / (max - min);
    return p >= zero
      ? max * Math.pow(zero >= 1 ? 0 : (p - zero) / (1 - zero), curve)
      : min * Math.pow(zero <= 0 ? 0 : (zero - p) / zero, curve);
  }
  return min + Math.pow(p, curve) * (max - min);
}

export function valueProgress(value: number, min: number, max: number, curve = 1) {
  return valueToPosition(value, min, max, curve) * 100;
}

export function defaultValueFormat(value: number) {
  return String(value);
}

/** Shared pointer and keyboard behavior for the custom value controls.
 * Shift uses the fine step, Alt uses the coarse step, and PageUp/PageDown
 * always use the coarse increment. */
export function useValueControl({
  value,
  min,
  max,
  step,
  disabled = false,
  fineStep,
  coarseStep,
  curve = 1,
  onValueChange,
}: ValueControlOptions) {
  const setValue = useCallback(
    (nextValue: number, increment = step) => {
      if (!disabled) onValueChange(snapValue(nextValue, min, max, increment));
    },
    [disabled, max, min, onValueChange, step]
  );

  const setValueFromPointer = useCallback(
    (element: HTMLElement, clientX: number) => {
      const bounds = element.getBoundingClientRect();
      if (bounds.width <= 0) return;
      const progress = clamp((clientX - bounds.left) / bounds.width, 0, 1);
      setValue(positionToValue(progress, min, max, curve));
    },
    [curve, max, min, setValue]
  );

  const onPointerDown = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (disabled || event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      setValueFromPointer(event.currentTarget, event.clientX);
    },
    [disabled, setValueFromPointer]
  );

  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (disabled || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
      setValueFromPointer(event.currentTarget, event.clientX);
    },
    [disabled, setValueFromPointer]
  );

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (disabled) return;

      const fine = fineStep ?? step / 10;
      const coarse = coarseStep ?? step * 10;
      const directionalStep = event.shiftKey ? fine : event.altKey ? coarse : step;
      let nextValue: number | undefined;

      if (event.key === 'ArrowRight' || event.key === 'ArrowUp')
        nextValue = value + directionalStep;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowDown')
        nextValue = value - directionalStep;
      if (event.key === 'PageUp') nextValue = value + coarse;
      if (event.key === 'PageDown') nextValue = value - coarse;
      if (event.key === 'Home') nextValue = min;
      if (event.key === 'End') nextValue = max;

      if (nextValue !== undefined) {
        event.preventDefault();
        const snapIncrement =
          event.key === 'Home' || event.key === 'End'
            ? step
            : event.key.startsWith('Page')
              ? coarse
              : directionalStep;
        setValue(nextValue, snapIncrement);
      }
    },
    [coarseStep, disabled, fineStep, max, min, setValue, step, value]
  );

  return { onKeyDown, onPointerDown, onPointerMove };
}
