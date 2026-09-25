import type { CSSProperties, MouseEvent } from 'react'
import './Avatar.css'

interface AvatarProps {
  name: string
  color: string
  size?: number
  empty?: boolean
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void
}

const initialsOf = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('') || '?'

export default function Avatar({
  name,
  color,
  size = 40,
  empty = false,
  onClick,
}: AvatarProps) {
  const className = empty ? 'avatar avatar-empty' : 'avatar'
  const style = { '--avatar-size': `${size}px`, '--avatar-color': color } as CSSProperties

  if (!onClick) {
    return (
      <span className={className} style={style}>
        <span className="avatar-ring">
          <span className="avatar-circle">{empty ? '+' : initialsOf(name)}</span>
        </span>
      </span>
    )
  }

  return (
    <button
      type="button"
      className={className}
      onClick={onClick}
      aria-label={empty ? 'Unassigned' : name}
      style={style}
    >
      <span className="avatar-ring">
        <span className="avatar-circle">{empty ? '+' : initialsOf(name)}</span>
      </span>
    </button>
  )
}
