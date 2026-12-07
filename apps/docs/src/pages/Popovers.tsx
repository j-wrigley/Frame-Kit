import { useState } from 'react';
import {
  Button,
  ColorField,
  ContextMenu,
  CopyIcon,
  CropIcon,
  Dropdown,
  GearIcon,
  MagicWandIcon,
  NestedDropdown,
  Popover,
  ResetIcon,
  SegmentedSwitch,
  Slider,
  ToggleRow,
} from '@presentstandards/framekit-ui';
import { PageHeader, Section } from '../components/Page';

type OpenPopover = 'actions' | 'effects' | 'canvas' | 'export' | null;

const FORMAT_OPTIONS = [
  { value: 'mp4', label: 'MP4', description: 'H.264 video' },
  { value: 'webm', label: 'WebM', description: 'VP9 with alpha' },
  { value: 'gif', label: 'GIF' },
  { value: 'png', label: 'PNG sequence' },
];

const SCALE_OPTIONS = [
  { value: '1x', label: '1x' },
  { value: '2x', label: '2x' },
  { value: '4x', label: '4x' },
];

const FPS_OPTIONS = [
  { value: '24', label: '24' },
  { value: '30', label: '30' },
  { value: '60', label: '60' },
];

export function PopoverPage() {
  const [openPopover, setOpenPopover] = useState<OpenPopover>(null);
  const [lastAction, setLastAction] = useState('No action selected');
  const [opacity, setOpacity] = useState(84);
  const [showShadow, setShowShadow] = useState(true);
  // Three artboards selected; two at 2x, one at 4x until a scale is chosen.
  const [boardScales, setBoardScales] = useState(['2x', '2x', '4x']);
  const [format, setFormat] = useState('mp4');
  const [fps, setFps] = useState('30');
  const [background, setBackground] = useState('#101012');
  const [exportLog, setExportLog] = useState('Nothing picked yet');
  const sharedScale = boardScales.every((scale) => scale === boardScales[0])
    ? boardScales[0]
    : null;

  const open = (name: Exclude<OpenPopover, null>) => openPopover === name;
  const setOpen = (name: Exclude<OpenPopover, null>, nextOpen: boolean) => {
    setOpenPopover(nextOpen ? name : null);
  };
  const selectAction = (action: string) => {
    setLastAction(action);
    setOpenPopover(null);
  };

  return (
    <>
      <PageHeader
        eyebrow="Components"
        title="Popover"
        lede="A compact, non-modal surface for related actions and supporting settings. It stays attached to its trigger, flips away from viewport edges, and keeps the quiet panel language of Frame Kit."
      />

      <Section title="Quick actions">
        <p className="section-intro">
          Use a small popover for a focused group of next actions—more contextual than a toolbar,
          and more discoverable than a context menu. It closes on outside interaction or{' '}
          <code>Escape</code>.
        </p>
        <div className="demo">
          <div className="popover-showcase">
            <div className="popover-showcase__sample">
              <span className="fk-tag spec-label">Bottom start / small</span>
              <Popover
                trigger={<Button iconStart={<MagicWandIcon />}>Quick edit</Button>}
                open={open('actions')}
                onOpenChange={(nextOpen) => setOpen('actions', nextOpen)}
                placement="bottom-start"
                size="sm"
                panelLabel="Quick edit actions"
                autoFocus
              >
                <div className="popover-demo__heading">
                  <strong>Quick edit</strong>
                  <span>Hero image</span>
                </div>
                <div className="popover-demo__actions">
                  <Button
                    variant="ghost"
                    size="sm"
                    fullWidth
                    iconStart={<CropIcon />}
                    onClick={() => selectAction('Crop selection')}
                  >
                    Crop selection
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    fullWidth
                    iconStart={<CopyIcon />}
                    onClick={() => selectAction('Copied style')}
                  >
                    Copy style
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    fullWidth
                    iconStart={<ResetIcon />}
                    onClick={() => selectAction('Reset appearance')}
                  >
                    Reset appearance
                  </Button>
                </div>
              </Popover>
            </div>
          </div>
          <p className="popover-demo__status" role="status" aria-live="polite">
            {lastAction}
          </p>
        </div>
      </Section>

      <Section title="Composed settings">
        <p className="section-intro">
          The panel accepts regular Frame Kit controls, so an occasional setting can stay near its
          trigger without forcing a persistent inspector. Prefer an inline disclosure for settings
          users need to scan or compare continuously.
        </p>
        <div className="demo">
          <div className="popover-showcase">
            <div className="popover-showcase__sample">
              <span className="fk-tag spec-label">Bottom end / medium</span>
              <Popover
                trigger={<Button iconStart={<GearIcon />}>Layer effects</Button>}
                open={open('effects')}
                onOpenChange={(nextOpen) => setOpen('effects', nextOpen)}
                placement="bottom-end"
                panelLabel="Layer effects"
              >
                <div className="popover-demo__heading">
                  <strong>Layer effects</strong>
                  <span>Live</span>
                </div>
                <p className="popover-demo__detail">
                  Adjust the selected layer without leaving canvas.
                </p>
                <div className="popover-demo__settings">
                  <Slider
                    label="Opacity"
                    value={opacity}
                    onValueChange={setOpacity}
                    size="sm"
                    formatValue={(value) => `${value}%`}
                  />
                  <ToggleRow
                    variant="compact"
                    label="Drop shadow"
                    checked={showShadow}
                    onChange={(event) => setShowShadow(event.target.checked)}
                  />
                </div>
              </Popover>
            </div>
            <div className="popover-showcase__sample">
              <span className="fk-tag spec-label">Top start / small</span>
              <Popover
                trigger={
                  <Button variant="secondary" iconStart={<ResetIcon />}>
                    Canvas view
                  </Button>
                }
                open={open('canvas')}
                onOpenChange={(nextOpen) => setOpen('canvas', nextOpen)}
                placement="top-start"
                size="sm"
                panelLabel="Canvas view"
              >
                <div className="popover-demo__heading">
                  <strong>Canvas view</strong>
                  <span>100%</span>
                </div>
                <p className="popover-demo__detail">
                  Fit the active frame or restore the last view.
                </p>
                <Button size="sm" fullWidth onClick={() => selectAction('Fit canvas to selection')}>
                  Fit selection
                </Button>
              </Popover>
            </div>
          </div>
        </div>
        <p className="section-note">
          Set <code>placement</code> to any side and alignment. The surface first flips to the
          opposite side, then clamps inside the viewport when space is limited.
        </p>
      </Section>

      <Section title="Menus inside a popover">
        <p className="section-intro">
          A Dropdown, NestedDropdown, Combobox, TreeSelect, ColorField or ContextMenu opened from
          inside the panel counts as inside it. Picking from its menu keeps the popover open, the
          menu draws above the panel, and <code>Escape</code> closes the innermost surface first.
          The scale switch shows <em>Mixed</em> (no selection) while the selected artboards
          disagree.
        </p>
        <div className="demo">
          <div className="popover-showcase">
            <div className="popover-showcase__sample">
              <span className="fk-tag spec-label">Export / three artboards</span>
              <Popover
                trigger={<Button iconStart={<GearIcon />}>Export</Button>}
                open={open('export')}
                onOpenChange={(nextOpen) => setOpen('export', nextOpen)}
                placement="bottom-start"
                panelLabel="Export"
              >
                <div className="popover-demo__heading">
                  <strong>Export</strong>
                  <span>3 artboards</span>
                </div>
                <div className="popover-demo__settings">
                  <Dropdown
                    label="Format"
                    fullWidth
                    size="sm"
                    options={FORMAT_OPTIONS}
                    value={format}
                    onValueChange={(next) => {
                      setFormat(next);
                      setExportLog(`Format: ${next}`);
                    }}
                  />
                  <SegmentedSwitch
                    aria-label="Scale"
                    size="sm"
                    fullWidth
                    options={SCALE_OPTIONS}
                    value={sharedScale}
                    onValueChange={(next) => {
                      setBoardScales((scales) => scales.map(() => next));
                      setExportLog(`Scale: ${next} for all`);
                    }}
                  />
                  <NestedDropdown label="Frame rate" summary={`${fps} fps`} fullWidth>
                    <SegmentedSwitch
                      aria-label="Frame rate"
                      size="sm"
                      fullWidth
                      options={FPS_OPTIONS}
                      value={fps}
                      onValueChange={(next) => {
                        setFps(next);
                        setExportLog(`Frame rate: ${next}`);
                      }}
                    />
                  </NestedDropdown>
                  <ColorField
                    value={background}
                    onChange={(hex) => {
                      setBackground(hex);
                      setExportLog(`Background: ${hex}`);
                    }}
                    pickerLabel="Background"
                    fullWidth
                  />
                  <ContextMenu
                    label="Export presets"
                    items={[
                      {
                        id: 'social',
                        label: 'Social preset',
                        onSelect: () => setExportLog('Preset: Social'),
                      },
                      {
                        id: 'web',
                        label: 'Web preset',
                        onSelect: () => setExportLog('Preset: Web'),
                      },
                    ]}
                  >
                    <p className="popover-demo__detail">Right-click here for presets.</p>
                  </ContextMenu>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setBoardScales(['2x', '2x', '4x'])}
                  >
                    Make scales mixed again
                  </Button>
                </div>
              </Popover>
            </div>
          </div>
          <p className="popover-demo__status" role="status" aria-live="polite">
            {exportLog} · scales {boardScales.join(' / ')}
          </p>
        </div>
      </Section>

      <Section title="Usage">
        <pre className="code-block">
          <code>{`import { Button, Popover, Slider } from '@presentstandards/framekit-ui';

<Popover
  trigger={<Button>Layer effects</Button>}
  placement="bottom-end"
  panelLabel="Layer effects"
>
  <Slider
    label="Opacity"
    value={opacity}
    onValueChange={setOpacity}
    formatValue={(value) => \`${'${value}'}%\`}
  />
</Popover>

// Controlled when the surrounding UI needs to coordinate open surfaces.
<Popover
  trigger={<Button>Quick edit</Button>}
  open={isOpen}
  onOpenChange={setIsOpen}
>
  <QuickEditActions />
</Popover>`}</code>
        </pre>
      </Section>
    </>
  );
}
