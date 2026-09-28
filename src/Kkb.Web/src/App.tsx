import { useEffect, useLayoutEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import ReceiptView from '@src/routes/ReceiptView'
import UploadFlow from '@src/routes/UploadFlow'
import Footer from '@src/components/Footer/Footer'
import { useReceiptStore } from '@src/store'
import { APP_TITLE, TAB_TITLE_SUFFIX } from '@src/constants'
import {
  installHistoryTransitions,
  signalCommit,
} from '@src/viewTransition'

export default function App() {
  const title = useReceiptStore((s) => s.title)
  const hasReceipt = useReceiptStore((s) => s.receipt !== null)

  useLayoutEffect(() => {
    signalCommit()
  })

  useEffect(() => {
    installHistoryTransitions()
  }, [])

  useEffect(() => {
    document.title = hasReceipt
      ? `${title}${TAB_TITLE_SUFFIX}`
      : APP_TITLE
  }, [title, hasReceipt])

  return (
    <>
      <main>
        <Routes>
          <Route path="/" element={<UploadFlow />} />
          <Route path="/receipt/:hash" element={<ReceiptView />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}
