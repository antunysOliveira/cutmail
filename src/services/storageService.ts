import { supabase, BUCKET } from '@/lib/supabase'

export async function uploadSlice(blob: Blob, filename: string): Promise<string> {
  const path = `slices/${Date.now()}-${filename}`

  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    contentType: blob.type || 'image/jpeg',
    upsert: false,
  })

  if (error) throw new Error(error.message)

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
  return data.publicUrl
}
