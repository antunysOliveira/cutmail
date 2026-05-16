import { create } from 'zustand'
import type { Slice, SliceLink, UploadStatus } from '@/types/email'

interface EmailStore {
  sourceImage: string | null
  sourceImageWidth: number
  sourceImageHeight: number
  slices: Slice[]
  links: Record<string, SliceLink>
  generatedHtml: string | null
  uploadStatus: UploadStatus

  setSourceImage: (dataUrl: string, width: number, height: number) => void
  setSlices: (slices: Slice[]) => void
  updateSlice: (id: string, patch: Partial<Slice>) => void
  setLink: (sliceId: string, link: SliceLink) => void
  setGeneratedHtml: (html: string) => void
  setUploadStatus: (status: UploadStatus) => void
  reset: () => void
}

const initialState = {
  sourceImage: null,
  sourceImageWidth: 0,
  sourceImageHeight: 0,
  slices: [],
  links: {},
  generatedHtml: null,
  uploadStatus: 'idle' as UploadStatus,
}

export const useEmailStore = create<EmailStore>((set) => ({
  ...initialState,

  setSourceImage: (dataUrl, width, height) =>
    set({ sourceImage: dataUrl, sourceImageWidth: width, sourceImageHeight: height }),

  setSlices: (slices) => set({ slices }),

  updateSlice: (id, patch) =>
    set((state) => ({
      slices: state.slices.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    })),

  setLink: (sliceId, link) =>
    set((state) => ({ links: { ...state.links, [sliceId]: link } })),

  setGeneratedHtml: (html) => set({ generatedHtml: html }),

  setUploadStatus: (status) => set({ uploadStatus: status }),

  reset: () => set(initialState),
}))
