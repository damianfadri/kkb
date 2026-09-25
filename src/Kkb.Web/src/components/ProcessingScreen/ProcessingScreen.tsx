import { useEffect, useState } from 'react'
import './ProcessingScreen.css'

interface ProcessingScreenProps {
  fileName: string
}

const STEPS = [
  'Uploading your receipt',
  'Sharpening the photo',
  'Reading the line items',
  'Extracting prices and quantities',
  'Separating VAT from the amounts',
  'Apportioning the service charge',
  'Adding up the bill',
]

export default function ProcessingScreen({ fileName }: ProcessingScreenProps) {
  const [step, setStep] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setStep((current) => (current + 1) % STEPS.length)
    }, 2000)
    return () => clearInterval(timer)
  }, [])

  return (
    <section className="screen processing-screen">
      <div className="processing-card">
        <div className="processing-glyph" aria-hidden="true">
          <div className="ring" />
          <svg
            className="receipt-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
            <path d="M14 2v4a2 2 0 0 0 2 2h4" />
            <path d="M8 13h8" />
            <path d="M8 17h5" />
            <path d="M8 9h1" />
          </svg>
        </div>

        <h2>
          {STEPS[step]}
          <span className="dots" aria-hidden="true">
            <span>.</span>
            <span>.</span>
            <span>.</span>
          </span>
        </h2>

        <p className="processing-file">{fileName}</p>

        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" />
        </div>

        <p className="processing-note">
          Reading the bill takes a few seconds.
        </p>
      </div>
    </section>
  )
}