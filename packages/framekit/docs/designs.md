# Frame Kit — Designs

> One kit, several complete looks. A design restyles every component through
> tokens, so an app changes its whole look with one root attribute and no other
> code. Frame is the default; Studio is the second design. Raw token values live
> in [the token reference](./tokens.md).

## The designs

| Design   | Attribute               | Character                                                                                                                                                                                      |
| -------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frame    | none (the default)      | Uppercase mono micro-labels, quiet outlined controls, graphite accent, 30px controls, Radix icons on a 15px grid.                                                                               |
| Studio   | `data-design="studio"`  | A pro design-tool look: 11px Inter at 450/550, filled borderless fields with values set left beside their prefix, plain rows on hairline sections, rounded menus whose highlighted item is solid blue (a step darker than the panels in dark), one blue for action and selection, thin Tabler line icons. |

Studio has two densities: `compact` (24px controls, the default) and
`comfortable` (28px), set with `data-density="comfortable"`. Frame's controls
are 30px; `data-controls="compact"` on the root, or on any panel or section,
brings every kit control inside to one 24px row height: medium fields
(dropdowns, segmented switches, inputs, colour fields, steppers, drag values)
take the small height, checkbox rows, switch rows and disclosure headers match
them, and rulers take their small track. Use it for dense inspectors where
mixed controls should line up. It sizes controls only; Sidebar's `density`
prop (`data-density`) still sets panel spacing.

```html
<section data-controls="compact">…</section>
```

## Switching

Set the design on the root element, before first paint where possible:

```html
<html data-design="studio" data-density="comfortable"></html>
```

Or at runtime:

```ts
import {
  applyFrameKitDesign,
  applyFrameKitDensity,
  getFrameKitDesign,
  resetFrameKitDesign,
} from '@presentstandards/framekit-ui';

applyFrameKitDesign('studio'); // 'frame' removes the attribute
applyFrameKitDensity('comfortable'); // 'compact' removes it
getFrameKitDesign(); // 'frame' | 'studio'
resetFrameKitDesign(); // back to Frame, default density
```

Theme (`data-theme`), accent (`data-accent` or `applyAccent`) and the
transparent surface style (`data-style`) all still apply on top of any design.
Studio uses its own blue only while no accent preset or custom accent is set.

**Where attributes go.** In Frame, theme, accent and token overrides work on
the root or on any wrapper, exactly as before designs existed (a dark
`<aside data-theme="dark">`, an accent on one panel, `--fk-space-3` on an
inspector). Set the design itself on the root. Inside Studio, put theme and
accent on the root as well: Studio's own colour choices are worked out there,
so a theme set on a subtree inside a Studio page keeps Studio's root values.

## Icons

Every icon can carry a drawing per design. Studio's icons are 24px line
drawings (Tabler Icons, MIT, plus Frame Kit's own for creative-tool glyphs),
shown cropped to their 20px working area so they read at the same size as
Frame's. Both drawings are in the markup and CSS shows the active design's, so
switching design swaps every icon at once. An icon with no drawing for a design
keeps Frame's. Studio's line weight is `--fk-icon-stroke` (1.25 units, about
1px at 16px).

## How a design works

Tokens come in three layers, and a design overrides any of them under its own
`[data-design]` attribute:

1. **Theme tokens.** The colour ramp and semantics (`--fk-gray-*`, `--fk-bg-*`,
   `--fk-text-*`, `--fk-border-*`, accent, status). A design that changes
   colour states them for light (`:not([data-theme='dark'])`) and dark
   (`[data-theme='dark']`), and an accent block guarded by `:not([data-accent])`
   so presets still win.
2. **Design tokens** (the "Design layer" block in `tokens.css`):
   - control heights `--fk-control-h-xs/sm/md/lg`
   - icon sizes `--fk-icon-*` and `--fk-icon-stroke`
   - line heights `--fk-lh-*`
   - weight roles `--fk-fw-control` / `--fk-fw-strong`
   - `--fk-tracking-ui` and `--fk-border-width`
   - fields `--fk-field-*`
   - the label voice `--fk-label-*`
   - menus `--fk-menu-*`

   The field, label, menu and weight-role tokens are, like component tokens,
   read with fallbacks rather than declared on `:root`; `tokens.css` lists
   their defaults in comments.

   The type scale, radii, spacing, shadows and motion tokens are design-level too.
3. **Component tokens.** Every component reads its own `--fk-<component>-*`
   tokens: sizes, paddings, colours per state, type, radii, shadows, motion.
   They are listed, with their Frame defaults, in a comment at the top of
   each stylesheet. Each is read with its default as a `var()` fallback at
   the point of use, so it resolves on the element itself: set it on the
   root, under a design, or on any wrapper to restyle that component there.

A design changes the shared layers first, then any component tokens it wants to
treat differently (Studio, for example, removes the box around toggle rows and
sets values in Inter). Override tokens, never selectors: size and variant
modifiers keep working because they read the same tokens.

## Adding a design

1. Create `src/styles/designs/<name>.css`. Write blocks for:
   - `[data-design='<name>']` (shape, type, size, component treatments)
   - `[data-design='<name>']:not([data-theme='dark'])` and `[data-design='<name>'][data-theme='dark']` (colour)
   - accent blocks guarded by `:not([data-accent])`
   - optionally `[data-density='comfortable']`

   Restate the transparent surface style if the design changes surfaces (see `studio.css`).
2. Import it in `src/styles/index.css` after the components.
3. Add the name to `FRAMEKIT_DESIGNS` in `src/style/framekit-design.ts`.
4. Optionally add icon drawings. Today the generator reads `icons-studio/`; a new
   design's set needs the same treatment in `scripts/generate-icons.mjs` and
   `createIcon`.
5. Check every text colour against its surfaces for 4.5:1 (3:1 for large text
   and non-text indicators), in light and dark.
6. Prove Frame did not change: `node scripts/style-snapshot.mjs` before and
   after, then `--diff`.

## Rules

- A design only overrides tokens, plus the rare scoped rule where a component's
  structure needs it (keep these few and documented in the design file).
- Never write raw values in components. If a design needs to change something
  that has no token, read a new token with the current value as its `var()`
  fallback (and list it in the file's token comment), then prove Frame is
  unchanged.
- Don't declare component tokens on `:root`: a default declared there is
  worked out once on `<html>`, and scoped themes, accents and wrapper
  overrides stop reaching the component.
- Keep every design complete in both themes.
