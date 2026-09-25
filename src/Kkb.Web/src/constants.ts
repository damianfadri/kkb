export const VAT_RATE = 0.12

export const AMOUNT_SCALE = 2
export const RATE_SCALE = 4
export const NOISE_SCALE = 10
export const SERVICE_CHARGE_RATE_SCALE = 2

export const DRIFT_TOLERANCE = 0.05
export const DRIFT_LINE_NAME = 'Drift'

export const DEFAULT_RECEIPT_TITLE = 'Untitled Receipt'
export const TITLE_MAX_LENGTH = 200

export const COLOR_SEED = 4.23

export const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY as
  | string
  | undefined
export const GEMINI_MODEL =
  (import.meta.env.VITE_GEMINI_MODEL as string | undefined) ?? 'gemini-3.5-flash'
