import { useState } from 'react'
import type { ReactNode } from 'react'

interface EditableTextProps {
  value: string
  onCommit: (value: string) => void
  renderDisplay: (startEditing: () => void) => ReactNode
  renderInput?: (input: ReactNode) => ReactNode
  maxLength?: number
  inputClassName?: string
  ariaLabel?: string
  autoSize?: boolean
}

export default function EditableText({
  value,
  onCommit,
  renderDisplay,
  renderInput,
  maxLength,
  inputClassName,
  ariaLabel,
  autoSize,
}: EditableTextProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  const startEditing = () => {
    setDraft(value)
    setEditing(true)
  }

  const commit = () => {
    onCommit(draft)
    setEditing(false)
  }

  const cancel = () => setEditing(false)

  if (editing) {
    const input = (
      <input
        className={inputClassName}
        value={draft}
        maxLength={maxLength}
        aria-label={ariaLabel}
        size={autoSize ? draft.length + 1 : undefined}
        autoFocus
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit()
          if (event.key === 'Escape') cancel()
        }}
        onBlur={commit}
      />
    )
    return renderInput ? renderInput(input) : input
  }

  return renderDisplay(startEditing)
}