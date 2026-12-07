/**
 * Frame Kit's designs: whole looks for the same components. Frame is the
 * default and needs no attribute; any other design sets data-design on the
 * root, and its stylesheet (designs/<name>.css, part of styles.css) restyles
 * every component through tokens. Theme (data-theme) and accent
 * (data-accent / applyAccent) still apply on top of any design.
 */
export const FRAMEKIT_DESIGNS = ['frame', 'studio'] as const;

export type FrameKitDesign = (typeof FRAMEKIT_DESIGNS)[number];

/** Control density. Compact is each design's default size. */
export const FRAMEKIT_DENSITIES = ['compact', 'comfortable'] as const;

export type FrameKitDensity = (typeof FRAMEKIT_DENSITIES)[number];

const isDesign = (value: unknown): value is FrameKitDesign =>
  FRAMEKIT_DESIGNS.includes(value as FrameKitDesign);

/** Read the active design from a root element. */
export function getFrameKitDesign(root: HTMLElement = document.documentElement): FrameKitDesign {
  return isDesign(root.dataset.design) ? root.dataset.design : 'frame';
}

/**
 * Apply a design to a root element. Frame is represented by no attribute, so
 * an application that never calls this keeps today's look.
 */
export function applyFrameKitDesign(
  design: FrameKitDesign,
  root: HTMLElement = document.documentElement
): FrameKitDesign {
  if (design === 'frame' || !isDesign(design)) {
    delete root.dataset.design;
    return 'frame';
  }
  root.dataset.design = design;
  return design;
}

/** Read the active density from a root element. */
export function getFrameKitDensity(root: HTMLElement = document.documentElement): FrameKitDensity {
  return root.dataset.density === 'comfortable' ? 'comfortable' : 'compact';
}

/** Apply a density. Compact is represented by no attribute. */
export function applyFrameKitDensity(
  density: FrameKitDensity,
  root: HTMLElement = document.documentElement
): FrameKitDensity {
  if (density === 'comfortable') {
    root.dataset.density = 'comfortable';
    return density;
  }
  delete root.dataset.density;
  return 'compact';
}

/** Restore the Frame design at its default density. */
export function resetFrameKitDesign(root: HTMLElement = document.documentElement): void {
  delete root.dataset.design;
  delete root.dataset.density;
}
