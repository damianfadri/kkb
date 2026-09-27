import { useEffect, useState } from 'react'
import './ScanProgress.css'

const STEPS = [
  'Snapping the receipt into focus',
  'Squinting at the fine print',
  "Decoding the cashier's handwriting",
  'Hunting for that missing item',
  'Counting every fry, one by one',
  'Separating VAT from the vibes',
  'Splitting the service charge',
  'Arguing with the decimal point',
  'Doing math nobody wants to do',
  'Making sure water stays free',
  'Rounding off the last centavo',
  'Double-checking the damage',
  'Reading the tiny print',
  'Finding the item you forgot',
  'Shrugging at the service charge',
  'Explaining tax to the appetizers',
  'Waking up the calculator',
  'Haggling with the receipt',
  'Convincing the cents to add up',
  'Checking if the tip is included',
  'Separating meal from markup',
  'Divvying up the spring rolls',
  'Portioning the pancit',
  'Questioning the extra charges',
  'Putting a name to every peso',
  'Weighing every grain of rice',
  'Auditing the lumpia',
  'Reconciling the dessert budget',
  'Negotiating with the VAT',
  'Giving each dumpling an owner',
  'Reading between the line items',
  'Brokering peace between the totals',
  'Checking the math twice',
  'Tracking down every last centavo',
  'Asking the receipt to explain itself',
  'Cross-examining the service charge',
  'Verifying the small charge',
  'Splitting hairs and the bill',
  'Assigning the shared nachos',
  'Finding who ordered the sisig',
  'Doing long division for dinner',
  'Making the numbers play nice',
  'Sorting the cheap from the pricey',
  'Making the receipt come clean',
  'Wrapping up the arithmetic',
  'Translating market price',
  'Lobbying for a smaller bill',
  'Reviewing the damage report',
  'Making cents of it all',
  'Prepping your receipt',
]

const STEP_MS = 3000

const pickStep = (current: number): number => {
  if (STEPS.length < 2) return 0
  const offset = 1 + Math.floor(Math.random() * (STEPS.length - 1))
  return (current + offset) % STEPS.length
}

export default function ScanProgress() {
  const [step, setStep] = useState(() =>
    Math.floor(Math.random() * STEPS.length),
  )

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStep(pickStep)
    }, STEP_MS)
    return () => window.clearInterval(timer)
  }, [])

  return (
    <div className="scan-progress">
      <ScanIcon />
      <h2 className="scan-progress-message" role="status">
        {STEPS[step]}
        <span className="scan-progress-dots" aria-hidden="true">
          <span>.</span>
          <span>.</span>
          <span>.</span>
        </span>
      </h2>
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
        rx="6"
      />
      <line className="scan-row" x1="18" y1="24" x2="46" y2="24" />
      <line className="scan-row" x1="18" y1="34" x2="46" y2="34" />
      <line className="scan-row" x1="18" y1="44" x2="46" y2="44" />
      <g className="scan-magnifier" transform="translate(22 24)">
        <circle className="scan-lens" cx="0" cy="0" r="5.5" />
        <line className="scan-handle" x1="3.9" y1="3.9" x2="7.6" y2="7.6" />
      </g>
    </svg>
  )
}
