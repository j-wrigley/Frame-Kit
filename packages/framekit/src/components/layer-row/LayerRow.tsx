import {
  forwardRef,
  type CSSProperties,
  type HTMLAttributes,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import { ChevronRightIcon } from '../../icons/icons';

export type LayerRowVariant = 'layer' | 'preset';
export type LayerRowSize = 'sm' | 'md';
export type LayerRowDropIndicator = 'before' | 'after';
export type LayerRowActionTone = 'default' | 'danger';

export interface LayerRowAction {
  /** Stable identifier for this row action. */
  id: string;
  /** Accessible name for the icon action. */
  label: string;
  /** Icon rendered inside the compact action target. */
  icon: ReactNode;
  /** Default action or a destructive action. @default 'default' */
  tone?: LayerRowActionTone;
  /** Makes this individual action unavailable. */
  disabled?: boolean;
  /** Keeps this action showing while the others wait for hover, focus, or
   *  selection — such as the eye on a hidden layer. @default false */
  pinned?: boolean;
  /** Called when the action is chosen. */
  onSelect?: (event: ReactMouseEvent<HTMLButtonElement>) => void;
}

export interface LayerRowProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'children' | 'onSelect'
> {
  /** Primary row label. */
  label: ReactNode;
  /** Quiet trailing metadata such as dimensions, type, or a preset family. */
  meta?: ReactNode;
  /** Leading layer-type icon. Omit for the text-led preset variation. */
  icon?: ReactNode;
  /** Icon-led layer or text-led preset treatment. @default 'layer' */
  variant?: LayerRowVariant;
  /** Row density: `sm` is the 28px row for dense layer stacks. @default 'md' */
  size?: LayerRowSize;
  /** Nesting level, indenting the whole row inside its full-width hover and
   *  selection. @default 0 */
  depth?: number;
  /** Gives the row a disclosure arrow for nested rows; leave undefined on rows
   *  with nothing inside. */
  expanded?: boolean;
  /** Called with the next open state when the disclosure arrow is pressed. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Accessible name for the disclosure arrow. @default 'Show contents' */
  expandLabel?: string;
  /** Keeps an empty disclosure slot on rows without one, so icons line up in
   *  a list that mixes nested and plain rows. @default false */
  reserveDisclosure?: boolean;
  /** Shows where a dragged row will land: a line above or below this row.
   *  The drag itself belongs to the list. */
  dropIndicator?: LayerRowDropIndicator;
  /** Marks this row as the one being dragged. @default false */
  dragging?: boolean;
  /** Marks this row as the current item and reveals its actions. @default false */
  selected?: boolean;
  /** Makes the primary control and every action unavailable. @default false */
  disabled?: boolean;
  /** Compact contextual actions, revealed on hover, focus, or selection. */
  actions?: readonly LayerRowAction[];
  /** Called when the row’s primary control is selected. */
  onSelect?: (event: ReactMouseEvent<HTMLButtonElement>) => void;
}

/**
 * A compact selectable row for layer panels and preset libraries. The layer
 * variation accepts a leading type icon; the preset variation keeps the same
 * selection and action rhythm without one.
 */
export const LayerRow = forwardRef<HTMLDivElement, LayerRowProps>(function LayerRow(
  {
    label,
    meta,
    icon,
    variant = 'layer',
    size = 'md',
    depth = 0,
    expanded,
    onExpandedChange,
    expandLabel = 'Show contents',
    reserveDisclosure = false,
    dropIndicator,
    dragging = false,
    selected = false,
    disabled = false,
    actions = [],
    onSelect,
    className,
    style,
    ...props
  },
  ref
) {
  const classes = [
    'fk-layer-row',
    `fk-layer-row--${variant}`,
    size === 'sm' && 'fk-layer-row--sm',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  const hasDisclosure = expanded !== undefined;
  const rowStyle =
    depth > 0 ? ({ ...style, '--fk-layer-row-depth': depth } as CSSProperties) : style;

  return (
    <div
      ref={ref}
      {...props}
      style={rowStyle}
      className={classes}
      data-selected={selected || undefined}
      data-disabled={disabled || undefined}
      data-actions={actions.length > 0 || undefined}
      data-disclosure={hasDisclosure || reserveDisclosure || undefined}
      data-drop={dropIndicator}
      data-dragging={dragging || undefined}
    >
      {hasDisclosure ? (
        <button
          className="fk-layer-row__disclosure"
          type="button"
          aria-label={expandLabel}
          aria-expanded={expanded}
          disabled={disabled}
          onClick={() => onExpandedChange?.(!expanded)}
        >
          <ChevronRightIcon />
        </button>
      ) : (
        reserveDisclosure && <span className="fk-layer-row__disclosure" aria-hidden="true" />
      )}
      <button
        className="fk-layer-row__primary"
        type="button"
        disabled={disabled}
        aria-current={selected ? 'true' : undefined}
        onClick={onSelect}
      >
        {icon != null && (
          <span className="fk-layer-row__icon" aria-hidden="true">
            {icon}
          </span>
        )}
        <span className="fk-layer-row__label">{label}</span>
        {meta != null && <span className="fk-layer-row__meta">{meta}</span>}
      </button>
      {actions.length > 0 && (
        <span className="fk-layer-row__actions">
          {actions.map((action) => (
            <button
              className={`fk-layer-row__action fk-layer-row__action--${action.tone ?? 'default'}`}
              type="button"
              key={action.id}
              aria-label={action.label}
              data-pinned={action.pinned || undefined}
              disabled={disabled || action.disabled}
              onClick={action.onSelect}
            >
              {action.icon}
            </button>
          ))}
        </span>
      )}
    </div>
  );
});
