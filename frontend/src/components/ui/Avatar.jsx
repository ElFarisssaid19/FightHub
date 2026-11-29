import { useState } from 'react'
import { cn } from '../../lib/cn'
import { initials } from '../../lib/format'

const SIZES = {
  sm: 'size-8 text-xs',
  md: 'size-10 text-sm',
  lg: 'size-14 text-lg',
  xl: 'size-20 text-2xl',
}

const RINGS = {
  red: 'ring-2 ring-corner-red ring-offset-2 ring-offset-night',
  blue: 'ring-2 ring-corner-blue ring-offset-2 ring-offset-night',
  gold: 'ring-2 ring-gold ring-offset-2 ring-offset-night',
}

/**
 * Photo, or initials when there is no photo (or it fails to load).
 *
 * @param {{ name: string, src?: string, size?: keyof typeof SIZES, ring?: keyof typeof RINGS, className?: string }} props
 */
export function Avatar({ name, src, size = 'md', ring, className }) {
  const [failedSrc, setFailedSrc] = useState(null)
  const showImage = src && failedSrc !== src

  return (
    <span
      className={cn(
        'glass-chip inline-flex shrink-0 items-center justify-center overflow-hidden font-display font-bold tracking-wide text-chalk',
        SIZES[size],
        ring && RINGS[ring],
        className,
      )}
    >
      {showImage ? (
        <img
          src={src}
          alt={name}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(src)}
          className="size-full object-cover"
        />
      ) : (
        <>
          <span aria-hidden="true">{initials(name)}</span>
          <span className="sr-only">{name}</span>
        </>
      )}
    </span>
  )
}
