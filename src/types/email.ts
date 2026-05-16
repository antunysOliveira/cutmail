export interface Slice {
  id: string
  index: number
  row: number
  col: number
  x: number
  y: number
  width: number
  height: number
  imageDataUrl?: string
  uploadedUrl?: string
}

export interface SliceLink {
  sliceId: string
  href: string
  isClickable: boolean
}

export interface EmailConfig {
  width: 600
  subject?: string
}

export type UploadStatus = 'idle' | 'uploading' | 'done' | 'error'
