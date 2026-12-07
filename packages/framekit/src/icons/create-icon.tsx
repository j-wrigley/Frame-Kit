import { forwardRef, type ReactNode, type SVGAttributes } from 'react';

export interface IconProps extends SVGAttributes<SVGSVGElement> {
  /** Square size in px. Icons are drawn on a 15×15 grid. @default 15 */
  size?: number | string;
}

/** How a design's own drawing of an icon is painted. */
export type IconDrawing = 'stroke' | 'fill';

/** Wraps raw icon markup in a consistent, accessible SVG shell.
 *  Icons are decorative (aria-hidden) unless labelled via aria-label or
 *  aria-labelledby — a labelled icon renders role="img" so assistive
 *  technology reliably announces it.
 *
 *  An icon can carry the Studio design's drawing as well (24×24 line art,
 *  shown cropped to its 20×20 working area). Both are in the markup; CSS
 *  shows the one that matches data-design, so switching design swaps every
 *  icon at once with no re-render. Frame's drawing stays the default. */
export function createIcon(
  displayName: string,
  children: ReactNode,
  studio?: ReactNode,
  studioDrawing: IconDrawing = 'stroke'
) {
  const Component = forwardRef<SVGSVGElement, IconProps>(function IconBase(
    { size = 15, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, ...props },
    ref
  ) {
    const labelled = ariaLabel != null || ariaLabelledby != null;
    return (
      <svg
        ref={ref}
        width={size}
        height={size}
        viewBox="0 0 15 15"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role={labelled ? 'img' : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        aria-hidden={labelled ? undefined : true}
        focusable="false"
        data-fk-icon={studio ? 'studio' : undefined}
        {...props}
      >
        {studio ? (
          <>
            {children}
            <svg
              className={`fk-icon-studio fk-icon-studio--${studioDrawing}`}
              width="15"
              height="15"
              viewBox="2 2 20 20"
              display="none"
            >
              {studio}
            </svg>
          </>
        ) : (
          children
        )}
      </svg>
    );
  });
  Component.displayName = displayName;
  return Component;
}
