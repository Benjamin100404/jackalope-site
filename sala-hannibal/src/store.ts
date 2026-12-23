import { create } from 'zustand'
import { DEFAULT_PHOTO_SLOTS, loadAllPhotos, savePhoto, removePhoto, type PhotoSlotData } from './photoStore'

export type CameraTargetPreset = 'entrance' | 'desk' | null

export interface GlbStatus {
  chair: 'loading' | 'loaded' | 'error'
  leftTable: 'loading' | 'loaded' | 'error'
  rightTable: 'loading' | 'loaded' | 'error'
  desk: 'loading' | 'loaded' | 'error'
  daybed: 'loading' | 'loaded' | 'error'
  rug: 'loading' | 'loaded' | 'error'
  chesterfield: 'loading' | 'loaded' | 'error'
  deskItems: 'loading' | 'loaded' | 'error'
  floor: 'loading' | 'loaded' | 'error'
}

interface AppState {
  entered: boolean
  sceneReady: boolean
  contextLost: boolean
  rendererTier: number // 0 = full, 1 = medium (no AA/shadows), 2 = minimal (dpr 1)
  webglError: { name: string; message: string } | null
  cameraTarget: CameraTargetPreset
  lightboxSlotId: string | null
  ownerModalOpen: boolean
  photos: Record<string, PhotoSlotData>
  photosLoaded: boolean
  glbStatus: GlbStatus
  shadowRevision: number
  joystick: { x: number; y: number }

  enterRoom: () => void
  setSceneReady: () => void
  setContextLost: (lost: boolean) => void
  advanceRendererTier: (err?: { name: string; message: string }) => void
  retryWebGL: () => void
  goToPreset: (preset: CameraTargetPreset) => void
  openLightbox: (slotId: string) => void
  closeLightbox: () => void
  setOwnerModalOpen: (open: boolean) => void
  setGlbStatus: (key: keyof GlbStatus, status: GlbStatus[keyof GlbStatus]) => void
  bumpShadowRevision: () => void
  setJoystick: (x: number, y: number) => void

  initPhotos: () => Promise<void>
  updatePhoto: (slotId: string, dataUrl: string | null, caption: string) => Promise<void>
  clearPhoto: (slotId: string) => Promise<void>
}

const initialPhotosMap: Record<string, PhotoSlotData> = {}
for (const slot of DEFAULT_PHOTO_SLOTS) {
  initialPhotosMap[slot.id] = { ...slot }
}

export const useStore = create<AppState>((set, get) => ({
  entered: typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('enter') === '1',
  sceneReady: false,
  contextLost: false,
  rendererTier: 0,
  webglError: null,
  cameraTarget:
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preset') === 'desk'
      ? 'desk'
      : null,
  lightboxSlotId: null,
  ownerModalOpen: false,
  photos: initialPhotosMap,
  photosLoaded: false,
  glbStatus: {
    chair: 'loading',
    leftTable: 'loading',
    rightTable: 'loading',
    desk: 'loading',
    daybed: 'loading',
    rug: 'loading',
    chesterfield: 'loading',
    deskItems: 'loading',
    floor: 'loading',
  },
  shadowRevision: 0,
  joystick: { x: 0, y: 0 },

  enterRoom: () => set({ entered: true }),
  setSceneReady: () => set({ sceneReady: true }),
  setContextLost: (lost) => set({ contextLost: lost }),
  advanceRendererTier: (err) => {
    const next = get().rendererTier + 1
    if (next <= 2) {
      set({ rendererTier: next, webglError: null })
    } else {
      set({
        webglError: err ?? {
          name: 'WebGLContextError',
          message: 'Não foi possível inicializar um contexto WebGL neste navegador.',
        },
      })
    }
  },
  retryWebGL: () => set({ rendererTier: 0, webglError: null, contextLost: false }),
  goToPreset: (preset) => set({ cameraTarget: preset }),
  openLightbox: (slotId) => set({ lightboxSlotId: slotId }),
  closeLightbox: () => set({ lightboxSlotId: null }),
  setOwnerModalOpen: (open) => set({ ownerModalOpen: open }),
  setGlbStatus: (key, status) =>
    set((s) => ({
      glbStatus: { ...s.glbStatus, [key]: status },
      shadowRevision: status === 'loaded' ? s.shadowRevision + 1 : s.shadowRevision,
    })),
  bumpShadowRevision: () => set((s) => ({ shadowRevision: s.shadowRevision + 1 })),
  setJoystick: (x, y) => set({ joystick: { x, y } }),

  initPhotos: async () => {
    if (get().photosLoaded) return
    try {
      const saved = await loadAllPhotos()
      set((s) => {
        const merged = { ...s.photos }
        for (const [id, item] of Object.entries(saved)) {
          if (merged[id]) {
            merged[id] = { ...merged[id], ...item }
          }
        }
        return { photos: merged, photosLoaded: true }
      })
    } catch {
      set({ photosLoaded: true })
    }
  },

  updatePhoto: async (slotId, dataUrl, caption) => {
    const existing = get().photos[slotId]
    if (!existing) return
    const updated: PhotoSlotData = {
      ...existing,
      dataUrl: dataUrl !== undefined ? dataUrl : existing.dataUrl,
      caption,
    }
    set((s) => ({ photos: { ...s.photos, [slotId]: updated } }))
    await savePhoto(updated)
  },

  clearPhoto: async (slotId) => {
    const def = DEFAULT_PHOTO_SLOTS.find((d) => d.id === slotId)
    if (!def) return
    set((s) => ({ photos: { ...s.photos, [slotId]: { ...def } } }))
    await removePhoto(slotId)
  },
}))
