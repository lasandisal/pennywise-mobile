import logoLarge from '../../assets/pennywise-logo-1264.jpg'
import logoSmall from '../../assets/pennywise-logo-800.jpg'

interface LogoBannerProps {
  /**
   * The artwork is square, so height is supplied by the caller and the image is
   * COVERED into it. Anything else would either distort the piggy or, at full width,
   * make the banner taller than a phone screen.
   */
  className?: string
  /** Set on the image that is most likely to be the LCP element. */
  priority?: boolean
}

/**
 * The Pennywise mark: a piggy bank keeping a coin, pressed into a scrapbook page.
 *
 * Used as the header of the side menu on desktop and as a shorter strip on phones.
 *
 * object-position is nudged up from centre because the piggy and its coin sit slightly
 * above the middle, and exact centring clips them.
 */
export function LogoBanner({ className = '', priority = false }: LogoBannerProps) {
  return (
    <header
      className={`relative w-full overflow-hidden border-b-2 border-dashed border-ink/25 ${className}`}
    >
      <picture>
        <source media="(max-width: 640px)" srcSet={logoSmall} />
        <img
          src={logoLarge}
          alt="Pennywise — a piggy bank with a coin above it, pressed into a scrapbook page"
          // Intrinsic size is declared even though object-fit crops the image, so the
          // browser reserves the right box and does not jump the layout on load.
          width={1264}
          height={1264}
          className="h-full w-full object-cover object-[center_38%]"
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
        />
      </picture>

      {/* Feather the lower edge into the paper below so the seam is not a hard line. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-cream/80 to-transparent"
      />
    </header>
  )
}