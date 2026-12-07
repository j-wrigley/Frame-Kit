import { useState } from 'react';
import {
  ComponentInstanceIcon,
  FileIcon,
  FolderIcon,
  FrameIcon,
  GroupIcon,
  ImageIcon,
  TextIcon,
  TreeSelect,
  VideoIcon,
  type TreeSelectItem,
} from '@presentstandards/framekit-ui';
import { PageHeader, Section } from '../components/Page';
import { useControlSizes } from '../lib/use-tokens';

const LAYERS: TreeSelectItem[] = [
  {
    value: 'cover',
    label: 'Cover',
    icon: <FrameIcon />,
    description: '1920 × 1080',
    children: [
      {
        value: 'brand',
        label: 'Brand',
        icon: <GroupIcon />,
        children: [
          { value: 'mark', label: 'Mark', icon: <ComponentInstanceIcon /> },
          { value: 'wordmark', label: 'Wordmark', icon: <TextIcon /> },
        ],
      },
      { value: 'headline', label: 'Headline', icon: <TextIcon /> },
      { value: 'hero', label: 'Hero image', icon: <ImageIcon /> },
    ],
  },
  {
    value: 'story',
    label: 'Story',
    icon: <FrameIcon />,
    description: '1080 × 1920',
    children: [
      { value: 'clip', label: 'Opening clip', icon: <VideoIcon />, description: '00:06' },
      { value: 'caption', label: 'Caption', icon: <TextIcon /> },
    ],
  },
];

const FILES: TreeSelectItem[] = [
  {
    value: 'brand-folder',
    label: 'Brand',
    icon: <FolderIcon />,
    disabled: true,
    children: [
      { value: 'logo.svg', label: 'logo.svg', icon: <FileIcon />, description: '4 KB' },
      { value: 'palette.ase', label: 'palette.ase', icon: <FileIcon />, description: '2 KB' },
    ],
  },
  {
    value: 'footage-folder',
    label: 'Footage',
    icon: <FolderIcon />,
    disabled: true,
    children: [
      {
        value: 'day-1',
        label: 'Day 1',
        icon: <FolderIcon />,
        disabled: true,
        children: [
          { value: 'a001.mov', label: 'A001.mov', icon: <VideoIcon />, description: '1.2 GB' },
          { value: 'a002.mov', label: 'A002.mov', icon: <VideoIcon />, description: '860 MB' },
        ],
      },
      { value: 'b-roll.mp4', label: 'B-roll.mp4', icon: <VideoIcon />, description: '310 MB' },
    ],
  },
  { value: 'stills-folder', label: 'Stills', icon: <FolderIcon />, disabled: true, children: [
    { value: 'still-01.jpg', label: 'still-01.jpg', icon: <ImageIcon />, description: '3 MB' },
    { value: 'still-02.jpg', label: 'still-02.jpg', icon: <ImageIcon />, description: '3 MB' },
  ] },
];

export function TreeSelectPage() {
  const controlSizes = useControlSizes(2);
  const [layer, setLayer] = useState('headline');
  const [file, setFile] = useState<string | undefined>(undefined);

  return (
    <>
      <PageHeader
        eyebrow="Components"
        title="Tree select"
        lede="One choice from a tree — layers in frames and groups, files in folders — in the Dropdown's trigger and an anchored panel with search, disclosure arrows and depth."
      />

      <Section title="Layer picker">
        <p className="section-intro">
          Each row carries its type icon, indented by depth like a layers panel. The panel opens
          with the branches holding the current choice open and scrolls it into view. Type to
          search: matches show with the branches leading to them.
        </p>
        <div className="demo">
          <div className="docs-combobox-demo">
            <div className="docs-combobox-row">
              <span className="fk-tag spec-label">Target</span>
              <TreeSelect
                label="Target layer"
                size="sm"
                fullWidth
                searchable
                items={LAYERS}
                value={layer}
                onValueChange={setLayer}
              />
            </div>
          </div>
        </div>
        <p className="section-note">
          <kbd>↑</kbd> <kbd>↓</kbd> move, <kbd>→</kbd> opens a branch then steps in,{' '}
          <kbd>←</kbd> closes it then steps out, <kbd>Enter</kbd> chooses, <kbd>Escape</kbd> clears
          the search, then closes.
        </p>
      </Section>

      <Section title="Structure-only rows">
        <p className="section-intro">
          Containers that can't be chosen stay in the tree as <code>disabled</code> rows, so it
          keeps its shape; clicking one opens or closes it. Here only files can be chosen.
        </p>
        <div className="demo">
          <div className="docs-combobox-demo">
            <div className="docs-combobox-row">
              <span className="fk-tag spec-label">Source</span>
              <TreeSelect
                label="Source file"
                size="sm"
                fullWidth
                placeholder="Choose file"
                defaultExpanded="all"
                items={FILES}
                value={file}
                onValueChange={setFile}
              />
            </div>
          </div>
        </div>
        <p className="section-note">
          <code>sm</code> / <code>md</code> are {controlSizes}, matching Dropdown and Input. Values
          must be unique across every level. Use Dropdown for a short flat list, Combobox when a
          typed value is valid too.
        </p>
      </Section>
    </>
  );
}
