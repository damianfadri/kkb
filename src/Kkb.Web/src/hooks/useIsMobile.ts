import { useEffect, useState } from 'react'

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
