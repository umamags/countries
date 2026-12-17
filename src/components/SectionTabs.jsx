import { useEffect, useRef, useState } from 'react'
import '../styles/SectionTabs.css'

// Sticky row of "bookmark" tabs. Each tab scrolls the page to a section; the tab
// for the section under the reader is highlighted as they scroll.
// Tabs are only shown for sections that actually rendered content, so an empty
// section never produces a tab that leads nowhere.
export default function SectionTabs({ sections, rootRef }) {
  const [present, setPresent] = useState([])
  const [activeId, setActiveId] = useState(null)
  const barRef = useRef(null)

  // Find which sections have content. Sections load asynchronously (e.g. states),
  // so watch the page for changes rather than checking once.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const update = () => {
      const next = sections
        .filter((s) => {
          const el = document.getElementById(s.id)
          return el && el.childElementCount > 0
        })
        .map((s) => s.id)
      setPresent((prev) => (prev.join() === next.join() ? prev : next))
    }
    update()
    const observer = new MutationObserver(update)
    observer.observe(root, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [rootRef, sections])

  // Highlight the last present section whose top has reached the bottom of the tab bar.
  useEffect(() => {
    if (present.length === 0) return
    let frame = 0
    const spy = () => {
      const barBottom = barRef.current ? barRef.current.getBoundingClientRect().bottom : 0
      const offset = barBottom + 16
      let current = present[0]
      for (const id of present) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= offset) current = id
      }
      setActiveId(current)
    }
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(spy)
    }
    spy()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [present])

  if (present.length === 0) return null

  const jumpTo = (id) => {
    const el = document.getElementById(id)
    if (!el) return
    setActiveId(id)
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <nav className="section-tabs" aria-label="Jump to section" ref={barRef}>
      <div className="section-tabs-list">
        {sections
          .filter((s) => present.includes(s.id))
          .map((s) => {
            const isActive = activeId === s.id
            return (
              <button
                key={s.id}
                type="button"
                className={`section-tab${isActive ? ' is-active' : ''}`}
                aria-current={isActive ? 'true' : undefined}
                onClick={() => jumpTo(s.id)}
              >
                {s.label}
              </button>
            )
          })}
      </div>
    </nav>
  )
}
