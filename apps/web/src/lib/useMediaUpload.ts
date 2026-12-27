import { ref } from 'vue'
import { readPhoto, type MediaFile } from '@/lib/media'
import { usePageDraftStore } from '@/stores/pageDraft'

/** Adding photos to the Media library from a file input or a drop, with progress and errors. */
export function useMediaUpload() {
  const draft = usePageDraftStore()
  /** Files still being read and shrunk, shown as "Processing…" tiles. */
  const pending = ref<{ key: number; name: string }[]>([])
  const errors = ref<string[]>([])
  let nextKey = 0

  async function upload(files: Iterable<File>): Promise<MediaFile[]> {
    errors.value = []
    const added: MediaFile[] = []
    for (const file of files) {
      const key = nextKey++
      pending.value.push({ key, name: file.name })
      try {
        added.push(draft.addMedia(await readPhoto(file)))
      } catch (e) {
        errors.value.push(e instanceof Error ? e.message : `${file.name} couldn’t be added.`)
      } finally {
        pending.value = pending.value.filter((p) => p.key !== key)
      }
    }
    return added
  }

  async function replace(id: string, file: File) {
    errors.value = []
    try {
      draft.replaceMedia(id, await readPhoto(file))
    } catch (e) {
      errors.value.push(e instanceof Error ? e.message : `${file.name} couldn’t be used.`)
    }
  }

  /** Files from an <input type=file> change event; clears the input so the same file works again. */
  function fromInput(event: Event) {
    const input = event.target as HTMLInputElement
    const files = [...(input.files ?? [])]
    input.value = ''
    return files
  }

  return { pending, errors, upload, replace, fromInput }
}
