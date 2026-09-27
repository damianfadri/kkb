import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import Footer from '@src/components/Footer/Footer'
import { APP_VERSION } from '@src/version'

describe('Footer', () => {
  it('credits the app version', () => {
    render(<Footer />)
    expect(
      screen.getByText(`Generated using KKB ${APP_VERSION}`),
    ).toBeInTheDocument()
  })
})
