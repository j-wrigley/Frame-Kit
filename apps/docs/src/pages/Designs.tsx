import {
  Button,
  CheckIcon,
  Input,
  LayerRow,
  SegmentedSwitch,
  SidebarSection,
  Slider,
  Toggle,
} from '@presentstandards/framekit-ui';
import { useState } from 'react';
import { PageHeader, Section } from '../components/Page';
import { setDensity, setDesign, useDensity, useDesign } from '../lib/design-store';

const DESIGNS = [
  {
    id: 'frame',
    name: 'Frame',
    summary:
      'The original Frame Kit look. Uppercase mono labels, quiet outlined controls, graphite accent, 30px controls and Radix line icons.',
  },
  {
    id: 'studio',
    name: 'Studio',
    summary:
      'A pro design-tool look. 11px Inter in light weights, filled borderless fields, plain rows, light rounded menus, one blue for action and selection, and thin Tabler line icons. Compact (24px) or comfortable (28px).',
  },
] as const;

const CHANGES = [
  ['Type', 'Inter 13px · 500 labels', 'Inter 11px · 450 regular, 550 strong'],
  ['Labels', 'Uppercase mono micro-labels', 'Sentence case, muted'],
  ['Values', 'Mono', 'Inter with even-width figures'],
  ['Controls', '30px, outlined, 4px corners', '24px or 28px, filled, 5px corners'],
  ['Rows', 'Boxed rows', 'Plain rows on hairline sections'],
  ['Menus', '6px corners, 4px padding', '12px corners, 8px padding, soft layered shadow'],
  ['Accent', 'Graphite', 'Blue (any accent preset still applies)'],
  ['Icons', 'Radix, 15px grid, filled', 'Tabler and Frame Kit, 24px grid, 1px line'],
] as const;

const DENSITY_OPTIONS = [
  { value: 'compact', label: 'Compact' },
  { value: 'comfortable', label: 'Comfortable' },
] as const;

export function Designs() {
  const design = useDesign();
  const density = useDensity();
  const [opacity, setOpacity] = useState(82);
  const [snap, setSnap] = useState(true);

  return (
    <>
      <PageHeader
        eyebrow="Foundations"
        title="Designs"
        lede="One kit, several complete looks. A design restyles every component through tokens, so an app changes its whole look with one attribute and no other code."
      />

      <Section title="Choose a design">
        <p className="section-intro">
          The whole site switches as you choose. The same components render below in the active
          design; the sidebar footer switches too.
        </p>
        <div className="designs-grid">
          {DESIGNS.map((item) => (
            <div className="designs-card" data-active={design === item.id || undefined} key={item.id}>
              <div className="designs-card__head">
                <span className="designs-card__title">
                  <span className="designs-card__name">{item.name}</span>
                  <span className="docs-beta">Beta</span>
                </span>
                {design === item.id && <CheckIcon aria-label="Active" />}
              </div>
              <p>{item.summary}</p>
              <Button
                size="sm"
                variant={design === item.id ? 'secondary' : 'primary'}
                disabled={design === item.id}
                onClick={() => setDesign(item.id)}
              >
                {design === item.id ? 'In use' : `Use ${item.name}`}
              </Button>
            </div>
          ))}
        </div>
        {design !== 'frame' && (
          <div className="designs-density">
            <span>Density</span>
            <SegmentedSwitch
              aria-label="Density"
              options={DENSITY_OPTIONS}
              value={density}
              onValueChange={(value) => setDensity(value as 'compact' | 'comfortable')}
            />
          </div>
        )}
      </Section>

      <Section title="In the active design">
        <div className="demo">
          <div className="designs-sample">
            <SidebarSection label="Layout">
              <div className="designs-sample__pair">
                <Input size="sm" label="X" suffix="px" align="end" defaultValue="128" />
                <Input size="sm" label="Y" suffix="px" align="end" defaultValue="96" />
              </div>
            </SidebarSection>
            <SidebarSection label="Appearance">
              <Slider label="Opacity" value={opacity} onValueChange={setOpacity} formatValue={(v) => `${v}%`} />
              <label className="designs-sample__toggle">
                <span>Snap to pixels</span>
                <Toggle checked={snap} onChange={(event) => setSnap(event.currentTarget.checked)} aria-label="Snap to pixels" />
              </label>
            </SidebarSection>
            <SidebarSection label="Layers">
              <LayerRow label="Hero image" meta="1920 × 1080" selected />
              <LayerRow label="Caption" meta="Text" />
            </SidebarSection>
            <div className="designs-sample__actions">
              <Button size="sm">Cancel</Button>
              <Button size="sm" variant="primary">
                Export
              </Button>
            </div>
          </div>
        </div>
      </Section>

      <Section title="What changes">
        <div className="designs-table" role="table" aria-label="Frame and Studio compared">
          <div className="designs-table__row designs-table__row--head" role="row">
            <span role="columnheader">Part</span>
            <span role="columnheader">Frame</span>
            <span role="columnheader">Studio</span>
          </div>
          {CHANGES.map(([part, frame, studio]) => (
            <div className="designs-table__row" role="row" key={part}>
              <span role="cell">{part}</span>
              <span role="cell">{frame}</span>
              <span role="cell">{studio}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Use a design in your app">
        <p className="section-intro">
          Every design ships inside the one stylesheet. Set it on the root element, before first
          paint if you can, or switch it at runtime. Theme and accent still apply on top.
        </p>
        <pre className="code-block">{`<html data-design="studio" data-density="comfortable">`}</pre>
        <pre className="code-block">{`import { applyFrameKitDesign, applyFrameKitDensity } from '@presentstandards/framekit-ui';

applyFrameKitDesign('studio');        // 'frame' removes the attribute
applyFrameKitDensity('comfortable');  // 'compact' is the default`}</pre>
        <p className="section-note">
          Set data-design, data-theme and data-accent on the root element: design tokens resolve
          there. Icons swap with the design automatically; an icon without its own drawing in a
          design keeps Frame's.
        </p>
      </Section>

      <Section title="Make a new design">
        <p className="section-intro">
          A design is one stylesheet in <code>styles/designs/</code> that overrides tokens under
          its own <code>[data-design]</code> attribute: shared tokens for type, shape, size,
          colour, fields, labels and menus, then any component tokens it wants to change. Add its
          name to <code>FRAMEKIT_DESIGNS</code>, and drawings to <code>icons-&lt;design&gt;/</code>{' '}
          if it brings its own icons. The full guide is in the designs spec.
        </p>
      </Section>
    </>
  );
}
