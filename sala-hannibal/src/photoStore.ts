/**
 * Camada de persistência das 6 fotos da mesa.
 * v1: IndexedDB local no navegador (sem backend).
 * Para migrar para Supabase depois, basta trocar a implementação das funções
 * loadAllPhotos / savePhoto / removePhoto mantendo a mesma interface.
 */

export interface PhotoSlotData {
  id: string
  label: string
  kind: 'framed' | 'print'
  placeholderTheme: 'anatomy' | 'stag' | 'stillLife' | 'architecture' | 'botanical' | 'dome'
  caption: string
  dataUrl: string | null
}

export const DEFAULT_PHOTO_SLOTS: PhotoSlotData[] = [
  {
    id: 'foto-1',
    label: 'Moldura Esquerda (em pé)',
    kind: 'framed',
    placeholderTheme: 'stag',
    caption: 'Estudo de Cervo — gravura a bico de pena (clique em "Colocar minhas fotos" para substituir)',
    dataUrl: null,
  },
  {
    id: 'foto-2',
    label: 'Moldura Direita (em pé)',
    kind: 'framed',
    placeholderTheme: 'dome',
    caption: 'Cúpula de Florença — estudo arquitetônico em sépia',
    dataUrl: null,
  },
  {
    id: 'foto-3',
    label: 'Impressão 1 (esquerda frontal)',
    kind: 'print',
    placeholderTheme: 'anatomy',
    caption: 'Prancha Anatômica IV — desenho em papel envelhecido',
    dataUrl: null,
  },
  {
    id: 'foto-4',
    label: 'Impressão 2 (centro-esquerda)',
    kind: 'print',
    placeholderTheme: 'stillLife',
    caption: 'Natureza-Morta com Romãs — estudo de luz e sombra',
    dataUrl: null,
  },
  {
    id: 'foto-5',
    label: 'Impressão 3 (centro-direita)',
    kind: 'print',
    placeholderTheme: 'architecture',
    caption: 'Alçado Clássico — fachada renascentista',
    dataUrl: null,
  },
  {
    id: 'foto-6',
    label: 'Impressão 4 (direita frontal)',
    kind: 'print',
    placeholderTheme: 'botanical',
    caption: 'Estudo Botânico — folhas e ervas em nanquim',
    dataUrl: null,
  },
]

const DB_NAME = 'sala-hannibal-photos-v1'
const STORE_NAME = 'photos'

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível'))
      return
    }
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function loadAllPhotos(): Promise<Record<string, Partial<PhotoSlotData>>> {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const req = store.getAll()
    req.onsuccess = () => {
      const result: Record<string, Partial<PhotoSlotData>> = {}
      for (const row of req.result as PhotoSlotData[]) {
        result[row.id] = { dataUrl: row.dataUrl, caption: row.caption }
      }
      resolve(result)
    }
    req.onerror = () => reject(req.error)
  })
}

export async function savePhoto(slot: PhotoSlotData): Promise<void> {
  try {
    const db = await openDB()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).put({
        id: slot.id,
        dataUrl: slot.dataUrl,
        caption: slot.caption,
      })
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch {
    // Falha silenciosa se navegador estiver em modo privado restrito
  }
}

export async function removePhoto(slotId: string): Promise<void> {
  try {
    const db = await openDB()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).delete(slotId)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch {
    // noop
  }
}

/** Comprime/redimensiona imagem enviada pelo usuário para caber com folga no IndexedDB e na GPU */
export function readAndResizeImageFile(file: File, maxDim = 1400): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Formato de imagem não suportado'))
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(reader.result as string)
          return
        }
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', 0.88))
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
}
