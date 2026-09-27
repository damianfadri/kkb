import { Navigate, Route, Routes } from 'react-router-dom'
import ReceiptView from '@src/routes/ReceiptView'
import UploadFlow from '@src/routes/UploadFlow'
import Footer from '@src/components/Footer/Footer'

export default function App() {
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