import type { CSSProperties, MouseEvent } from 'react'
import type { User } from '@src/types'
import Avatar from '@src/components/Avatar/Avatar'
import './AvatarBundle.css'

interface AvatarBundleProps {
  owners: User[]
  onClick: (event: MouseEvent) => void
}

const AVATAR_WIDTH = 42.5
const GAP = 15

export default function AvatarBundle({ owners, onClick }: AvatarBundleProps) {
  if (owners.length === 0) {
    return <Avatar empty name="" color="#ddd6c9" size={AVATAR_WIDTH} onClick={onClick} />
  }

  if (owners.length === 1) {
    return <Avatar name={owners[0].name} color={owners[0].color} size={AVATAR_WIDTH} onClick={onClick} />
  }

  const shown = owners.slice(0, 2)
  const rest = owners.length - shown.length
  const avatarBlock = (shown.length - 1) * GAP + AVATAR_WIDTH
  const startLeft = Math.floor((80 - avatarBlock) / 2)

  return (
    <button
      type="button"
      className="owner-stack"
      onClick={onClick}
      aria-label={`${owners.length} people`}
    >
      {shown.map((user, i) => (
        <span
          key={user.id}
          className="owner-stack-avatar"
          style={{
            zIndex: shown.length - i,
            left: startLeft + i * GAP,
          } as CSSProperties}
        >
          <Avatar name={user.name} color={user.color} size={AVATAR_WIDTH} />
        </span>
      ))}
      {rest > 0 && (
        <span className="owner-badge">+{rest}</span>
      )}
    </button>
  )
}