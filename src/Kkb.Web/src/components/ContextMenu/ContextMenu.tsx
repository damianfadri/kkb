import { useEffect, useRef } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import BottomSheet from '@src/components/BottomSheet/BottomSheet'
import { useIsMobile } from '@src/hooks/useIsMobile'
import './ContextMenu.css'

interface ContextMenuProps {
  position: { top: number; left: number }
  align?: 'left' | 'right'
  onClose: () => void
  children: ReactNode
}

export default function ContextMenu({
  position,
  align = 'left',
  onClose,
  children,
}: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)
  const mobile = useIsMobile()

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose()
      }
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('click', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('click', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  if (mobile) {
    return (
      <BottomSheet onClose={onClose} label="Options">
        <div className="context-menu-sheet" ref={menuRef}>
          {children}
        </div>
      </BottomSheet>
    )
  }

  const style = {
    top: position.top,
    left: position.left,
    transform: align === 'right' ? 'translateX(-100%)' : undefined,
  } as CSSProperties

  return (
    <div className="context-menu" ref={menuRef} style={style}>
      {children}
    </div>
  )
}