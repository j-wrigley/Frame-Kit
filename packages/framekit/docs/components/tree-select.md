---
name: TreeSelect
status: stable
since: 0.5.0
import: import { TreeSelect } from '@presentstandards/framekit-ui'
---

# TreeSelect

> One choice from a tree — layers, folders, nested categories — in the
> Dropdown's trigger and an anchored panel: a search field over a scrolling
> tree with disclosure arrows, indented by depth like a layers panel.

## When to use

- Picking one item from nested structure, such as a layer inside groups and
  frames, a file in folders, or a category in sub-categories.
- A flat list long enough to need a search (pass items without children).

## When not to use

- Use [Dropdown](./dropdown.md) for a short flat list.
- Use [Combobox](./combobox.md) when a typed value is valid too.
- Use [LayerRow](./layer-row.md) for the layers panel itself (reordering,
  visibility, renaming); TreeSelect only chooses.

## Anatomy

The trigger is the Dropdown's (`.fk-dropdown.fk-dropdown--sm|md.fk-tree-select`
with `.fk-dropdown__trigger`), showing the chosen item's icon and label. The
panel is portaled to `document.body`: `.fk-dropdown__menu.fk-tree-select__panel`
holding `.fk-tree-select__search` (an input) and `.fk-tree-select__list`
(`role="tree"`) of `.fk-tree-select__row` (`role="treeitem"`) rows:
`__disclosure` (a `__toggle` arrow on branches), `__icon`, `__label`,
`__description`. Depth is `--fk-tree-select-depth` on each row, applied as
left padding, so a row's hover and selection span the panel.

## Behaviour

- Opens with the branches holding the current choice open (or every branch,
  `defaultExpanded="all"`), scrolled so the choice is centred.
- Typing in the search shows every item whose label contains the text, with
  the branches leading to it, opened; the first match is active.
- Clicking a row chooses it and closes. A `disabled` item is shown for
  structure: clicking it opens or closes its branch instead. The arrow opens
  or closes a branch without choosing.
- The panel opens on whichever side has room, caps its height
  (`--fk-tree-select-max-h`, 400px) and scrolls the tree; the search stays put.

## Props

| Prop               | Type                        | Default        | Description                                                            |
| ------------------ | --------------------------- | -------------- | ---------------------------------------------------------------------- |
| `items`            | `TreeSelectItem[]`          | —              | `{ value, label, icon?, description?, disabled?, children? }`.         |
| `value`            | `string`                    | —              | Controlled selected value.                                             |
| `defaultValue`     | `string`                    | —              | Initial uncontrolled value.                                            |
| `onValueChange`    | `(value: string) => void`   | —              | Called when an enabled item is chosen.                                 |
| `placeholder`      | `ReactNode`                 | `'Select'`     | Trigger text when nothing is chosen.                                   |
| `label`            | `string`                    | —              | Accessible name for the trigger and the tree.                          |
| `size`             | `'sm' \| 'md'`              | `'md'`         | Trigger density, as Dropdown.                                          |
| `fullWidth`        | `boolean`                   | `false`        | Stretches the trigger to the available width.                          |
| `searchable`       | `boolean`                   | more than 8    | Shows the search field (default: when there are more than 8 items).    |
| `searchPlaceholder`| `string`                    | `'Search'`     | Search field placeholder and name.                                     |
| `emptyMessage`     | `ReactNode`                 | `'No matches'` | Shown when the search matches nothing.                                 |
| `defaultExpanded`  | `'selection' \| 'all'`      | `'selection'`  | Which branches start open.                                             |
| `panelMinWidth`    | `number`                    | `240`          | Narrowest panel, px; never narrower than the trigger.                  |

Values must be unique across every level.

## Keyboard & accessibility

- Arrow Down / Arrow Up on the trigger open the panel. Focus goes to the search
  field (or the tree when there is no search); rows are
  `aria-activedescendant` targets, so typing always reaches the search.
- **↑ ↓** move; **→** opens a branch, then steps into it; **←** closes it, then
  steps to its parent; **Home / End** go to the first and last row (when the
  search is empty); **Enter** chooses; **Escape** clears the search, then
  closes and returns focus to the trigger; **Tab** closes.
- Rows carry `aria-level`, `aria-expanded`, `aria-selected` and
  `aria-disabled`.

## Tokens used

| Token                     | Role                                       |
| ------------------------- | ------------------------------------------ |
| `--fk-bg-control`         | Active row fill                            |
| `--fk-accent-text`        | The current choice                         |
| `--fk-text-secondary`     | Row text                                   |
| `--fk-text-tertiary`      | Icons, arrows, structure-only rows, search |
| `--fk-border-subtle`      | Rule under the search                      |
| `--fk-tree-select-step`   | Indent per level (16px)                    |
| `--fk-tree-select-max-h`  | Panel height cap (400px)                   |

## Example

```tsx
<TreeSelect
  size="sm"
  fullWidth
  label="Form layer"
  placeholder="Choose layer"
  value={layerId}
  onValueChange={setLayerId}
  items={[
    {
      value: 'frame-1', label: 'Frame 1', icon: <FrameIcon />,
      children: [
        { value: 'logo', label: 'Logo', icon: <GroupIcon />, children: [
          { value: 'mark', label: 'Mark', icon: <ComponentPlaceholderIcon /> },
        ] },
      ],
    },
  ]}
/>
```

## Do / Don't

- **Do** give every row its type icon so structure reads at a glance.
- **Do** show containers that can't be chosen as `disabled` rather than
  dropping them: the tree keeps its shape.
- **Don't** use it to manage layers; it only chooses one.
