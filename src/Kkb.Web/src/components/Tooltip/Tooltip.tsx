import { useEffect, useRef, useState } from 'react'
import type { MouseEvent, ReactNode, RefObject } from 'react'
import BottomSheet from '@src/components/BottomSheet/BottomSheet'
import { useIsMobile } from '@src/hooks/useIsMobile'
import './Tooltip.css'

interface UseTooltipResult {
  element: ReactNode
  showTip: (event: MouseEvent<HTMLElement>, content: ReactNode) => void
  moveTip: (event: MouseEvent<HTMLElement>) => void
  hideTip: () => void
}

export function useTooltip(screen: RefObject<HTMLElement | null>): UseTooltipResult {
  const [content, setContent] = useState<ReactNode | null>(null)
  const [below, setBelow] = useState(false)
  const [dims, setDims] = useState({ width: 0, height: 0 })
  const elRef = useRef<HTMLDivElement>(null)
  const mobile = useIsMobile()

  useEffect(() => {
    const el = elRef.current
    if (!el || !content) return
    const width = el.offsetWidth
    const height = el.offsetHeight
    if (width !== dims.width || height !== dims.height) {
      setDims({ width, height })
    }
  }, [content, dims])

  const moveTip = (event: MouseEvent<HTMLElement>) => {
    if (mobile) return
    const anchor = screen.current
    if (!anchor) return
    const rect = anchor.getBoundingClientRect()
    const { width, height } = dims
    const minX = width / 2 + 10
    const maxX = Math.max(minX, rect.width - width / 2 - 10)
    const x = Math.min(Math.max(event.clientX - rect.left, minX), maxX)
    const y = event.clientY - rect.top
    anchor.style.setProperty('--tooltip-x', `${x}px`)
    anchor.style.setProperty('--tooltip-y', `${y}px`)
    setBelow(y < height + 10)
  }

  const showTip = (event: MouseEvent<HTMLElement>, tip: ReactNode) => {
    setContent(tip)
    moveTip(event)
  }

  const hideTip = () => setContent(null)

  if (!content) {
    return { element: null, showTip, moveTip, hideTip }
  }

  if (mobile) {
    return {
      element: (
        <BottomSheet onClose={hideTip} label="Details">
          <div className="tooltip-sheet">{content}</div>
        </BottomSheet>
      ),
      showTip,
      moveTip,
      hideTip,
    }
  }

  const element = (
    <div
      ref={elRef}
      className={`tooltip${below ? ' tooltip-below' : ' tooltip-above'}`}
      role="tooltip"
    >
      {content}
    </div>
  )

  return { element, showTip, moveTip, hideTip }
}