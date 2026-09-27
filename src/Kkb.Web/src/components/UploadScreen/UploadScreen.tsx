import FilePicker from '@src/components/FilePicker/FilePicker'
import './UploadScreen.css'

interface UploadScreenProps {
  onFile: (file: File) => void
  error: string | null
}

export default function UploadScreen({ onFile, error }: UploadScreenProps) {
  return (
    <section className="screen upload-screen">
      <header className="hero">
        <span className="eyebrow">KKB</span>
        <h1>Split your bill in seconds</h1>
        <p>
          Upload your receipt and we'll work out each item's service charge for you.
        </p>
      </header>

      {error && (
        <div className="error-banner" role="alert">
          {error}
        </div>
      )}

      <FilePicker onFile={onFile} />
    </section>
  )
}