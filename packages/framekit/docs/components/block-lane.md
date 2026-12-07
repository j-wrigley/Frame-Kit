---
name: BlockLane
status: review
since: 0.5.0
import: import { BlockLane } from '@presentstandards/framekit-ui'
---

# BlockLane

> A row-scale lane of blocks — things that run for a while — for a host's own multi-track timeline, beside keyframe rows on the same ruler.

## When to use

- A motion timeline needs to show animations, effects or transitions that span time (a text animation from 0.4 s to 1.2 s, an effect active from 2 s with a fade in and out) next to keyframe lanes.
- Each block's timing belongs to the application (a node's Start and Duration); the lane only shows it and reports edits.

## When not to use

- Use [VideoTimeline](./video-timeline.md) for a self-contained editorial timeline with its own ruler, playhead, split and mute.
- Use [KeyframeLane](./keyframe-lane.md) for discrete events on one property in an inspector.

## Anatomy

- `fk-block-lane` — the row. Maps 0 → `duration` across its full width, no inset; its height is rows × `rowHeight`.
- `fk-block-lane__block` — one block, absolutely placed. `data-active`, `data-selected`, `data-locked`, `data-dragging`; `data-block-id` carries the block's id (for a host's box-select hit test).
- `fk-block-lane__body` — the block's button, sized like a compact VideoTimeline clip. `__chip` holds the icon and `__copy`: the `__label` over a quiet mono `__meta` detail line ("In + Out · 1.20 s"). While a block is dragged the detail line shows the exact times it lands on (`data-live`). The words never move — always left-aligned — and the ramps draw behind them. Drag to move; double-click or Enter to open.
- `fk-block-lane__ramp` — entrance (`data-side="in"`) and exit (`data-side="out"`): a soft tint under a smooth ease curve (`__ramp-area`, `__ramp-curve`).
- `fk-block-lane__trim` — the outer 10 px of each end: drag to change the length. A rounded accent cap runs down the edge on hover and when selected.
- `fk-block-lane__ramp-handle` — a small white pill where a ramp ends: drag to lengthen or shorten the entrance/exit. White and inside the block where trim caps are accent and on the edge, so the two never read alike.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `blocks` | `BlockLaneBlock[]` | — | In the order they apply. Overlapping blocks stack into rows, earlier ones higher (`blockLaneRows`). |
| `duration` | `number` | — | The lane's full length, in the same unit as block times. |
| `activeId` | `string \| null` | `null` | Selected block. |
| `onActiveIdChange` | `(id) => void` | — | A block was pressed or focused. |
| `selectedIds` | `string[]` | — | Several selected blocks. May hold ids from other lanes: one selection across a timeline. |
| `onSelectedIdsChange` | `(ids) => void` | — | A press changed the selection: Shift/Cmd-click adds or removes; a plain press on an unselected block selects only it; a press on a selected block keeps the selection. |
| `onBlockChange` | `(id, next, part) => void` | — | Continuously while dragging, once per keyboard nudge. `next` is `{ start, duration, ramps? }`; `part` is `'move' \| 'start' \| 'end' \| 'ramp-in' \| 'ramp-out'`. Reports the pressed block: when it is one of several selected, apply the same move to the others. |
| `onEditStart` / `onEditEnd` | `(id, part) => void` | — | Bracket one undo step around a drag or nudge. |
| `onBlockOpen` | `(id) => void` | — | Double-click (anywhere on the block) or Enter: open the block's settings. |
| `onBlockDelete` | `(id) => void` | — | Delete or Backspace on a focused block (delete the whole selection when it is one of several). |
| `blockMenu` | `(id) => ContextMenuItem[]` | — | The block's right-click menu (kit `ContextMenu`). A right-click selects the block first. |
| `snap` | `(time) => number` | identity | Applied to every edge while dragging (frames, neighbours). |
| `minDuration` | `number` | `duration / 200` | Shortest block a trim leaves. |
| `step` | `number` | `duration / 100` | Arrow-key nudge; Shift × 10. |
| `rowHeight` | `number` | `40` | Px per row — the compact VideoTimeline lane. |
| `editable` | `boolean` | `true` | Moving, trimming and ramps. |
| `label` | `string` | `'Blocks'` | Accessible lane name. |
| `formatTime` | `(time) => string` | seconds, 2 dp | The detail line, the live readout and assistive text. |
| `showDuration` | `boolean` | `true` | Adds each block's length to its detail line. |

`BlockLaneBlock`: `id`, `start`, `duration`, `label`, `meta?`, `icon?`, `ramps?: { in?, out? }` (lengths from each end; omit a side for none; they never cross), `locked?` (dashed, cannot be edited — a value driven elsewhere).

Forwards `ref`; spreads rest props onto the root element.

## Tokens used

| Token | Role |
| --- | --- |
| `--fk-block-lane-bg`, `--fk-block-lane-border`, `--fk-block-lane-radius` | Resting block (soft inset ring, rounded) |
| `--fk-block-lane-bg-active`, `--fk-block-lane-ring-active` | Selected block |
| `--fk-block-lane-ramp`, `--fk-block-lane-ramp-curve` (+ `-active`) | Entrance/exit tint and ease curve |
| `--fk-block-lane-trim-color`, `--fk-block-lane-trim-w` | Trim caps along each end |
| `--fk-block-lane-ramp-handle-bg`, `--fk-block-lane-ramp-handle-border`, `--fk-block-lane-ramp-handle-active` | Ramp handle pills |
| `--fk-block-lane-meta`, `--fk-block-lane-meta-live` | Detail line, live readout |
| `--fk-block-lane-inset`, `--fk-block-lane-trim` | Geometry |

## Keyboard & accessibility

- Each block is a button with an aria-label of its name, detail and time span; `aria-pressed` marks the selected block.
- ← / → move the focused block by `step` (Shift × 10); Alt + ← / → trim its end. Each nudge is one `onEditStart`/`onEditEnd` pair.
- Enter opens the block (`onBlockOpen`); Delete / Backspace removes it (`onBlockDelete`). Locked blocks select, open and delete but do not move.
- Right-click opens `blockMenu` for that block (it keeps a selection the block is part of, so the menu can act on all of it).
- Shift- or Cmd-click adds a block to the selection or removes it.

## Examples

```tsx
import { BlockLane } from '@presentstandards/framekit-ui';

<BlockLane
  blocks={[{ id: 'fade', start: 0.4, duration: 2, label: 'Fade', ramps: { in: 0.5, out: 0.5 } }]}
  duration={timeline.duration}
  activeId={selected}
  onActiveIdChange={select}
  snap={(t) => Math.round(t * fps) / fps}
  onEditStart={beginUndoStep}
  onBlockChange={(id, next) => setTiming(id, next)}
  onEditEnd={endUndoStep}
/>
```

## Do / Don't

- **Do** draw the ruler and playhead once in the host, spanning every lane.
- **Do** keep block timing in your own document and pass it back in — the lane never stores it.
- **Do** hold one `selectedIds` for the whole timeline and pass it to every lane, so a group drag or delete spans rows.
- **Don't** put a BlockLane in an inset panel with its own padding: its 0 must line up with the ruler's 0.
