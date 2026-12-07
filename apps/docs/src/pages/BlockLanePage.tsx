import { useRef, useState } from 'react';
import {
  BlockLane,
  EyeOpenIcon,
  MixIcon,
  MoveIcon,
  type BlockLaneBlock,
  type BlockLaneChange,
} from '@presentstandards/framekit-ui';
import { PageHeader, Section } from '../components/Page';

const DURATION = 6;
const FPS = 30;
const snapToFrame = (time: number) => Math.round(time * FPS) / FPS;

const INITIAL: BlockLaneBlock[] = [
  { id: 'slide', start: 0, duration: 0.8, label: 'Slide up', meta: 'In', icon: <MoveIcon />, ramps: { in: 0.8 } },
  { id: 'shine', start: 1, duration: 1.6, label: 'Shine', icon: <EyeOpenIcon /> },
  { id: 'fade', start: 2.2, duration: 3, label: 'Fade', meta: 'In + Out', icon: <MixIcon />, ramps: { in: 0.6, out: 0.8 } },
  { id: 'driven', start: 4.4, duration: 1.2, label: 'Counter', meta: 'Progress', locked: true },
];

export function BlockLanePage() {
  const [blocks, setBlocks] = useState(INITIAL);
  const [active, setActive] = useState<string | null>('fade');
  const [selected, setSelected] = useState<string[]>(['fade']);
  const [log, setLog] = useState('Drag a block, its edges, or a ramp’s inner edge.');
  const ticks = Array.from({ length: DURATION + 1 }, (_, index) => index);
  const editing = useRef(false);

  const change = (id: string, next: BlockLaneChange) =>
    setBlocks((current) => current.map((block) => (block.id === id ? { ...block, ...next } : block)));

  return (
    <div className="page">
      <PageHeader
        eyebrow="Temporal"
        title="Block lane"
        lede="A row-scale lane of blocks for multi-track timelines: animations and effects that run for a while, with entrance and exit ramps, on the host's own ruler."
      />
      <Section title="Lane">
        <div className="block-lane-demo">
          <div className="block-lane-demo__ruler">
            {ticks.map((tick) => (
              <span key={tick} style={{ left: `${(tick / DURATION) * 100}%` }}>{tick}s</span>
            ))}
          </div>
          <BlockLane
            blocks={blocks}
            duration={DURATION}
            activeId={active}
            onActiveIdChange={setActive}
            selectedIds={selected}
            onSelectedIdsChange={setSelected}
            snap={snapToFrame}
            minDuration={1 / FPS}
            step={1 / FPS}
            label="Headline animations"
            onEditStart={(id, part) => {
              editing.current = true;
              setLog(`${part} ${id}…`);
            }}
            onBlockChange={(id, next) => change(id, next)}
            onEditEnd={(id, part) => {
              editing.current = false;
              const block = blocks.find((candidate) => candidate.id === id);
              setLog(`${part} ${id} — one undo step`);
              void block;
            }}
            onBlockOpen={(id) => setLog(`Open ${id}’s settings`)}
          />
        </div>
        <p style={{ color: "var(--fk-text-tertiary)", fontSize: "var(--fk-fs-1)", marginTop: 8 }}>{log}</p>
      </Section>
    </div>
  );
}
