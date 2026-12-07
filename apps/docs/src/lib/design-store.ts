import { useSyncExternalStore } from 'react';
import {
  applyFrameKitDensity,
  applyFrameKitDesign,
  getFrameKitDensity,
  getFrameKitDesign,
  type FrameKitDensity,
  type FrameKitDesign,
} from '@presentstandards/framekit-ui';

/** The docs' design and density: applied to <html>, saved per browser
 *  (fk-design / fk-density, read before first paint by index.html), and
 *  shared by every switcher on the site so they stay in step. */
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

const save = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // private browsing: the choice just won't persist
  }
};

export function setDesign(design: FrameKitDesign) {
  save('fk-design', applyFrameKitDesign(design));
  notify();
}

export function setDensity(density: FrameKitDensity) {
  save('fk-density', applyFrameKitDensity(density));
  notify();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useDesign = () => useSyncExternalStore(subscribe, () => getFrameKitDesign());
export const useDensity = () => useSyncExternalStore(subscribe, () => getFrameKitDensity());

/** A unit as the current design writes it: Frame's voice is uppercase
 *  ("PX"), Studio's lowercase ("px"). Call useDesign() in the component
 *  that renders it so a switch re-renders the text. */
export const unit = (text: string) =>
  getFrameKitDesign() === 'studio' ? text.toLowerCase() : text.toUpperCase();
