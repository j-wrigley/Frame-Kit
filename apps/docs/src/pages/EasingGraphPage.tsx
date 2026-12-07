import { useState } from 'react';
import {
  Button,
  Dropdown,
  EasingGraph,
  type EasingCurve,
  NumberInput,
  SegmentedSwitch,
} from '@presentstandards/framekit-ui';
import { PageHeader, Section } from '../components/Page';

type PresetValue = 'ease' | 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'custom';
type CurveKey = keyof EasingCurve;

const PRESET_OPTIONS = [
  { value: 'ease', label: 'Ease', description: 'Balanced default' },
  { value: 'linear', label: 'Linear', description: 'Constant velocity' },
  { value: 'ease-in', label: 'Ease in', description: 'Slow start' },
  { value: 'ease-out', label: 'Ease out', description: 'Gentle landing' },
  { value: 'ease-in-out', label: 'Ease in out', description: 'Soft both ends' },
];

const PRESET_CURVES: Record<Exclude<PresetValue, 'custom'>, EasingCurve> = {
  ease: { x1: 0.25, y1: 0.1, x2: 0.25, y2: 1 },
  linear: { x1: 0, y1: 0, x2: 1, y2: 1 },
  'ease-in': { x1: 0.42, y1: 0, x2: 1, y2: 1 },
  'ease-out': { x1: 0, y1: 0, x2: 0.58, y2: 1 },
  'ease-in-out': { x1: 0.42, y1: 0, x2: 0.58, y2: 1 },
};

function clamp(value: number) {
  return Math.min(1, Math.max(0, value));
}

/** A spring from rest to 1: underdamped, so it overshoots and settles. The
 *  time axis is stretched so the curve has settled by the right edge. */
function spring(bounce: number) {
  const damping = 1 - bounce;
  const frequency = 2 * Math.PI * 2.2;
  const decay = 4.5 * damping + 1.2;
  return (t: number) =>
    t >= 1 ? 1 : 1 - Math.exp(-decay * t * 2.2) * Math.cos(frequency * t * (1 + bounce));
}

/** A cubic bézier as a function of progress, without clamping (overshoot). */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (a: number, b: number, t: number) =>
    3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
  return (x: number) => {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (at(x1, x2, mid) < x) lo = mid;
      else hi = mid;
    }
    return at(y1, y2, (lo + hi) / 2);
  };
}

const FUNCTION_EXAMPLES = {
  gentle: { label: 'Gentle spring', fn: spring(0.35) },
  bouncy: { label: 'Bouncy spring', fn: spring(0.6) },
  overshoot: { label: 'Overshoot', fn: bezier(0.34, 1.56, 0.64, 1) },
  steps: { label: 'Steps', fn: (t: number) => (t >= 1 ? 1 : Math.floor(t * 5) / 5) },
} as const;
type FunctionExample = keyof typeof FUNCTION_EXAMPLES;

function formatCurve(curve: EasingCurve) {
  return `cubic-bezier(${curve.x1.toFixed(2)}, ${curve.y1.toFixed(2)}, ${curve.x2.toFixed(2)}, ${curve.y2.toFixed(2)})`;
}

export function EasingGraphPage() {
  const [preset, setPreset] = useState<PresetValue>('ease');
  const [customCurve, setCustomCurve] = useState<EasingCurve>(PRESET_CURVES.ease);
  const [example, setExample] = useState<FunctionExample>('bouncy');
  const isCustom = preset === 'custom';
  const curve = isCustom ? customCurve : PRESET_CURVES[preset];

  const startCustom = () => {
    if (!isCustom) setCustomCurve(curve);
    setPreset('custom');
  };

  const updateCustomValue = (key: CurveKey, value: number) => {
    setCustomCurve((current) => ({ ...current, [key]: clamp(value) }));
  };

  const renderNumberInput = (label: string, key: CurveKey) => (
    <NumberInput
      key={key}
      size="sm"
      label={label}
      font="mono"
      value={curve[key].toFixed(2)}
      disabled={!isCustom}
      decrementLabel={`Decrease ${label}`}
      incrementLabel={`Increase ${label}`}
      onChange={(event) => {
        const next = Number.parseFloat(event.target.value);
        if (Number.isFinite(next)) updateCustomValue(key, next);
      }}
      onDecrement={() => updateCustomValue(key, curve[key] - 0.01)}
      onIncrement={() => updateCustomValue(key, curve[key] + 0.01)}
    />
  );

  return (
    <>
      <PageHeader
        eyebrow="Creative"
        title="Easing graph"
        lede="A compact cubic-bezier editor for motion inspectors. Start from a familiar preset, then expose direct handles and exact values only when a transition needs fine tuning."
      />

      <Section title="Animation easing inspector">
        <p className="section-intro">
          A complete, production-scale panel for a single animation setting. The preset, visual
          curve, readout, and control points stay together so the result is easy to understand and
          adjust.
        </p>
        <div className="demo">
          <div className="easing-inspector" aria-label="Animation easing inspector">
            <div className="easing-inspector__heading">
              <div>
                <span className="fk-tag">Animation</span>
                <strong>Easing</strong>
              </div>
              <span className="easing-inspector__state">{isCustom ? 'Custom' : 'Preset'}</span>
            </div>

            <div className="easing-inspector__controls">
              <Dropdown
                label="Easing preset"
                options={PRESET_OPTIONS}
                value={isCustom ? undefined : preset}
                placeholder={isCustom ? 'Custom curve' : 'Select curve'}
                onValueChange={(nextPreset) => setPreset(nextPreset as PresetValue)}
                fullWidth
              />
              <Button
                variant={isCustom ? 'primary' : 'secondary'}
                size="md"
                aria-pressed={isCustom}
                onClick={startCustom}
              >
                Custom
              </Button>
            </div>

            <EasingGraph
              value={curve}
              onValueChange={setCustomCurve}
              editable={isCustom}
              label="Animation easing curve"
            />

            <div className="easing-inspector__readout">
              <span className="fk-tag">Cubic bezier</span>
              <output>{formatCurve(curve)}</output>
            </div>

            <div className="easing-inspector__fine-tuning">
              <div className="easing-inspector__fine-tuning-heading">
                <span className="fk-tag">Control points</span>
                <span>{isCustom ? 'Fine tuning enabled' : 'Choose Custom to edit'}</span>
              </div>
              <div className="easing-inspector__point-grid">
                {renderNumberInput('P1 X', 'x1')}
                {renderNumberInput('P1 Y', 'y1')}
                {renderNumberInput('P2 X', 'x2')}
                {renderNumberInput('P2 Y', 'y2')}
              </div>
            </div>
          </div>
        </div>
        <p className="section-note">
          Custom mode reveals two handles. Drag them or use arrow keys while a handle is focused;
          hold <code>Shift</code> for larger keyboard increments.
        </p>
      </Section>

      <Section title="Springs and overshoot">
        <p className="section-intro">
          A bézier cannot draw a spring. Pass <code>curveFunction</code> to draw any easing from
          progress to value: the graph turns read-only and grows to show the overshoot, with faint
          rules marking where 0 and 1 sit.
        </p>
        <div className="demo">
          <div className="easing-inspector" aria-label="Function easing example">
            <SegmentedSwitch
              size="sm"
              fullWidth
              aria-label="Easing"
              options={(Object.keys(FUNCTION_EXAMPLES) as FunctionExample[]).map((value) => ({
                value,
                label: FUNCTION_EXAMPLES[value].label,
              }))}
              value={example}
              onValueChange={(value) => setExample(value as FunctionExample)}
            />
            <EasingGraph
              curveFunction={FUNCTION_EXAMPLES[example].fn}
              label={`${FUNCTION_EXAMPLES[example].label} easing curve`}
            />
          </div>
        </div>
      </Section>

      <Section title="Keep motion decisions clear">
        <div className="easing-guidance">
          <div>
            <span className="fk-tag spec-label">Presets</span>
            <strong>Start from a known feel</strong>
            <p>Use named curves for routine motion so timing stays recognizable across the tool.</p>
          </div>
          <div>
            <span className="fk-tag spec-label">Custom</span>
            <strong>Edit one clear curve</strong>
            <p>
              Keep one graph visible and show handles only while direct manipulation is enabled.
            </p>
          </div>
          <div>
            <span className="fk-tag spec-label">Values</span>
            <strong>Keep precision nearby</strong>
            <p>
              Pair the visual curve with compact numeric inputs when a handoff needs exact values.
            </p>
          </div>
        </div>
      </Section>

      <Section title="Usage">
        <pre className="code-block">
          <code>{`import { EasingGraph, type EasingCurve } from '@presentstandards/framekit-ui';

const [curve, setCurve] = useState<EasingCurve>({
  x1: 0.25,
  y1: 0.1,
  x2: 0.25,
  y2: 1,
});

<EasingGraph
  value={curve}
  onValueChange={setCurve}
  editable
  label="Animation easing curve"
/>;

// Compose with Dropdown and NumberInput for presets and exact values.

// Any easing as a function (springs, overshoot, steps): read-only.
<EasingGraph curveFunction={(t) => springEase(t)} label="Bouncy spring" />;`}</code>
        </pre>
      </Section>
    </>
  );
}
