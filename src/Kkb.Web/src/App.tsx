import { Navigate, Route, Routes } from 'react-router-dom'
import ReceiptView from './routes/ReceiptView'
import UploadFlow from './routes/UploadFlow'

export default function App() {
  return (
    <main>
      <Routes>
        <Route path="/" element={<UploadFlow />} />
        <Route path="/receipt/:hash" element={<ReceiptView />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  )
}