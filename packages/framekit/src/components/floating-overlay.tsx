import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';

export type FloatingSide = 'top' | 'right' | 'bottom' | 'left';
export type FloatingAlign = 'start' | 'center' | 'end';
export type FloatingPlacement =
  | 'top-start'
  | 'top'
  | 'top-end'
  | 'right-start'
  | 'right'
  | 'right-end'
  | 'bottom-start'
  | 'bottom'
  | 'bottom-end'
  | 'left-start'
  | 'left'
  | 'left-end';

/**
 * One open-able overlay (Popover, Dropdown menu, context menu …) and the
 * overlays opened from inside it. Every overlay portals to `document.body`,
 * so the DOM alone cannot say that a Dropdown menu belongs to the Popover it
 * was opened from. The layer tree can: an overlay rendered inside another
 * overlay's portal registers with it, and `contains` walks the whole tree.
 * Outside-dismissal checks `layer.contains(target)` instead of its own
 * elements, so picking from a nested menu is a click inside its parent.
 */
export interface FloatingLayer {
  /** True when the node is in this overlay's own elements or in any overlay
   * opened from inside it, however deep. */
  contains(target: EventTarget | null): boolean;
  /** True when the node is in an overlay opened from inside this one, not in
   * this one's own elements. A document-level Escape handler skips these: the
   * nested overlay closes first, on its own. */
  nestedContains(target: EventTarget | null): boolean;
  /** How many overlays this one is nested in. 0 at the top. */
  readonly depth: number;
  /**
   * The stacking order for a nested overlay's surface: one step above the
   * popover layer per level, so a menu opened from inside a Popover (or a
   * Popover inside a Popover) draws above its parent. `undefined` at the top
   * level, where the component's own CSS z-index applies.
   */
  readonly zIndex: string | undefined;
}

interface FloatingLayerNode extends FloatingLayer {
  depth: number;
  zIndex: string | undefined;
  elements: ReadonlyArray<RefObject<HTMLElement | null>>;
  children: Set<FloatingLayerNode>;
}

const FloatingLayerContext = createContext<FloatingLayerNode | null>(null);

function createLayerNode(): FloatingLayerNode {
  const node: FloatingLayerNode = {
    depth: 0,
    zIndex: undefined,
    elements: [],
    children: new Set(),
    contains(target) {
      if (!(target instanceof Node)) return false;
      for (const element of node.elements) {
        if (element.current?.contains(target)) return true;
      }
      return node.nestedContains(target);
    },
    nestedContains(target) {
      if (!(target instanceof Node)) return false;
      for (const child of node.children) {
        // Only an open child counts. A closed one still has its trigger
        // inside this surface, and Escape there must close this overlay.
        // Surfaces (every element after the trigger) unmount when closed.
        if (!child.elements.slice(1).some((element) => element.current?.isConnected)) continue;
        if (child.contains(target)) return true;
      }
      return false;
    },
  };
  return node;
}

/**
 * Makes this overlay a layer in the shared overlay tree. Pass the elements
 * that count as "inside": usually the trigger root and the portaled surface.
 * Hand the returned layer to `FloatingPortal` so overlays opened from inside
 * the surface register with it.
 */
export function useFloatingLayer(...elements: Array<RefObject<HTMLElement | null>>): FloatingLayer {
  const parent = useContext(FloatingLayerContext);
  const [layer] = useState(createLayerNode);
  layer.elements = elements;
  layer.depth = parent ? parent.depth + 1 : 0;
  layer.zIndex = parent ? `calc(var(--fk-z-popover, 1100) + ${layer.depth})` : undefined;

  useEffect(() => {
    if (!parent) return undefined;
    parent.children.add(layer);
    return () => {
      parent.children.delete(layer);
    };
  }, [layer, parent]);

  return layer;
}

interface FloatingPortalProps {
  children: ReactNode;
  /**
   * The overlay this portal's content belongs to, from `useFloatingLayer`.
   * Overlays rendered inside the content register with it, so they count as
   * inside it for outside-dismissal.
   */
  layer?: FloatingLayer;
}

/** Keeps transient UI out of clipped component trees and in the document's
 * shared overlay layer. The child remains in its original React tree, so
 * context and synthetic event propagation are preserved. */
export function FloatingPortal({ children, layer }: FloatingPortalProps) {
  if (typeof document === 'undefined') return null;
  const content = layer ? (
    <FloatingLayerContext.Provider value={layer as FloatingLayerNode}>
      {children}
    </FloatingLayerContext.Provider>
  ) : (
    children
  );
  return createPortal(content, document.body);
}

interface AnchoredOverlayOptions<TAnchor extends HTMLElement, TPanel extends HTMLElement> {
  open: boolean;
  anchorRef: RefObject<TAnchor | null>;
  panelRef: RefObject<TPanel | null>;
  placement?: FloatingPlacement;
  offset?: number;
  viewportInset?: number;
  /**
   * For a list that can grow past the screen (top or bottom placements):
   * open on whichever side has room for its whole content, else the side
   * with more room, and report that room as `availableHeight` so the panel
   * can cap its height and scroll. The content height is the panel's
   * `scrollHeight`, so a capped panel never flips back and forth.
   */
  fitHeight?: boolean;
}

interface FloatingPosition {
  x: number;
  y: number;
  side: FloatingSide;
  anchorWidth: number;
  availableHeight?: number;
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}

function oppositeSide(side: FloatingSide): FloatingSide {
  if (side === 'top') return 'bottom';
  if (side === 'bottom') return 'top';
  if (side === 'left') return 'right';
  return 'left';
}

function parsePlacement(placement: FloatingPlacement): {
  side: FloatingSide;
  align: FloatingAlign;
} {
  const [side, align] = placement.split('-') as [FloatingSide, FloatingAlign | undefined];
  return { side, align: align ?? 'center' };
}

function coordinatesFor(
  anchor: DOMRect,
  panel: DOMRect,
  side: FloatingSide,
  align: FloatingAlign,
  offset: number
) {
  const alignedX =
    align === 'start'
      ? anchor.left
      : align === 'end'
        ? anchor.right - panel.width
        : anchor.left + (anchor.width - panel.width) / 2;
  const alignedY =
    align === 'start'
      ? anchor.top
      : align === 'end'
        ? anchor.bottom - panel.height
        : anchor.top + (anchor.height - panel.height) / 2;

  if (side === 'top') return { x: alignedX, y: anchor.top - panel.height - offset };
  if (side === 'bottom') return { x: alignedX, y: anchor.bottom + offset };
  if (side === 'left') return { x: anchor.left - panel.width - offset, y: alignedY };
  return { x: anchor.right + offset, y: alignedY };
}

export function useAnchoredOverlay<TAnchor extends HTMLElement, TPanel extends HTMLElement>({
  open,
  anchorRef,
  panelRef,
  placement = 'bottom-start',
  offset = 4,
  viewportInset = 12,
  fitHeight = false,
}: AnchoredOverlayOptions<TAnchor, TPanel>) {
  const [position, setPosition] = useState<FloatingPosition | null>(null);

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!anchor || !panel) return;

    const anchorBounds = anchor.getBoundingClientRect();
    const measured = panel.getBoundingClientRect();
    const { side: requestedSide, align } = parsePlacement(placement);
    let side = requestedSide;
    let panelBounds = measured;
    let availableHeight: number | undefined;

    if (fitHeight && (side === 'top' || side === 'bottom')) {
      // Room above and below the anchor, and what the content wants.
      const below = Math.max(0, window.innerHeight - viewportInset - anchorBounds.bottom - offset);
      const above = Math.max(0, anchorBounds.top - offset - viewportInset);
      const wanted = Math.max(measured.height, panel.scrollHeight);
      const room = (candidate: FloatingSide) => (candidate === 'bottom' ? below : above);
      if (wanted > room(side) && room(oppositeSide(side)) > room(side)) side = oppositeSide(side);
      availableHeight = Math.floor(room(side));
      // Drawn height: the panel as laid out (its own CSS cap applied), within the room.
      const height = Math.min(measured.height, availableHeight);
      panelBounds = new DOMRect(measured.x, measured.y, measured.width, height);
    }

    let next = coordinatesFor(anchorBounds, panelBounds, side, align, offset);

    if (availableHeight !== undefined) {
      // The side is already chosen by room.
    } else if (
      (side === 'top' && next.y < viewportInset) ||
      (side === 'bottom' && next.y + panelBounds.height > window.innerHeight - viewportInset) ||
      (side === 'left' && next.x < viewportInset) ||
      (side === 'right' && next.x + panelBounds.width > window.innerWidth - viewportInset)
    ) {
      side = oppositeSide(side);
      next = coordinatesFor(anchorBounds, panelBounds, side, align, offset);
    }

    const maxX = Math.max(viewportInset, window.innerWidth - panelBounds.width - viewportInset);
    const maxY = Math.max(viewportInset, window.innerHeight - panelBounds.height - viewportInset);
    const nextPosition = {
      x: Math.round(clamp(next.x, viewportInset, maxX)),
      y: Math.round(clamp(next.y, viewportInset, maxY)),
      side,
      anchorWidth: Math.round(anchorBounds.width),
      availableHeight,
    };

    setPosition((current) =>
      current &&
      current.x === nextPosition.x &&
      current.y === nextPosition.y &&
      current.side === nextPosition.side &&
      current.anchorWidth === nextPosition.anchorWidth &&
      current.availableHeight === nextPosition.availableHeight
        ? current
        : nextPosition
    );
  }, [anchorRef, fitHeight, offset, panelRef, placement, viewportInset]);

  useEffect(() => {
    if (!open) {
      setPosition(null);
      return undefined;
    }

    const frame = window.requestAnimationFrame(updatePosition);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    const observer =
      typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(updatePosition);
    if (observer) {
      if (anchorRef.current) observer.observe(anchorRef.current);
      if (panelRef.current) observer.observe(panelRef.current);
    }

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      observer?.disconnect();
    };
  }, [anchorRef, open, panelRef, updatePosition]);

  const style: CSSProperties = {
    position: 'fixed',
    left: position?.x ?? 0,
    top: position?.y ?? 0,
    visibility: position ? 'visible' : 'hidden',
    // The room on the chosen side, for the panel's own CSS to cap its height:
    // max-height: min(<its cap>, var(--fk-floating-available-h, 100vh)).
    ...(position?.availableHeight !== undefined
      ? ({ '--fk-floating-available-h': `${position.availableHeight}px` } as CSSProperties)
      : null),
  };

  return {
    style,
    side: position?.side ?? parsePlacement(placement).side,
    anchorWidth: position?.anchorWidth,
    availableHeight: position?.availableHeight,
    positioned: position != null,
  };
}
