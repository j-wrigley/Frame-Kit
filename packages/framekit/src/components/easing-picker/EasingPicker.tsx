import { forwardRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { EasingGraph, type EasingCurve } from '../easing-graph';
import { Popover, type PopoverPlacement } from '../popover';

/** A named easing: a cubic-bezier curve, or `'hold'` (no tween — the value jumps at the end). */
export interface EasingPreset {
  /** Stable value reported when it is picked. */
  value: string;
  /** Visible name. */
  label: string;
  curve: EasingCurve | 'hold';
}

/** A preset's `value`, or a custom curve. */
export type EasingPickerValue = string | EasingCurve;

/** The CSS easing keywords, plus Hold. */
export const EASING_PICKER_PRESETS: readonly EasingPreset[] = [
  { value: 'linear', label: 'Linear', curve: { x1: 0, y1: 0, x2: 1, y2: 1 } },
  { value: 'ease', label: 'Ease', curve: { x1: 0.25, y1: 0.1, x2: 0.25, y2: 1 } },
  { value: 'ease-in', label: 'Ease in', curve: { x1: 0.42, y1: 0, x2: 1, y2: 1 } },
  { value: 'ease-out', label: 'Ease out', curve: { x1: 0, y1: 0, x2: 0.58, y2: 1 } },
  { value: 'ease-in-out', label: 'Ease in out', curve: { x1: 0.42, y1: 0, x2: 0.58, y2: 1 } },
  { value: 'hold', label: 'Hold', curve: 'hold' },
];

export interface EasingPickerProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'onChange' | 'defaultValue'> {
  /** The easing: a preset's value or a custom curve. */
  value: EasingPickerValue;
  /** Called with a preset's value when one is picked, or with the curve when the graph is edited. */
  onValueChange?: (value: EasingPickerValue) => void;
  /** The presets offered. @default EASING_PICKER_PRESETS */
  presets?: readonly EasingPreset[];
  /** Controlled open state. */
  open?: boolean;
  /** Called when the popover opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Where the popover opens. @default 'bottom' */
  placement?: PopoverPlacement;
  /** Quiet caption under the graph (what the easing applies to). */
  detail?: ReactNode;
  /** Accessible name for the button. @default 'Easing' */
  label?: string;
  /** Mutes the button and keeps the popover closed. */
  disabled?: boolean;
}

const sameCurve = (a: EasingCurve, b: EasingCurve) =>
  Math.abs(a.x1 - b.x1) < 1e-6 && Math.abs(a.y1 - b.y1) < 1e-6 && Math.abs(a.x2 - b.x2) < 1e-6 && Math.abs(a.y2 - b.y2) < 1e-6;

/** The preset a value names or matches, if any. */
export function easingPickerPreset(value: EasingPickerValue, presets: readonly EasingPreset[] = EASING_PICKER_PRESETS) {
  if (typeof value === 'string') return presets.find((preset) => preset.value === value);
  return presets.find((preset) => preset.curve !== 'hold' && sameCurve(preset.curve, value));
}

/** A small drawing of an easing: its curve from bottom-left to top-right, or a step for Hold. */
export function EasingGlyph({ curve, size = 12 }: { curve: EasingCurve | 'hold'; size?: number }) {
  const s = size;
  const inset = 1;
  const span = s - inset * 2;
  const x = (u: number) => inset + u * span;
  const y = (v: number) => inset + (1 - v) * span;
  const d =
    curve === 'hold'
      ? `M${x(0)} ${y(0)} H${x(1)} V${y(1)}`
      : `M${x(0)} ${y(0)} C${x(curve.x1)} ${y(curve.y1)} ${x(curve.x2)} ${y(curve.y2)} ${x(1)} ${y(1)}`;
  return (
    <svg className="fk-easing-glyph" width={s} height={s} viewBox={`0 0 ${s} ${s}`} aria-hidden focusable="false">
      <path d={d} fill="none" stroke="currentColor" strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * A compact easing control for timelines: a button drawn as the easing's own
 * curve (sit it on the line between two keyframes), opening a popover with
 * the presets and an editable curve. The easing is application-owned.
 */
export const EasingPicker = forwardRef<HTMLSpanElement, EasingPickerProps>(function EasingPicker(
  {
    value,
    onValueChange,
    presets = EASING_PICKER_PRESETS,
    open: openProp,
    onOpenChange,
    placement = 'bottom',
    detail,
    label = 'Easing',
    disabled = false,
    className,
    ...rest
  },
  ref,
) {
  const [openState, setOpenState] = useState(false);
  const open = !disabled && (openProp ?? openState);
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOpenState(next);
    onOpenChange?.(next);
  };
  const preset = easingPickerPreset(value, presets);
  const curve: EasingCurve | 'hold' = preset ? preset.curve : typeof value === 'string' ? 'hold' : value;
  const graphCurve: EasingCurve = curve === 'hold' ? { x1: 0, y1: 0, x2: 1, y2: 1 } : curve;
  const name = preset?.label ?? 'Custom';

  return (
    <Popover
      ref={ref}
      className={['fk-easing-picker', className].filter(Boolean).join(' ')}
      open={open}
      onOpenChange={setOpen}
      placement={placement}
      size="sm"
      offset={6}
      panelLabel={label}
      panelClassName="fk-easing-picker__panel"
      trigger={
        <button
          type="button"
          className="fk-easing-picker__trigger"
          aria-label={`${label}: ${name}`}
          aria-expanded={open}
          data-open={open || undefined}
          data-hold={curve === 'hold' || undefined}
          disabled={disabled}
        >
          <EasingGlyph curve={curve} size={10} />
        </button>
      }
      {...rest}
    >
      <div className="fk-easing-picker__presets" role="group" aria-label="Presets">
        {presets.map((candidate) => (
          <button
            key={candidate.value}
            type="button"
            className="fk-easing-picker__preset"
            aria-pressed={candidate === preset}
            onClick={() => onValueChange?.(candidate.value)}
          >
            <EasingGlyph curve={candidate.curve} />
            {candidate.label}
          </button>
        ))}
      </div>
      <EasingGraph
        className="fk-easing-picker__graph"
        value={graphCurve}
        editable
        label={`${label} curve`}
        onValueChange={(next) => onValueChange?.(next)}
      />
      {detail ? <span className="fk-easing-picker__detail">{detail}</span> : null}
    </Popover>
  );
});
