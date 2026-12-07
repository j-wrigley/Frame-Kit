---
name: Layer row
status: stable
since: 0.1.0
import: import { LayerRow } from '@presentstandards/framekit-ui'
---

# Layer row

> A compact selectable row for canvas layers and saved presets, with contextual icon actions.

## When to use

- A canvas, timeline, or inspector list where one layer is currently selected.
- A preset library with named entries and small trailing metadata.
- Contextual row actions such as visibility, duplicate, export, and delete.
- A dense, nested layer stack (`size="sm"` with `depth` and a disclosure arrow).

## When not to use

- Use `ToggleRow` for one immediate binary setting.
- Use `Dropdown` when choosing a value from a short option list.
- Use `ContextMenu` when actions should be available only from a right-click target.
- Use [Row actions](./row-actions.md) for an explain-then-add 'i' + '+' pair on library rows.
- Do not put a long description or a primary workflow inside a row action strip.

## Anatomy

`LayerRow` renders a root `div`, one primary native button, and optional sibling action
buttons. The `layer` variation can include a leading type icon. The `preset` variation
uses the same row geometry without an icon.

Nested rows add a disclosure arrow button ahead of the primary button (`expanded`), or an
empty slot of the same width (`reserveDisclosure`) so icons line up down a mixed list.
`depth` indents the row's content by `--fk-layer-row-indent` per level; the hover and
selection fill still span the full width.

## Props

| Prop       | Type                  | Default   | Description                                                  |
| ---------- | --------------------- | --------- | ------------------------------------------------------------ |
| `label`    | `ReactNode`           | —         | Required primary row label.                                  |
| `meta`     | `ReactNode`           | —         | Quiet trailing dimensions, type, duration, or preset family. |
| `icon`     | `ReactNode`           | —         | Leading layer-type icon; omit for a preset row.              |
| `variant`  | `'layer' \| 'preset'` | `'layer'` | Icon-led layer or text-led preset treatment.                 |
| `size`     | `'sm' \| 'md'`        | `'md'`    | `sm` is the 28px row for dense layer stacks; hover is a fill alone. |
| `depth`    | `number`              | `0`       | Nesting level; indents the row's content.                    |
| `expanded` | `boolean`             | —         | Adds a disclosure arrow; leave undefined on rows with nothing inside. |
| `onExpandedChange` | `(expanded: boolean) => void` | — | Called with the next open state when the arrow is pressed. |
| `expandLabel` | `string`           | `'Show contents'` | Accessible name of the disclosure arrow.             |
| `reserveDisclosure` | `boolean`    | `false`   | Keeps an empty arrow slot so icons line up beside nested rows. |
| `dropIndicator` | `'before' \| 'after'` | — | Draws the drop line above or below this row while a list is reordered. |
| `dragging` | `boolean`             | `false`   | Dims the row being dragged.                                  |
| `selected` | `boolean`             | `false`   | Marks the current row and keeps its actions visible.         |
| `disabled` | `boolean`             | `false`   | Disables the primary control and all actions.                |
| `actions`  | `LayerRowAction[]`    | `[]`      | Compact contextual actions.                                  |
| `onSelect` | `(event) => void`     | —         | Called when the primary row button is selected.              |

The component forwards its ref and standard `<div>` attributes to the root.

### `LayerRowAction`

| Field      | Type                    | Default     | Description                              |
| ---------- | ----------------------- | ----------- | ---------------------------------------- |
| `id`       | `string`                | —           | Stable, unique action identifier.        |
| `label`    | `string`                | —           | Required accessible action name.         |
| `icon`     | `ReactNode`             | —           | Icon shown in the compact action target. |
| `tone`     | `'default' \| 'danger'` | `'default'` | Standard or destructive intent.          |
| `disabled` | `boolean`               | `false`     | Disables only this action.               |
| `pinned`   | `boolean`               | `false`     | Always shown, such as the eye on a hidden layer; the others still wait for hover. |
| `onSelect` | `(event) => void`       | —           | Called when the action is chosen.        |

## Tokens used

| Token                                      | Role in this component                |
| ------------------------------------------ | ------------------------------------- |
| `--fk-bg-control` / `--fk-border-control`  | Hover and keyboard focus row surface. |
| `--fk-accent-subtle` / `--fk-accent`       | Current-row fill and selection edge.  |
| `--fk-text-primary` / `--fk-text-tertiary` | Label and metadata hierarchy.         |
| `--fk-danger-subtle` / `--fk-danger-text`  | Destructive action feedback.          |
| `--fk-focus-outline`                       | Keyboard focus visibility.            |
| `--fk-layer-row-indent`                    | Indent per `depth` level (16px).      |
| `--fk-layer-row-sm-*`                      | The `sm` row, label, icon and action sizes. |
| `--fk-layer-row-drop-color` / `-drop-width` | The reorder drop line (accent, 2px). |

## Keyboard & accessibility

- The primary control and each action are native buttons; Tab reaches each available control.
- The primary button exposes `aria-current="true"` when `selected`.
- Every action requires a visible-to-assistive-technology `label`; the icon is supplementary.
- Actions become visible when the row is hovered, contains keyboard focus, or is selected.
  A `pinned` action is always visible; hidden actions keep their space, so it never moves.
- The disclosure arrow is a native button with `aria-expanded` and its own `expandLabel`.
- Disabled rows disable every interactive target and retain readable, muted content.

## Examples

```tsx
import { EyeOpenIcon, ImageIcon, LayerRow, TrashIcon } from '@presentstandards/framekit-ui';

<LayerRow
  label="Hero image"
  meta="1920 × 1080"
  icon={<ImageIcon />}
  selected={selectedLayer === 'hero'}
  onSelect={() => setSelectedLayer('hero')}
  actions={[
    { id: 'visibility', label: 'Hide hero image', icon: <EyeOpenIcon />, onSelect: hideHero },
    {
      id: 'delete',
      label: 'Delete hero image',
      icon: <TrashIcon />,
      tone: 'danger',
      onSelect: deleteHero,
    },
  ]}
/>;
```

### A nested, compact stack

```tsx
<LayerRow size="sm" reserveDisclosure label="Headline" icon={<TextIcon />} />
<LayerRow
  size="sm"
  expanded={open}
  onExpandedChange={setOpen}
  expandLabel="Show the template's media"
  label="Template"
  meta="6"
  icon={<LayersIcon />}
/>
{open && (
  <LayerRow
    size="sm"
    depth={1}
    reserveDisclosure
    label="Photo 1"
    icon={<ImageIcon />}
    actions={[
      { id: 'visibility', label: 'Show Photo 1', icon: <EyeClosedIcon />, pinned: true, onSelect: show },
    ]}
  />
)}
```

## Do / Don't

- **Do** keep one clear current row in a related collection.
- **Do** use short, mono-friendly values for metadata and accessible labels for every action.
- **Do** use `variant="preset"` for named saved states without an object-type icon.
- **Do** give every row in a nested list either `expanded` or `reserveDisclosure`, so icons align.
- **Do** pin the eye on a hidden layer, so its state reads without hovering.
- **Do** keep drag-to-reorder in the list: it owns the pointer and passes `dropIndicator` and
  `dragging` to the rows, and offers a keyboard way to move rows too.
- **Don't** make the full row and its actions nested interactive elements.
- **Don't** use the danger tone for an action that can be undone without consequence.
