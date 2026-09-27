import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useReceiptStore } from '@src/store'
import { loadReceipt } from '@src/cache'
import ResultScreen from '@src/components/ResultScreen/ResultScreen'

export default function ReceiptView() {
  const { hash } = useParams()
  const navigate = useNavigate()
  const hydrate = useReceiptStore((s) => s.hydrate)
  const receiptHash = useReceiptStore((s) => s.receiptHash)
  const resetStore = useReceiptStore((s) => s.reset)
  const beginCrumple = useReceiptStore((s) => s.beginCrumple)
  const clearAfterDelete = useReceiptStore((s) => s.clearAfterDelete)

  useEffect(() => {
    if (!hash) return
    const cached = loadReceipt(hash)
    if (cached) {
      hydrate(hash, cached)
    } else {
      navigate('/', { replace: true })
    }
  }, [hash, hydrate, navigate])

  const handleReset = () => {
    resetStore()
    navigate('/')
  }

  const handleDelete = () => {
    beginCrumple()
    window.setTimeout(() => {
      clearAfterDelete()
      navigate('/')
    }, 700)
  }

  if (!hash || receiptHash !== hash) return null

  return <ResultScreen onReset={handleReset} onDelete={handleDelete} />
}