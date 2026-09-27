import { useNavigate } from 'react-router-dom'
import { hashFile } from '@src/cache'
import { useReceiptStore } from '@src/store'
import { runViewTransition } from '@src/viewTransition'
import UploadScreen from '@src/components/UploadScreen/UploadScreen'

export default function UploadFlow() {
  const navigate = useNavigate()
  const startScan = useReceiptStore((s) => s.startScan)
  const reportScanError = useReceiptStore((s) => s.reportScanError)
  const error = useReceiptStore((s) => s.scanError)

  const handleFile = async (file: File) => {
    try {
      const hash = await hashFile(file)
      runViewTransition(() => {
        startScan(hash, file)
        navigate(`/receipt/${hash}`)
      })
    } catch (err: unknown) {
      reportScanError(
        err instanceof Error ? err.message : 'Something went wrong.',
      )
    }
  }

  return <UploadScreen onFile={handleFile} error={error} />
}
