import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import './BottomSheet.css'

interface BottomSheetProps {
  onClose: () => void
  children: ReactNode
  label?: string
}

export function useIsMobile(): boolean {
  const query = '(max-width: 800px)'
  const [mobile, setMobile] = useState(() =>
    window.matchMedia(query).matches,
  )
  useEffect(() => {
    const mql = window.matchMedia(query)
    const handle = (event: MediaQueryListEvent) =>
      setMobile(event.matches)
    mql.addEventListener('change', handle)
    return () => mql.removeEventListener('change', handle)
  }, [])
  return mobile
}

export default function BottomSheet({
  onClose,
  children,
  label,
}: BottomSheetProps) {
  const [dragY, setDragY] = useState(0)
  const [dragging, setDragging] = useState(false)
  const startY = useRef(0)

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handle = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handle)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener('keydown', handle)
    }
  }, [onClose])

  const beginDrag = (clientY: number) => {
    startY.current = clientY
    setDragging(true)
  }

  const updateDrag = (clientY: number) => {
    if (!dragging) return
    const delta = clientY - startY.current
    if (delta > 0) setDragY(delta)
  }

  const finishDrag = () => {
    if (!dragging) return
    if (dragY > 96) {
      onClose()
      return
    }
    setDragging(false)
    setDragY(0)
  }

  return createPortal(
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(event) => event.stopPropagation()}
        style={{
          transform: dragY > 0 ? `translateY(${dragY}px)` : undefined,
          transition: dragging ? 'none' : undefined,
        }}
      >
        <div
          className="sheet-handle-zone"
          onTouchStart={(event) =>
            beginDrag(event.touches[0].clientY)
          }
          onTouchMove={(event) =>
            updateDrag(event.touches[0].clientY)
          }
          onTouchEnd={finishDrag}
          onMouseDown={(event) => beginDrag(event.clientY)}
          onMouseMove={(event) => {
            if (event.buttons > 0) updateDrag(event.clientY)
          }}
          onMouseUp={finishDrag}
          onMouseLeave={finishDrag}
        >
          <div className="sheet-handle" />
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
