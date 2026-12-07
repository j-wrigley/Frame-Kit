import { useState } from 'react';
import { EasingPicker, type EasingPickerValue } from '@presentstandards/framekit-ui';
import { PageHeader, Section } from '../components/Page';

const KEYS = [0.4, 1.6, 3.2, 5];

export function EasingPickerPage() {
  const [easings, setEasings] = useState<EasingPickerValue[]>(['ease-out', 'hold', { x1: 0.7, y1: 0, x2: 0.2, y2: 1.0 }]);
  return (
    <div className="page">
      <PageHeader
        eyebrow="Temporal"
        title="Easing picker"
        lede="A small button drawn as an easing's own curve, on the line between two keyframes, opening the presets and an editable curve."
      />
      <Section title="Between keyframes">
        <div className="easing-picker-demo">
          <div className="easing-picker-demo__lane">
            {KEYS.slice(0, -1).map((from, index) => {
              const to = KEYS[index + 1]!;
              return (
                <span
                  key={from}
                  className="easing-picker-demo__segment"
                  style={{ left: `${(from / 6) * 100}%`, width: `${((to - from) / 6) * 100}%` }}
                >
                  <EasingPicker
                    value={easings[index]!}
                    onValueChange={(next) => setEasings((current) => current.map((value, i) => (i === index ? next : value)))}
                    detail={`${from.toFixed(2)} s → ${to.toFixed(2)} s`}
                    label="Opacity easing"
                  />
                </span>
              );
            })}
            {KEYS.map((time) => (
              <span key={time} className="easing-picker-demo__key" style={{ left: `${(time / 6) * 100}%` }} />
            ))}
          </div>
        </div>
      </Section>
    </div>
  );
}
