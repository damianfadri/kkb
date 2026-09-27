import { useEffect, useState } from 'react'
import './ScanProgress.css'

const STEPS = [
  'Uploading your receipt',
  'Sharpening the photo',
  'Reading the line items',
  'Extracting prices and quantities',
  'Separating VAT from the amounts',
  'Apportioning the service charge',
  'Adding up the bill',
]

const STEP_MS = 1600

export default function ScanProgress() {
  const [step, setStep] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStep((current) => (current + 1) % STEPS.length)
    }, STEP_MS)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <div className="scan-progress">
      <ScanIcon />
      <p className="scan-progress-message" role="status">
        {STEPS[step]}
      </p>
    </div>
  )
}

function ScanIcon() {
  return (
    <svg
      className="scan-progress-icon"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <rect
        className="scan-receipt"
        x="10"
        y="8"
        width="44"
        height="48"
        rx="5"
      />
      <line className="scan-row" x1="18" y1="24" x2="46" y2="24" />
      <line className="scan-row" x1="18" y1="34" x2="46" y2="34" />
      <line className="scan-row" x1="18" y1="44" x2="46" y2="44" />
      <g className="scan-magnifier" transform="translate(18 24)">
        <circle className="scan-lens" cx="0" cy="0" r="5.5" />
        <line className="scan-handle" x1="3.9" y1="3.9" x2="7.6" y2="7.6" />
      </g>
    </svg>
  )
}
