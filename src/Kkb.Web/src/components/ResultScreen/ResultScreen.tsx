import { useState, useRef } from 'react'
import type { MouseEvent } from 'react'
import './ResultScreen.css'
import { DEFAULT_RECEIPT_TITLE, TITLE_MAX_LENGTH } from '@src/constants'
import { useReceiptStore } from '@src/store'
import Button from '@src/components/Button/Button'
import { useIsMobile } from '@src/hooks/useIsMobile'
import ContextMenu from '@src/components/ContextMenu/ContextMenu'
import DeleteModal from '@src/components/DeleteModal/DeleteModal'
import EditableText from '@src/components/EditableText/EditableText'
import ReceiptPanel from '@src/components/ReceiptPanel/ReceiptPanel'
import Skeleton from '@src/components/Skeleton/Skeleton'
import SummaryPanel from '@src/components/SummaryPanel/SummaryPanel'
import { useTooltip } from '@src/components/Tooltip/Tooltip'

interface ResultScreenProps {
  onReset: () => void
  onDelete: () => void
}

export default function ResultScreen({ onReset, onDelete }: ResultScreenProps) {
  const title = useReceiptStore((s) => s.title)
  const loading = useReceiptStore((s) => s.receipt === null)
  const setTitle = useReceiptStore((s) => s.setTitle)
  const recalculateServiceCharge = useReceiptStore(
    (s) => s.recalculateServiceCharge,
  )
  const [confirming, setConfirming] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null)

  const screenRef = useRef<HTMLElement>(null)
  const titleRef = useRef<HTMLSpanElement>(null)
  const actionsRef = useRef<HTMLDivElement>(null)
  const mobile = useIsMobile()
  const { element: tooltip, showTip, moveTip, hideTip } = useTooltip(screenRef)

  const titleTruncated = (): boolean => {
    const el = titleRef.current
    return el !== null && el.scrollWidth > el.clientWidth
  }

  const showTitleTip = (event: MouseEvent<HTMLElement>) => {
    if (titleTruncated()) {
      showTip(event, <span className="tooltip-title">{title}</span>)
    }
  }

  const commitTitle = (draftTitle: string) => {
    const trimmed = draftTitle.trim()
    setTitle(trimmed.length > 0 ? trimmed : DEFAULT_RECEIPT_TITLE)
  }

  const closeMenu = () => {
    setMenuOpen(false)
    setMenuPos(null)
  }

  const toggleMenu = (event: MouseEvent) => {
    event.stopPropagation()
    if (menuOpen) {
      closeMenu()
      return
    }
    const wrapperRect = actionsRef.current!.getBoundingClientRect()
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    setMenuPos({
      top: rect.bottom - wrapperRect.top + 7.5,
      left: rect.right - wrapperRect.left,
    })
    setMenuOpen(true)
  }

  return (
    <section
      className={`screen result-screen${loading ? ' loading' : ''}`}
      ref={screenRef}
      aria-busy={loading}
    >
      <header className="result-header">
        <div>
          <span className="eyebrow">Your receipt</span>
          {loading ? (
            <h1 className="receipt-title">
              <Skeleton
                className="skeleton-title"
                width="min(18rem, 62%)"
                height="1.5rem"
              />
            </h1>
          ) : (
            <EditableText
              value={title}
              maxLength={TITLE_MAX_LENGTH}
              inputClassName="receipt-title-input"
              ariaLabel="Receipt title"
              onCommit={commitTitle}
              renderDisplay={(startEditing) => (
                <h1 className="receipt-title">
                  <span
                    className="receipt-title-text"
                    ref={titleRef}
                    onMouseEnter={(event) => {
                      if (!mobile) showTitleTip(event)
                    }}
                    onMouseMove={mobile ? undefined : moveTip}
                    onMouseLeave={mobile ? undefined : hideTip}
                    onClick={(event) => {
                      if (mobile) showTitleTip(event)
                    }}
                  >
                    {title}
                  </span>
                  <span onClick={startEditing}>
                    <EditIcon />
                  </span>
                </h1>
              )}
            />
          )}
        </div>
        {!loading && (
          <div className="result-actions" ref={actionsRef}>
            <Button
              variant="icon"
              onClick={toggleMenu}
              aria-label="Receipt options"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <span aria-hidden="true">...</span>
            </Button>
            {menuOpen && menuPos && (
              <ContextMenu position={menuPos} align="right" onClose={closeMenu}>
                <button
                  type="button"
                  className="context-menu-option"
                  onClick={() => {
                    closeMenu()
                    recalculateServiceCharge(true)
                  }}
                >
                  Recalculate SC
                </button>
                <button
                  type="button"
                  className="context-menu-option"
                  onClick={() => {
                    closeMenu()
                    recalculateServiceCharge(false)
                  }}
                >
                  Recalculate SC w/o Discount
                </button>
                <div className="context-menu-separator" />
                <button
                  type="button"
                  className="context-menu-option danger"
                  onClick={() => {
                    closeMenu()
                    setConfirming(true)
                  }}
                >
                  Delete receipt
                </button>
              </ContextMenu>
            )}
          </div>
        )}
      </header>

      <SummaryPanel />

      <ReceiptPanel showTip={showTip} moveTip={moveTip} hideTip={hideTip} />

      {confirming && (
        <DeleteModal
          title="Delete this receipt?"
          message="Its saved copy is removed from this browser. This cannot be undone."
          onConfirm={() => {
            setConfirming(false)
            onDelete()
          }}
          onCancel={() => setConfirming(false)}
        />
      )}

      <div className="result-footer">
        <Button variant="primary" onClick={onReset}>
          Upload another receipt
        </Button>
      </div>

      {tooltip}
    </section>
  )
}

function EditIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
    </svg>
  )
}
