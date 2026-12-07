---
name: EasingPicker
status: review
since: 0.5.0
import: import { EasingPicker } from '@presentstandards/framekit-ui'
---

# EasingPicker

> A small button drawn as an easing's own curve — sit it on the line between two keyframes — that opens the presets and an editable curve.

## When to use

- A timeline shows keyframes and each stretch between two of them has its own easing: put one picker at the middle of each stretch.
- Any compact place an easing is chosen and its shape should read at a glance.

## When not to use

- Use [EasingGraph](./easing-graph.md) on its own in an inspector with room for the full curve.

## Anatomy

- `fk-easing-picker` — the wrapper (a kit `Popover`).
- `fk-easing-picker__trigger` — 16 px button showing the curve (`EasingGlyph`); a step for Hold. `data-open`, `data-hold`.
- `fk-easing-picker__panel` — the popover: `__presets` (two columns of `__preset` buttons, each with its glyph; `aria-pressed` on the current one), the `EasingGraph`, and an optional `__detail` caption.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `string \| EasingCurve` | — | A preset's `value`, or a custom curve. A curve matching a preset shows that preset as current. |
| `onValueChange` | `(value) => void` | — | A preset's value when one is picked; the curve when the graph is edited. |
| `presets` | `EasingPreset[]` | `EASING_PICKER_PRESETS` | `{ value, label, curve }`; `curve: 'hold'` for no tween. The default is Linear, Ease, Ease in, Ease out, Ease in out, Hold. |
| `open` / `onOpenChange` | `boolean` / `(open) => void` | — | Control the popover. |
| `placement` | `PopoverPlacement` | `'bottom'` | Where it opens. |
| `detail` | `ReactNode` | — | Quiet caption under the graph (what the easing applies to). |
| `label` | `string` | `'Easing'` | Accessible name; the button reads "label: preset name". |
| `disabled` | `boolean` | `false` | Mutes the button and keeps it closed. |

Also exported: `EasingGlyph` (`{ curve, size? }`, a curve drawn small), `easingPickerPreset(value, presets?)` (the preset a value names or matches).

Forwards `ref` to the wrapper; spreads rest props onto it.

## Tokens used

| Token | Role |
| --- | --- |
| `--fk-easing-picker-size` | Button size |
| `--fk-easing-picker-panel-width` | Popover width (two preset columns) |
| `--fk-easing-picker-bg`, `--fk-easing-picker-border`, `--fk-easing-picker-border-hover` | Resting button |
| `--fk-easing-picker-border-open`, `--fk-easing-picker-glyph-open` | Open button |
| `--fk-easing-picker-glyph` | Curve colour |

## Keyboard & accessibility

- The button is focusable; Enter or Space opens the popover, Escape closes it.
- Presets are buttons with `aria-pressed`; the graph keeps EasingGraph's arrow-key editing.

## Examples

```tsx
import { EasingPicker } from '@presentstandards/framekit-ui';

<EasingPicker
  value={key.easing}
  onValueChange={(next) => setEasing(key.id, next)}
  detail="0.40 s → 1.20 s"
  label="Opacity easing"
/>
```

## Do / Don't

- **Do** centre it on the stretch it eases, and leave it out when the stretch is too short to hold it.
- **Don't** use it for a value that is not an easing.
