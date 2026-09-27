import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useReceiptStore } from '@src/store'
import { loadReceipt } from '@src/cache'
import { runViewTransition } from '@src/viewTransition'
import ResultScreen from '@src/components/ResultScreen/ResultScreen'

export default function ReceiptView() {
  const { hash } = useParams()
  const navigate = useNavigate()
  const hydrate = useReceiptStore((s) => s.hydrate)
  const receiptHash = useReceiptStore((s) => s.receiptHash)
  const hasReceipt = useReceiptStore((s) => s.receipt !== null)
  const scanStatus = useReceiptStore((s) => s.scanStatus)
  const resetStore = useReceiptStore((s) => s.reset)
  const clearAfterDelete = useReceiptStore((s) => s.clearAfterDelete)

  useEffect(() => {
    if (!hash) return
    const state = useReceiptStore.getState()
    if (state.scanStatus === 'scanning') return
    if (state.receiptHash === hash && state.receipt) return
    const cached = loadReceipt(hash)
    if (cached) {
      hydrate(hash, cached)
      return
    }
    if (state.scanStatus !== 'failed') {
      runViewTransition(() => navigate('/', { replace: true }))
    }
  }, [hash, hydrate, navigate])

  useEffect(() => {
    if (scanStatus !== 'failed') return
    runViewTransition(() => navigate('/', { replace: true }))
  }, [scanStatus, navigate])

  const handleReset = () => {
    runViewTransition(() => {
      resetStore()
      navigate('/')
    })
  }

  const handleDelete = () => {
    runViewTransition(() => {
      clearAfterDelete()
      navigate('/')
    })
  }

  const loading =
    (scanStatus === 'scanning' || scanStatus === 'failed') &&
    receiptHash === hash
  const ready = hasReceipt && receiptHash === hash
  if (!loading && !ready) return null

  return <ResultScreen onReset={handleReset} onDelete={handleDelete} />
}
