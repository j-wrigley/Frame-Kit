import {
  forwardRef,
  useCallback,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { ContextMenu, type ContextMenuItem } from '../context-menu';

/** One block on a lane: something that happens from `start` for `duration`. */
export interface BlockLaneBlock {
  /** Application-owned stable identifier. */
  id: string;
  /** Start time, in the lane's units. */
  start: number;
  /** Length, in the lane's units. */
  duration: number;
  /** Short visible name. */
  label: string;
  /** Optional quiet detail after the name (a phase, a value). */
  meta?: string;
  /** Optional leading icon. */
  icon?: ReactNode;
  /**
   * Optional ramps measured from each end — an entrance (`in`) and an exit
   * (`out`). Shown as shaded ends whose inner edges drag; omit a side to
   * have none. The two never cross: their sum stays within the duration.
   */
  ramps?: { in?: number; out?: number };
  /** Drawn dashed and cannot be moved, trimmed or re-ramped (a value driven elsewhere). */
  locked?: boolean;
}

/** What a block edit changed. */
export interface BlockLaneChange {
  start: number;
  duration: number;
  ramps?: { in?: number; out?: number };
}

export type BlockLaneEditPart = 'move' | 'start' | 'end' | 'ramp-in' | 'ramp-out';

export interface BlockLaneProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** The blocks, in the order they apply. Overlapping blocks stack into rows. */
  blocks: readonly BlockLaneBlock[];
  /** The lane's full length. Block times map 0 → `duration` across the lane's whole width. */
  duration: number;
  /** Selected block id. */
  activeId?: string | null;
  /** Called when a block is pressed (or focused and Enter pressed). */
  onActiveIdChange?: (id: string | null) => void;
  /**
   * Selected block ids, for selecting several at once. Shift- or Cmd-click
   * adds or removes a block; a plain press on an unselected block selects
   * only it; a press on a selected block keeps the selection, so it can be
   * dragged as a group. May hold ids from other lanes (one selection across
   * a whole timeline) — they are kept or dropped like this lane's own.
   */
  selectedIds?: readonly string[];
  /** Called with the next selection when a press changes it. */
  onSelectedIdsChange?: (ids: string[]) => void;
  /**
   * Called continuously while a block is dragged, and once per keyboard
   * nudge. Reports the block pressed: when it is one of several selected,
   * apply the same move to the others.
   */
  onBlockChange?: (id: string, next: BlockLaneChange, part: BlockLaneEditPart) => void;
  /** Called when a drag starts (open one undo step here). */
  onEditStart?: (id: string, part: BlockLaneEditPart) => void;
  /** Called when a drag ends (close the undo step). */
  onEditEnd?: (id: string, part: BlockLaneEditPart) => void;
  /** Called on double-click (open the block's settings). */
  onBlockOpen?: (id: string) => void;
  /** Called on Delete or Backspace while a block has focus (delete the whole selection when it is one of several). */
  onBlockDelete?: (id: string) => void;
  /** A block's right-click menu. Right-click also selects the block. */
  blockMenu?: (id: string) => readonly ContextMenuItem[];
  /** Snaps a time while dragging (to frames, to other blocks). @default identity */
  snap?: (time: number) => number;
  /** Shortest block a trim leaves. @default duration / 200 */
  minDuration?: number;
  /** Arrow-key nudge. Hold Shift for ten. @default duration / 100 */
  step?: number;
  /** Row height in px — the compact video-timeline lane. @default 40 */
  rowHeight?: number;
  /** Enables moving, trimming and ramps. @default true */
  editable?: boolean;
  /** Accessible lane name. @default 'Blocks' */
  label?: string;
  /** Formats a time for the detail line, the live readout and assistive text. @default seconds with two decimals */
  formatTime?: (time: number) => string;
  /** Adds each block's length to its detail line ("In · 1.20 s"). @default true */
  showDuration?: boolean;
}

/** Trim handle width, px. */
const HANDLE = 10;
/** Ramp handle hit width, px. */
const RAMP_HANDLE = 8;

/** An entrance or exit: a softly tinted corner under a smooth ease curve,
 *  rising from the block's start or settling to its end. */
function Ramp({ side, share }: { side: 'in' | 'out'; share: number }) {
  const curve = side === 'in' ? 'M0,100 C45,100 55,0 100,0' : 'M0,0 C45,0 55,100 100,100';
  const area = side === 'in' ? `M0,0 L100,0 C55,0 45,100 0,100 Z` : `M0,0 L100,0 L100,100 C55,100 45,0 0,0 Z`;
  return (
    <svg
      className="fk-block-lane__ramp"
      data-side={side}
      style={{ width: `${Math.min(1, share) * 100}%` }}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden
      focusable="false"
    >
      <path className="fk-block-lane__ramp-area" d={area} />
      <path className="fk-block-lane__ramp-curve" d={curve} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Rows for overlapping blocks: each block takes the first row it fits in,
 *  in the order given, so earlier blocks sit higher. */
export function blockLaneRows(blocks: readonly Pick<BlockLaneBlock, 'start' | 'duration'>[]): number[] {
  const ends: number[] = [];
  return blocks.map((block) => {
    let row = ends.findIndex((end) => end <= block.start + 1e-9);
    if (row === -1) {
      row = ends.length;
      ends.push(0);
    }
    ends[row] = block.start + block.duration;
    return row;
  });
}

interface Drag {
  pointerId: number;
  id: string;
  part: BlockLaneEditPart;
  originX: number;
  laneWidth: number;
  start: number;
  duration: number;
  rampIn: number;
  rampOut: number;
  moved: boolean;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * A row-scale lane of blocks for multi-track timelines: it fills its row and
 * maps 0 → `duration` across its whole width with no inset, so it lines up
 * with a host's own ruler and playhead (which it does not draw). Blocks
 * move, trim at either end and carry optional entrance/exit ramps.
 * Positions are application-owned: every edit is reported, never stored.
 */
export const BlockLane = forwardRef<HTMLDivElement, BlockLaneProps>(function BlockLane(
  {
    blocks,
    duration,
    activeId = null,
    onActiveIdChange,
    selectedIds,
    onSelectedIdsChange,
    onBlockChange,
    onEditStart,
    onEditEnd,
    onBlockOpen,
    onBlockDelete,
    blockMenu,
    snap = (time) => time,
    minDuration,
    step,
    rowHeight = 40,
    editable = true,
    label = 'Blocks',
    formatTime = (time) => `${time.toFixed(2)} s`,
    showDuration = true,
    className,
    style,
    ...rest
  },
  ref,
) {
  const length = Math.max(1e-9, duration);
  const shortest = minDuration ?? length / 200;
  const nudge = step ?? length / 100;
  const dragRef = useRef<Drag | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const setRoot = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );
  // A closed block menu hands focus back to its block (when nothing else
  // took it), so the next key — Delete, an arrow — still reaches the block
  // and never the page behind the lane.
  const refocus = (id: string) =>
    requestAnimationFrame(() => {
      const active = document.activeElement;
      if (active && active !== document.body && document.contains(active)) return;
      rootRef.current
        ?.querySelector<HTMLElement>(`[data-block-id="${CSS.escape(id)}"] .fk-block-lane__body`)
        ?.focus({ preventScroll: true });
    });
  const [dragging, setDragging] = useState<{ id: string; part: BlockLaneEditPart } | null>(null);
  const rows = blockLaneRows(blocks);
  const rowCount = Math.max(1, ...rows.map((row) => row + 1));

  const changeFor = useCallback(
    (drag: Drag, deltaTime: number): BlockLaneChange => {
      const end = drag.start + drag.duration;
      const ramps = (rampIn: number, rampOut: number, total: number) => {
        const block = blocks.find((candidate) => candidate.id === drag.id);
        if (!block?.ramps) return undefined;
        const next: { in?: number; out?: number } = {};
        if (block.ramps.in !== undefined) next.in = clamp(rampIn, 0, total);
        if (block.ramps.out !== undefined) next.out = clamp(rampOut, 0, total - (next.in ?? 0));
        return next;
      };
      switch (drag.part) {
        case 'move': {
          const start = clamp(snap(drag.start + deltaTime), 0, Math.max(0, length - drag.duration));
          return { start, duration: drag.duration, ramps: ramps(drag.rampIn, drag.rampOut, drag.duration) };
        }
        case 'start': {
          const start = clamp(snap(drag.start + deltaTime), 0, end - shortest);
          const total = end - start;
          return { start, duration: total, ramps: ramps(Math.min(drag.rampIn, total), Math.min(drag.rampOut, total), total) };
        }
        case 'end': {
          const nextEnd = clamp(snap(end + deltaTime), drag.start + shortest, length);
          const total = nextEnd - drag.start;
          return { start: drag.start, duration: total, ramps: ramps(Math.min(drag.rampIn, total), Math.min(drag.rampOut, total), total) };
        }
        case 'ramp-in': {
          const edge = clamp(snap(drag.start + drag.rampIn + deltaTime) - drag.start, 0, drag.duration - drag.rampOut);
          return { start: drag.start, duration: drag.duration, ramps: ramps(edge, drag.rampOut, drag.duration) };
        }
        case 'ramp-out': {
          const edge = clamp(end - snap(end - drag.rampOut + deltaTime), 0, drag.duration - drag.rampIn);
          return { start: drag.start, duration: drag.duration, ramps: ramps(drag.rampIn, edge, drag.duration) };
        }
      }
    },
    [blocks, length, shortest, snap],
  );

  const begin = (event: ReactPointerEvent<HTMLElement>, block: BlockLaneBlock, part: BlockLaneEditPart) => {
    // Any press selects (a right-click too, before its menu opens); only
    // the primary button drags. Shift/Cmd adds or removes; a press on a
    // selected block keeps the selection for a group drag or menu.
    const selected = selectedIds ?? [];
    const isSelected = selected.includes(block.id);
    const toggle = event.button === 0 && (event.shiftKey || event.metaKey);
    if (toggle) {
      onSelectedIdsChange?.(isSelected ? selected.filter((id) => id !== block.id) : [...selected, block.id]);
      if (isSelected) {
        event.stopPropagation();
        return;
      }
    } else if (!isSelected) {
      onSelectedIdsChange?.([block.id]);
    }
    onActiveIdChange?.(block.id);
    // The pressed block takes focus (the drag below prevents the browser's
    // own focusing), so its keys — arrows, Enter, Delete — reach the block
    // and never the page behind it.
    const body = (event.currentTarget as HTMLElement)
      .closest('.fk-block-lane__block')
      ?.querySelector<HTMLButtonElement>('.fk-block-lane__body');
    body?.focus({ preventScroll: true });
    if (event.button !== 0) return;
    event.stopPropagation();
    if (!editable || block.locked) return;
    const lane = event.currentTarget.closest('.fk-block-lane') as HTMLElement | null;
    if (!lane) return;
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      id: block.id,
      part,
      originX: event.clientX,
      laneWidth: Math.max(1, lane.getBoundingClientRect().width),
      start: block.start,
      duration: block.duration,
      rampIn: block.ramps?.in ?? 0,
      rampOut: block.ramps?.out ?? 0,
      moved: false,
    };
  };

  const move = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const deltaPx = event.clientX - drag.originX;
    if (!drag.moved) {
      if (Math.abs(deltaPx) < 2) return;
      drag.moved = true;
      setDragging({ id: drag.id, part: drag.part });
      onEditStart?.(drag.id, drag.part);
    }
    onBlockChange?.(drag.id, changeFor(drag, (deltaPx / drag.laneWidth) * length), drag.part);
  };

  const end = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if ((event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId)) {
      (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
    }
    if (drag.moved) {
      setDragging(null);
      onEditEnd?.(drag.id, drag.part);
    }
  };

  const keyDown = (event: ReactKeyboardEvent<HTMLElement>, block: BlockLaneBlock) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      onBlockOpen?.(block.id);
      return;
    }
    if ((event.key === 'Delete' || event.key === 'Backspace') && onBlockDelete) {
      event.preventDefault();
      event.stopPropagation();
      onBlockDelete(block.id);
      return;
    }
    if (!editable || block.locked || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    event.stopPropagation();
    const delta = (event.key === 'ArrowLeft' ? -1 : 1) * nudge * (event.shiftKey ? 10 : 1);
    // Alt+arrows trim the end; plain arrows move the block.
    const part: BlockLaneEditPart = event.altKey ? 'end' : 'move';
    const drag: Drag = {
      pointerId: -1, id: block.id, part, originX: 0, laneWidth: 1,
      start: block.start, duration: block.duration,
      rampIn: block.ramps?.in ?? 0, rampOut: block.ramps?.out ?? 0, moved: true,
    };
    onEditStart?.(block.id, part);
    onBlockChange?.(block.id, changeFor(drag, delta), part);
    onEditEnd?.(block.id, part);
  };

  const pct = (time: number) => `${(clamp(time, 0, length) / length) * 100}%`;
  const handlers = { onPointerMove: move, onPointerUp: end, onPointerCancel: end };

  return (
    <div
      ref={setRoot}
      role="group"
      aria-label={label}
      className={['fk-block-lane', className].filter(Boolean).join(' ')}
      style={{ ...style, height: rowCount * rowHeight, ['--fk-block-lane-row' as string]: `${rowHeight}px` }}
      {...rest}
    >
      {blocks.map((block, index) => {
        const active = block.id === activeId;
        const selected = selectedIds?.includes(block.id) ?? false;
        const fixed = !editable || block.locked;
        const rampIn = block.ramps?.in;
        const rampOut = block.ramps?.out;
        const total = Math.max(1e-9, block.duration);
        const part = dragging?.id === block.id ? dragging.part : null;
        // The detail line: how it plays and how long — or, while it is being
        // dragged, the exact times it is landing on.
        const live = part !== null;
        const detail =
          part === 'ramp-in'
            ? `In ${formatTime(rampIn ?? 0)}`
            : part === 'ramp-out'
              ? `Out ${formatTime(rampOut ?? 0)}`
              : part
                ? `${formatTime(block.start)} → ${formatTime(block.start + block.duration)}`
                : [block.meta, showDuration ? formatTime(block.duration) : undefined].filter(Boolean).join(' · ');
        const element = (
          <div
            key={block.id}
            className="fk-block-lane__block"
            data-active={active || undefined}
            data-selected={selected || undefined}
            data-block-id={block.id}
            data-locked={block.locked || undefined}
            data-dragging={part !== null || undefined}
            // Anywhere on the block opens it — its handles included.
            onDoubleClick={() => onBlockOpen?.(block.id)}
            style={{
              left: pct(block.start),
              width: `calc(${pct(block.start + block.duration)} - ${pct(block.start)})`,
              top: rows[index]! * rowHeight,
              height: rowHeight,
            }}
          >
            <button
              type="button"
              className="fk-block-lane__body"
              aria-pressed={active || selected}
              aria-label={`${block.label}${block.meta ? `, ${block.meta}` : ''}, ${formatTime(block.start)} to ${formatTime(block.start + block.duration)}`}
              onPointerDown={(event) => begin(event, block, 'move')}
              onKeyDown={(event) => keyDown(event, block)}
              onFocus={() => onActiveIdChange?.(block.id)}
              {...handlers}
            >
              {rampIn !== undefined && rampIn > 0 ? <Ramp side="in" share={rampIn / total} /> : null}
              {rampOut !== undefined && rampOut > 0 ? <Ramp side="out" share={rampOut / total} /> : null}
              <span className="fk-block-lane__chip">
                {block.icon ? <span className="fk-block-lane__icon" aria-hidden>{block.icon}</span> : null}
                <span className="fk-block-lane__copy">
                  <span className="fk-block-lane__label">{block.label}</span>
                  {detail ? (
                    <span className="fk-block-lane__meta" data-live={live || undefined}>
                      {detail}
                    </span>
                  ) : null}
                </span>
              </span>
            </button>
            {!fixed ? (
              <>
                <span
                  className="fk-block-lane__trim"
                  data-side="start"
                  data-dragging={part === 'start' || undefined}
                  aria-hidden
                  onPointerDown={(event) => begin(event, block, 'start')}
                  {...handlers}
                />
                <span
                  className="fk-block-lane__trim"
                  data-side="end"
                  data-dragging={part === 'end' || undefined}
                  aria-hidden
                  onPointerDown={(event) => begin(event, block, 'end')}
                  {...handlers}
                />
                {rampIn !== undefined ? (
                  <span
                    className="fk-block-lane__ramp-handle"
                    data-side="in"
                    data-dragging={part === 'ramp-in' || undefined}
                    aria-hidden
                    // Never over the trim handle: a 0 s ramp still leaves the end trimmable.
                    style={{ left: `max(${HANDLE + 1}px, calc(${(rampIn / total) * 100}% - ${RAMP_HANDLE / 2}px))` }}
                    onPointerDown={(event) => begin(event, block, 'ramp-in')}
                    {...handlers}
                  />
                ) : null}
                {rampOut !== undefined ? (
                  <span
                    className="fk-block-lane__ramp-handle"
                    data-side="out"
                    data-dragging={part === 'ramp-out' || undefined}
                    aria-hidden
                    style={{ left: `min(calc(100% - ${HANDLE + RAMP_HANDLE + 1}px), calc(${100 - (rampOut / total) * 100}% - ${RAMP_HANDLE / 2}px))` }}
                    onPointerDown={(event) => begin(event, block, 'ramp-out')}
                    {...handlers}
                  />
                ) : null}
              </>
            ) : null}
          </div>
        );
        return blockMenu ? (
          <ContextMenu
            key={block.id}
            items={blockMenu(block.id)}
            label={`${block.label} actions`}
            onOpenChange={(open) => {
              if (!open) refocus(block.id);
            }}
          >
            {element}
          </ContextMenu>
        ) : (
          element
        );
      })}
    </div>
  );
});
