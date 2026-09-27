import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { scanReceipt } from '@src/api'
import { processReceipt } from '@src/calc'
import { useReceiptStore } from '@src/store'
import { hashFile, loadReceipt } from '@src/cache'
import UploadScreen from '@src/components/UploadScreen/UploadScreen'
import ProcessingScreen from '@src/components/ProcessingScreen/ProcessingScreen'

export default function UploadFlow() {
  const [fileName, setFileName] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()
  const hydrate = useReceiptStore((s) => s.hydrate)
  const acceptResult = useReceiptStore((s) => s.acceptResult)

  const handleFile = async (file: File) => {
    setError(null)
    setFileName(file.name)
    try {
      const hash = await hashFile(file)
      const cached = loadReceipt(hash)
      if (cached) {
        hydrate(hash, cached)
      } else {
        const scanned = await scanReceipt(file)
        const computed = processReceipt(scanned)
        acceptResult(hash, computed)
      }
      navigate(`/receipt/${hash}`)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
      setFileName(null)
    }
  }

  if (fileName) return <ProcessingScreen fileName={fileName} />

  return <UploadScreen onFile={handleFile} error={error} />
}