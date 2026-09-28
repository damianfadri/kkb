import { useState } from 'react'
import type { FormEvent } from 'react'
import type { User } from '@src/types'
import { formatTitleCase } from '@src/format'
import Avatar from '@src/components/Avatar/Avatar'
import { useIsMobile } from '@src/hooks/useIsMobile'
import ContextMenu from '@src/components/ContextMenu/ContextMenu'
import './UserPicker.css'

interface UserPickerProps {
  position: { top: number; left: number }
  users: User[]
  selectedIds: string[]
  onAssign: (userId: string) => void
  onToggle: (userId: string) => void
  onSetSelection: (userIds: string[]) => void
  onAdd: (name: string) => void
  onClose: () => void
}

export default function UserPicker({
  position,
  users,
  selectedIds,
  onAssign,
  onToggle,
  onSetSelection,
  onAdd,
  onClose,
}: UserPickerProps) {
  const [draft, setDraft] = useState('')
  const [shaking, setShaking] = useState(false)
  const mobile = useIsMobile()

  const isSelected = (userId: string) => selectedIds.includes(userId)

  const query = draft.trim().toLowerCase()
  const filteredUsers = query
    ? users.filter((user) => user.name.toLowerCase().includes(query))
    : [...users].sort(
        (a, b) => Number(isSelected(b.id)) - Number(isSelected(a.id)),
      )

  const filteredIds = filteredUsers.map((user) => user.id)
  const allSelected = filteredIds.every((id) => selectedIds.includes(id))
  const noneSelected = filteredIds.every(
    (id) => !selectedIds.includes(id),
  )

  const selectAll = () => {
    onSetSelection([...new Set([...selectedIds, ...filteredIds])])
  }

  const selectNone = () => {
    onSetSelection(selectedIds.filter((id) => !filteredIds.includes(id)))
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (draft.trim().length === 0) return
    if (filteredUsers.length === 1) {
      onAssign(filteredUsers[0].id)
      setDraft('')
      return
    }
    if (filteredUsers.length > 1) {
      setShaking(true)
      return
    }
    onAdd(draft)
    setDraft('')
  }

  return (
    <ContextMenu position={position} onClose={onClose}>
      <form className="picker-add" onSubmit={handleSubmit}>
        <input
          className={`picker-add-input${shaking ? ' shake' : ''}`}
          autoFocus={!mobile}
          value={draft}
          maxLength={12}
          placeholder="Search or add a name"
          onChange={(event) => setDraft(formatTitleCase(event.target.value))}
          onKeyDown={(event) => {
            if (event.key === 'Escape') onClose()
          }}
          onAnimationEnd={() => setShaking(false)}
          aria-label="Search or add a name"
        />
      </form>
      {filteredUsers.length > 0 && (
        <div className="picker-actions">
          <button
            type="button"
            className="picker-action"
            onClick={selectAll}
            disabled={allSelected}
          >
            Select all
          </button>
          <button
            type="button"
            className="picker-action"
            onClick={selectNone}
            disabled={noneSelected}
          >
            Select none
          </button>
        </div>
      )}
      <div className="picker-list">
        {filteredUsers.length === 0 ? (
          <p className="picker-empty">
            {users.length === 0 ? (
              <>
                <span className="picker-empty-title">No one here yet.</span>
                <span className="picker-empty-hint">
                  Type a name and press Enter.
                </span>
              </>
            ) : (
              <>
                <span className="picker-empty-title">
                  No match for "{draft.trim()}".
                </span>
                <span className="picker-empty-hint">Press Enter to add it.</span>
              </>
            )}
          </p>
        ) : (
          filteredUsers.map((user) => (
            <button
              key={user.id}
              type="button"
              className={`context-menu-option${isSelected(user.id) ? ' selected' : ''}`}
              onClick={() => onToggle(user.id)}
            >
              <Avatar name={user.name} color={user.color} size={35} />
              <span className="context-menu-option-name">{user.name}</span>
              {isSelected(user.id) && (
                <span className="context-menu-option-checkmark">✓</span>
              )}
            </button>
          ))
        )}
      </div>
    </ContextMenu>
  )
}