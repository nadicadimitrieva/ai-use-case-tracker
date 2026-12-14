import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const OPTION_HEIGHT = 38
const MAX_MENU_HEIGHT = 300

// Apple-style popup button with a frosted glass menu.
// The menu is rendered in a portal so it is never hidden behind other glass cards.
// options: [{ value, label }]
export default function Select({ value, onChange, options, placeholder = 'Choose…', ariaLabel, className = '', pill = false }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [pos, setPos] = useState(null)
  const buttonRef = useRef(null)
  const listRef = useRef(null)
  const id = useId()

  const selected = options.find((o) => o.value === value)

  const place = useCallback(() => {
    const r = buttonRef.current.getBoundingClientRect()
    const height = Math.min(options.length * OPTION_HEIGHT + 12, MAX_MENU_HEIGHT)
    const spaceBelow = window.innerHeight - r.bottom
    const up = spaceBelow < height + 12 && r.top > spaceBelow
    setPos({ left: r.left, width: Math.max(r.width, 180), top: up ? r.top - height - 6 : r.bottom + 6, up })
  }, [options.length])

  function openMenu() {
    place()
    setActive(Math.max(0, options.findIndex((o) => o.value === value)))
    setOpen(true)
  }

  function choose(option) {
    onChange(option.value)
    setOpen(false)
    buttonRef.current?.focus()
  }

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e) => {
      if (!buttonRef.current?.contains(e.target) && !listRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, place])

  useEffect(() => {
    if (open && active >= 0) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  function handleKeyDown(e) {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault()
        openMenu()
      }
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(options.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (options[active]) choose(options[active])
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      setOpen(false)
    }
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
        className={`flex w-full items-center justify-between gap-2 border border-white/80 bg-white/70 text-left text-[15px] shadow-[inset_0_1px_2px_rgb(0_0_0/0.04)] transition hover:bg-white focus:border-accent/60 focus:bg-white focus:outline-none focus:ring-4 focus:ring-accent/15 ${
          pill ? 'rounded-full px-4 py-2' : 'rounded-xl px-3.5 py-2.5'
        } ${open ? 'border-accent/60 bg-white ring-4 ring-accent/15' : ''} ${className}`}
      >
        <span className={`truncate ${selected ? 'text-ink' : 'text-ink-3'}`}>{selected?.label ?? placeholder}</span>
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-accent text-white shadow-sm">
          <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M3.5 4.75 6 2.25l2.5 2.5M3.5 7.25 6 9.75l2.5-2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>

      {open &&
        pos &&
        createPortal(
          <ul
            ref={listRef}
            id={id}
            role="listbox"
            aria-label={ariaLabel}
            style={{ left: pos.left, top: pos.top, width: pos.width, maxHeight: MAX_MENU_HEIGHT }}
            className={`glass-strong fixed z-50 overflow-y-auto rounded-2xl p-1.5 ${pos.up ? 'animate-pop-up' : 'animate-pop'}`}
          >
            {options.map((option, i) => {
              const isSelected = option.value === value
              const isActive = i === active
              return (
                <li
                  key={option.value}
                  id={`${id}-${i}`}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(option)}
                  className={`flex cursor-default select-none items-center gap-2 rounded-lg px-2.5 text-[15px] ${
                    isActive ? 'bg-accent text-white' : 'text-ink'
                  }`}
                  style={{ height: OPTION_HEIGHT - 4, marginBottom: 4 }}
                >
                  <span className="w-4 shrink-0">
                    {isSelected && (
                      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                        <path d="M3.5 8.5 6.5 11.5 12.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </span>
                  <span className="truncate">{option.label}</span>
                </li>
              )
            })}
          </ul>,
          document.body,
        )}
    </>
  )
}
