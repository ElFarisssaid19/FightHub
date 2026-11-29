import { useRef } from 'react'
import { useGlassDrop } from '../../hooks/useGlassDrop'
import { cn } from '../../lib/cn'
import { GlassDrop } from '../liquid/GlassDrop'

/**
 * Capsule single choice (radiogroup), like a period switch on a chart. The
 * selection is a white glass drop that slides, stretches and settles.
 * Arrow keys move the selection; only the selected segment is in the tab order.
 *
 * @param {{ options: { value: string, label: string }[], value: string, onChange: (value: string) => void, label: string, size?: 'sm' | 'md', className?: string }} props
 */
export function SegmentedControl({
  options,
  value,
  onChange,
  label,
  size = 'md',
  className,
}) {
  const refs = useRef([])
  const { containerRef, style } = useGlassDrop(value)

  function onKeyDown(event, index) {
    const keys = {
      ArrowRight: 1,
      ArrowDown: 1,
      ArrowLeft: -1,
      ArrowUp: -1,
    }
    let next = null
    if (event.key in keys) {
      next = (index + keys[event.key] + options.length) % options.length
    } else if (event.key === 'Home') {
      next = 0
    } else if (event.key === 'End') {
      next = options.length - 1
    }
    if (next === null) return

    event.preventDefault()
    onChange(options[next].value)
    refs.current[next]?.focus()
  }

  return (
    <div
      ref={containerRef}
      role="radiogroup"
      aria-label={label}
      className={cn(
        'glass-chip relative inline-flex max-w-full gap-0.5 p-1',
        className,
      )}
    >
      <GlassDrop style={style} />
      {options.map((option, index) => {
        const selected = option.value === value

        return (
          <button
            key={option.value}
            ref={(element) => {
              refs.current[index] = element
            }}
            type="button"
            role="radio"
            data-drop-key={option.value}
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              'relative cursor-pointer rounded-full font-medium whitespace-nowrap',
              'transition-colors duration-(--duration-fast) ease-glass',
              size === 'sm' ? 'h-7 px-3 text-xs' : 'h-9 px-4 text-sm',
              selected ? 'text-ink' : 'text-chalk-soft hover:text-chalk',
            )}
          >
            <span className="relative">{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}
