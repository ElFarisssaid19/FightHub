import { useId, useRef, useState } from 'react'
import { useGlassDrop } from '../../hooks/useGlassDrop'
import { cn } from '../../lib/cn'
import { GlassDrop } from '../liquid/GlassDrop'

/**
 * Tabs on a glass track; the active tab sits on the sliding white glass drop.
 * Roving focus (arrow keys, Home, End). Controlled with
 * `value` + `onChange`, or uncontrolled with `defaultValue`.
 *
 * @param {{ tabs: { id: string, label: string, content: React.ReactNode }[], value?: string, defaultValue?: string, onChange?: (id: string) => void, label: string, className?: string }} props
 */
export function Tabs({
  tabs,
  value,
  defaultValue,
  onChange,
  label,
  className,
}) {
  const baseId = useId()
  const [internal, setInternal] = useState(defaultValue ?? tabs[0]?.id)
  const active = value ?? internal
  const refs = useRef([])
  const { containerRef, style } = useGlassDrop(active)

  function select(id) {
    if (value === undefined) setInternal(id)
    onChange?.(id)
  }

  function onKeyDown(event, index) {
    let next = null
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length
    if (event.key === 'ArrowLeft')
      next = (index - 1 + tabs.length) % tabs.length
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = tabs.length - 1
    if (next === null) return

    event.preventDefault()
    select(tabs[next].id)
    refs.current[next]?.focus()
  }

  return (
    <div className={className}>
      <div
        ref={containerRef}
        role="tablist"
        aria-label={label}
        className="glass-chip relative inline-flex max-w-full gap-0.5 overflow-x-auto p-1"
      >
        <GlassDrop style={style} />
        {tabs.map((tab, index) => {
          const selected = tab.id === active
          return (
            <button
              key={tab.id}
              ref={(element) => {
                refs.current[index] = element
              }}
              type="button"
              role="tab"
              data-drop-key={tab.id}
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(tab.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={cn(
                'relative h-9 shrink-0 cursor-pointer rounded-full px-4 text-sm font-medium whitespace-nowrap',
                'transition-colors duration-(--duration-fast) ease-glass',
                selected ? 'text-ink' : 'text-chalk-soft hover:text-chalk',
              )}
            >
              <span className="relative">{tab.label}</span>
            </button>
          )
        })}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${baseId}-panel-${tab.id}`}
          aria-labelledby={`${baseId}-tab-${tab.id}`}
          hidden={tab.id !== active}
          tabIndex={0}
          className="pt-5 focus-visible:rounded-sm"
        >
          {tab.id === active && tab.content}
        </div>
      ))}
    </div>
  )
}
