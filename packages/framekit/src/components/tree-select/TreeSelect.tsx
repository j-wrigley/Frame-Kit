import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { ChevronDownIcon, ChevronRightIcon, MagnifyingGlassIcon } from '../../icons/icons';
import { FloatingPortal, useAnchoredOverlay, useFloatingLayer } from '../floating-overlay';

export type TreeSelectSize = 'sm' | 'md';

export interface TreeSelectItem {
  /** Stable, unique value reported by `onValueChange`. */
  value: string;
  /** Visible name; also what search matches. */
  label: string;
  /** Leading glyph, such as a layer's type icon. */
  icon?: ReactNode;
  /** Quiet trailing detail. */
  description?: ReactNode;
  /** Shown (and openable) for structure, but can't be chosen. */
  disabled?: boolean;
  /** Nested items, shown under a disclosure arrow. */
  children?: readonly TreeSelectItem[];
}

export interface TreeSelectProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'children' | 'onChange' | 'role' | 'defaultValue'
> {
  /** The tree. Use stable, unique values across every level. */
  items: readonly TreeSelectItem[];
  /** Controlled selected value. */
  value?: string;
  /** Initial selected value when uncontrolled. */
  defaultValue?: string;
  /** Called when an enabled item is chosen. */
  onValueChange?: (value: string) => void;
  /** Text shown when nothing is selected. @default 'Select' */
  placeholder?: ReactNode;
  /** Accessible trigger and tree name. */
  label?: string;
  /** Trigger density. @default 'md' */
  size?: TreeSelectSize;
  /** Stretches the trigger to the available width. */
  fullWidth?: boolean;
  /** A search field above the tree. @default true when there are more than 8 items in all */
  searchable?: boolean;
  /** @default 'Search' */
  searchPlaceholder?: string;
  /** Shown when the search matches nothing. @default 'No matches' */
  emptyMessage?: ReactNode;
  /** Which branches start open: those holding the selection, or all. @default 'selection' */
  defaultExpanded?: 'selection' | 'all';
  /** Narrowest the panel gets, px; it is never narrower than the trigger. @default 240 */
  panelMinWidth?: number;
}

interface Entry {
  item: TreeSelectItem;
  parent: string | null;
  depth: number;
}

interface Row {
  item: TreeSelectItem;
  depth: number;
  branch: boolean;
  open: boolean;
}

function index(items: readonly TreeSelectItem[]) {
  const byValue = new Map<string, Entry>();
  const walk = (list: readonly TreeSelectItem[], parent: string | null, depth: number) => {
    for (const item of list) {
      byValue.set(item.value, { item, parent, depth });
      if (item.children?.length) walk(item.children, item.value, depth + 1);
    }
  };
  walk(items, null, 0);
  return byValue;
}

const ancestorsOf = (byValue: Map<string, Entry>, value: string | undefined) => {
  const out: string[] = [];
  for (let at = value ? byValue.get(value)?.parent : null; at; at = byValue.get(at)?.parent ?? null) out.push(at);
  return out;
};

const branchValues = (byValue: Map<string, Entry>) =>
  [...byValue.values()].filter((entry) => entry.item.children?.length).map((entry) => entry.item.value);

/** A single choice from a tree — layers, folders, nested categories — in an
 * anchored panel: disclosure arrows, indentation by depth, search, and full
 * keyboard control (↑↓ move, → open or step in, ← close or step out, Enter
 * choose, Esc clear the search or close). A long tree scrolls. */
export const TreeSelect = forwardRef<HTMLDivElement, TreeSelectProps>(function TreeSelect(
  {
    items,
    value,
    defaultValue,
    onValueChange,
    placeholder = 'Select',
    label,
    size = 'md',
    fullWidth = false,
    searchable,
    searchPlaceholder = 'Search',
    emptyMessage = 'No matches',
    defaultExpanded = 'selection',
    panelMinWidth = 240,
    className,
    onKeyDown,
    ...props
  },
  forwardedRef
) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const selectedValue = value !== undefined ? value : uncontrolledValue;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [active, setActive] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const treeId = useId();
  // Inside a Popover, the panel counts as inside it and sits above it.
  const layer = useFloatingLayer(rootRef, panelRef);

  const byValue = useMemo(() => index(items), [items]);
  const searching = searchable ?? byValue.size > 8;
  const selected = selectedValue !== undefined ? byValue.get(selectedValue)?.item : undefined;
  const needle = query.trim().toLowerCase();

  // What shows: the open branches, or while searching every match with the
  // branches that lead to it (opened).
  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];
    if (needle) {
      const keep = new Set<string>();
      for (const entry of byValue.values()) {
        if (!entry.item.label.toLowerCase().includes(needle)) continue;
        keep.add(entry.item.value);
        for (const ancestor of ancestorsOf(byValue, entry.item.value)) keep.add(ancestor);
      }
      const walk = (list: readonly TreeSelectItem[], depth: number) => {
        for (const item of list) {
          if (!keep.has(item.value)) continue;
          const kids = item.children?.filter((child) => keep.has(child.value)) ?? [];
          out.push({ item, depth, branch: kids.length > 0, open: kids.length > 0 });
          if (kids.length) walk(item.children!, depth + 1);
        }
      };
      walk(items, 0);
      return out;
    }
    const walk = (list: readonly TreeSelectItem[], depth: number) => {
      for (const item of list) {
        const branch = !!item.children?.length;
        const isOpen = branch && expanded.has(item.value);
        out.push({ item, depth, branch, open: isOpen });
        if (isOpen) walk(item.children!, depth + 1);
      }
    };
    walk(items, 0);
    return out;
  }, [byValue, expanded, items, needle]);

  const floating = useAnchoredOverlay({
    open,
    anchorRef: rootRef,
    panelRef,
    placement: 'bottom-start',
    offset: 4,
    fitHeight: true,
  });

  const classes = [
    'fk-dropdown',
    `fk-dropdown--${size}`,
    'fk-tree-select',
    fullWidth && 'fk-dropdown--full',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const openPanel = () => {
    setQuery('');
    setExpanded(
      new Set(defaultExpanded === 'all' ? branchValues(byValue) : ancestorsOf(byValue, selectedValue))
    );
    setActive(selected ? selected.value : (items[0]?.value ?? null));
    setOpen(true);
  };

  const closePanel = (returnFocus = false) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  };

  const choose = (item: TreeSelectItem) => {
    if (item.disabled) return;
    if (item.value !== selectedValue) {
      if (value === undefined) setUncontrolledValue(item.value);
      onValueChange?.(item.value);
    }
    closePanel(true);
  };

  const toggle = (itemValue: string, force?: boolean) =>
    setExpanded((current) => {
      const next = new Set(current);
      const shouldOpen = force ?? !next.has(itemValue);
      if (shouldOpen) next.add(itemValue);
      else next.delete(itemValue);
      return next;
    });

  // Focus moves into the panel once it is placed: the search field, or the tree.
  useEffect(() => {
    if (!open || !floating.positioned) return;
    (searching ? searchRef.current : listRef.current)?.focus({ preventScroll: true });
  }, [open, floating.positioned, searching]);

  // The active row stays in view (opened on the selection, it starts centred).
  const centred = useRef(false);
  useEffect(() => {
    if (!open) {
      centred.current = false;
      return;
    }
    if (!floating.positioned || !active) return;
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>(`[data-value="${CSS.escape(active)}"]`);
    if (!list || !row) return;
    if (!centred.current) {
      centred.current = true;
      list.scrollTop = Math.max(0, row.offsetTop - (list.clientHeight - row.offsetHeight) / 2);
      return;
    }
    if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
    else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
    }
    // Not on `rows`: opening a branch under the pointer never scrolls the list.
  }, [active, open, floating.positioned]);

  // While searching, the first match is active.
  const firstMatch = needle
    ? (rows.find((row) => row.item.label.toLowerCase().includes(needle))?.item.value ?? null)
    : null;
  useEffect(() => {
    if (open && needle) setActive(firstMatch);
  }, [firstMatch, needle, open]);

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (event: PointerEvent) => {
      if (layer.contains(event.target)) return;
      closePanel();
    };
    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => document.removeEventListener('pointerdown', handlePointerDown, true);
  }, [open]);

  const activeIndex = active ? rows.findIndex((row) => row.item.value === active) : -1;

  const handlePanelKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const row = activeIndex >= 0 ? rows[activeIndex] : undefined;
    const move = (to: number) => {
      const target = rows[Math.min(rows.length - 1, Math.max(0, to))];
      if (target) setActive(target.item.value);
    };
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        move(activeIndex + 1);
        return;
      case 'ArrowUp':
        event.preventDefault();
        move(activeIndex - 1);
        return;
      case 'Home':
      case 'End':
        if (searching && query) return;
        event.preventDefault();
        move(event.key === 'Home' ? 0 : rows.length - 1);
        return;
      case 'ArrowRight':
        if (!row || (searching && query)) return;
        event.preventDefault();
        if (row.branch && !row.open) toggle(row.item.value, true);
        else if (row.open) move(activeIndex + 1);
        return;
      case 'ArrowLeft': {
        if (!row || (searching && query)) return;
        event.preventDefault();
        if (row.open) toggle(row.item.value, false);
        else {
          const parent = byValue.get(row.item.value)?.parent;
          if (parent) setActive(parent);
        }
        return;
      }
      case 'Enter':
        event.preventDefault();
        if (!row) return;
        if (row.item.disabled) {
          if (row.branch && !needle) toggle(row.item.value);
        } else choose(row.item);
        return;
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        if (query) setQuery('');
        else closePanel(true);
        return;
      case 'Tab':
        closePanel();
        return;
    }
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    if (!open) openPanel();
  };

  const rowId = (itemValue: string) => `${treeId}-${itemValue.replace(/[^a-zA-Z0-9_-]/g, '_')}`;

  return (
    <div
      ref={(node) => {
        rootRef.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      }}
      {...props}
      className={classes}
      onKeyDown={onKeyDown}
    >
      <button
        ref={triggerRef}
        className="fk-dropdown__trigger"
        type="button"
        aria-label={label}
        aria-haspopup="tree"
        aria-expanded={open}
        aria-controls={open ? treeId : undefined}
        onClick={() => (open ? closePanel() : openPanel())}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className="fk-dropdown__value fk-tree-select__value">
          {selected?.icon != null && (
            <span className="fk-tree-select__icon" aria-hidden="true">
              {selected.icon}
            </span>
          )}
          <span className="fk-tree-select__value-label">{selected?.label ?? placeholder}</span>
        </span>
        <ChevronDownIcon className="fk-dropdown__chevron" aria-hidden="true" />
      </button>
      {open && (
        <FloatingPortal layer={layer}>
          <div
            ref={panelRef}
            className="fk-dropdown__menu fk-tree-select__panel"
            data-side={floating.side}
            data-positioned={floating.positioned || undefined}
            style={{
              ...floating.style,
              minWidth: Math.max(panelMinWidth, floating.anchorWidth ?? 0),
              zIndex: layer.zIndex,
            }}
            onKeyDown={handlePanelKeyDown}
          >
            {searching && (
              <label className="fk-tree-select__search">
                <MagnifyingGlassIcon className="fk-tree-select__search-icon" aria-hidden="true" />
                <input
                  ref={searchRef}
                  className="fk-tree-select__search-input"
                  type="text"
                  value={query}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  aria-controls={treeId}
                  aria-activedescendant={active ? rowId(active) : undefined}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
            )}
            <div
              ref={listRef}
              className="fk-tree-select__list"
              id={treeId}
              role="tree"
              aria-label={label}
              tabIndex={searching ? -1 : 0}
              aria-activedescendant={!searching && active ? rowId(active) : undefined}
            >
              {rows.length === 0 && <div className="fk-tree-select__empty">{emptyMessage}</div>}
              {rows.map((row) => {
                const isSelected = row.item.value === selectedValue;
                return (
                  <div
                    key={row.item.value}
                    id={rowId(row.item.value)}
                    className="fk-tree-select__row"
                    role="treeitem"
                    data-value={row.item.value}
                    data-active={row.item.value === active || undefined}
                    aria-level={row.depth + 1}
                    aria-selected={isSelected}
                    aria-expanded={row.branch ? row.open : undefined}
                    aria-disabled={row.item.disabled || undefined}
                    style={{ '--fk-tree-select-depth': row.depth } as CSSProperties}
                    onPointerMove={() => {
                      if (active !== row.item.value) setActive(row.item.value);
                    }}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      if (!row.item.disabled) choose(row.item);
                      else if (row.branch && !needle) toggle(row.item.value);
                    }}
                  >
                    <span className="fk-tree-select__disclosure">
                      {row.branch && (
                        <button
                          type="button"
                          className="fk-tree-select__toggle"
                          tabIndex={-1}
                          aria-label={row.open ? 'Close' : 'Open'}
                          disabled={!!needle}
                          onClick={(event) => {
                            event.stopPropagation();
                            toggle(row.item.value);
                          }}
                        >
                          {row.open ? <ChevronDownIcon /> : <ChevronRightIcon />}
                        </button>
                      )}
                    </span>
                    {row.item.icon != null && (
                      <span className="fk-tree-select__icon" aria-hidden="true">
                        {row.item.icon}
                      </span>
                    )}
                    <span className="fk-tree-select__label">{row.item.label}</span>
                    {row.item.description != null && (
                      <span className="fk-tree-select__description">{row.item.description}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </FloatingPortal>
      )}
    </div>
  );
});
