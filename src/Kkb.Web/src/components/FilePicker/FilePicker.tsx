import { useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import Button from '@src/components/Button/Button'
import './FilePicker.css'

interface FilePickerProps {
  onFile: (file: File) => void
}

const ACCEPTED = 'image/*'

type PickerHandle = { getFile: () => Promise<File> }
type PickerFn = (options: {
  types: { description: string; accept: Record<string, string[]> }[]
  startIn: 'pictures'
}) => Promise<PickerHandle[]>

export default function FilePicker({ onFile }: FilePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const openPicker = async () => {
    const pick = (window as unknown as { showOpenFilePicker?: PickerFn })
      .showOpenFilePicker
    if (pick) {
      try {
        const [handle] = await pick({
          types: [{ description: 'Images', accept: { 'image/*': [] } }],
          startIn: 'pictures',
        })
        onFile(await handle.getFile())
        return
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return
        }
        throw err
      }
    }
    inputRef.current?.click()
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    const file = event.dataTransfer.files[0]
    if (file) {
      onFile(file)
    }
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      onFile(file)
    }
    event.target.value = ''
  }

  return (
    <div
      className={`dropzone receipt-surface${dragging ? ' dragging' : ''}`}
      onClick={openPicker}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          openPicker()
        }
      }}
      onDragEnter={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={(event) => {
        if (event.currentTarget === event.target) {
          setDragging(false)
        }
      }}
      onDrop={handleDrop}
      role="button"
      tabIndex={0}
      aria-label="Upload a receipt photo"
    >
      <div className="dropzone-inner upload-content">
        <div className="dropzone-icon" aria-hidden="true">
          <svg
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
        <p className="dropzone-title">Drop your receipt here</p>
        <p className="dropzone-hint">or tap to browse your Gallery</p>
        <p className="dropzone-formats">JPG, PNG, WebP, HEIC</p>
        <Button
          variant="primary"
          onClick={(event) => {
            event.stopPropagation()
            openPicker()
          }}
        >
          Choose a receipt photo
        </Button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED}
        hidden
        onChange={handleChange}
      />
    </div>
  )
}