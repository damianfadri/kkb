import type { CSSProperties } from 'react'
import './Skeleton.css'

interface SkeletonProps {
  width?: number | string
  height?: number | string
  shape?: 'bar' | 'circle'
  inline?: boolean
  className?: string
}

export default function Skeleton({
  width,
  height,
  shape = 'bar',
  inline = false,
  className,
}: SkeletonProps) {
  const style: CSSProperties = { width, height }
  const classes = [
    'skeleton',
    `skeleton-${shape}`,
    inline ? 'skeleton-inline' : null,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return <span className={classes} style={style} aria-hidden="true" />
}
