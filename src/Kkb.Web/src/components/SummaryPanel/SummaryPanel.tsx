import './SummaryPanel.css'
import { formatPesos } from '@src/format'
import { totalForOwner } from '@src/calc'
import { useReceiptStore } from '@src/store'
import type { ComputedItem } from '@src/types'
import Avatar from '@src/components/Avatar/Avatar'
import ScanProgress from '@src/components/ScanProgress/ScanProgress'

const NO_ITEMS: ComputedItem[] = []

export default function SummaryPanel() {
  const users = useReceiptStore((s) => s.users)
  const items = useReceiptStore((s) => s.receipt?.items ?? NO_ITEMS)
  const ownerOf = useReceiptStore((s) => s.ownerOf)
  const removeUser = useReceiptStore((s) => s.removeUser)
  const loading = useReceiptStore((s) => s.receipt === null)

  if (loading) {
    return (
      <div className="users card">
        <ScanProgress />
      </div>
    )
  }

  if (users.length === 0) {
    return (
      <div className="users card">
        <p className="users-empty">
          <span className="users-empty-title">No one here yet.</span>
          <span className="users-empty-hint">
            <span>Tap</span>
            <Avatar empty name="" color="#ddd6c9" size={25} />
            <span>to add people</span>
          </span>
        </p>
      </div>
    )
  }

  return (
    <div className="users card">
      <div className="users-bar">
        {users.map((user) => (
          <div key={user.id} className="user-chip">
            <Avatar name={user.name} color={user.color} size={57.5} />
            <button
              type="button"
              className="user-remove"
              onClick={() => removeUser(user.id)}
              aria-label={`Remove ${user.name}`}
            >
              ×
            </button>
            <span className="user-chip-name">{user.name}</span>
            <span className="user-chip-total">
              {formatPesos(totalForOwner(items, ownerOf, user.id))}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
