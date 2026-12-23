import { Component, type ReactNode, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore } from './store'
import { DEFAULT_PHOTO_SLOTS, readAndResizeImageFile } from './photoStore'
import { getPlaceholderArtworkDataUrl } from './textures'
import { Iluminacao } from './scene/Iluminacao'
import { Sala } from './scene/Sala'
import { Moveis } from './scene/Moveis'
import { ModelosGLB } from './scene/ModelosGLB'
import { FotosDaMesa } from './scene/FotosDaMesa'
import { Jogador } from './scene/Jogador'

/** ErrorBoundary do Canvas 3D: tenta degraus mais simples do renderer antes de exibir erro */
class CanvasErrorBoundary extends Component<
  { onError: (err: { name: string; message: string }) => void; children: ReactNode },
  { caught: boolean }
> {
  state = { caught: false }
  static getDerivedStateFromError() {
    return { caught: true }
  }
  componentDidCatch(error: Error) {
    this.props.onError({ name: error.name || 'Error', message: error.message || String(error) })
  }
  render() {
    if (this.state.caught) return null
    return this.props.children
  }
}

/** Joystick virtual discreto para celulares/tablets */
function JoystickMobile() {
  const setJoystick = useStore((s) => s.setJoystick)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const baseRef = useRef<HTMLDivElement>(null)
  const touchIdRef = useRef<number | null>(null)
  const maxR = 36

  const updateFromPoint = (clientX: number, clientY: number) => {
    const rect = baseRef.current?.getBoundingClientRect()
    if (!rect) return
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    let dx = clientX - cx
    let dy = clientY - cy
    const dist = Math.hypot(dx, dy)
    if (dist > maxR) {
      dx = (dx / dist) * maxR
      dy = (dy / dist) * maxR
    }
    setKnob({ x: dx, y: dy })
    setJoystick(dx / maxR, dy / maxR)
  }

  return (
    <div
      ref={baseRef}
      className="fixed bottom-6 left-6 z-20 h-24 w-24 rounded-full border border-stone-400/35 bg-stone-950/55 backdrop-blur-sm touch-none md:hidden"
      onTouchStart={(e) => {
        const t = e.changedTouches[0]
        if (!t) return
        touchIdRef.current = t.identifier
        updateFromPoint(t.clientX, t.clientY)
      }}
      onTouchMove={(e) => {
        for (const t of Array.from(e.changedTouches)) {
          if (t.identifier === touchIdRef.current) {
            updateFromPoint(t.clientX, t.clientY)
          }
        }
      }}
      onTouchEnd={(e) => {
        for (const t of Array.from(e.changedTouches)) {
          if (t.identifier === touchIdRef.current) {
            touchIdRef.current = null
            setKnob({ x: 0, y: 0 })
            setJoystick(0, 0)
          }
        }
      }}
    >
      <div
        className="absolute left-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-200/50 bg-amber-100/25"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  )
}

/** Lightbox para ampliar qualquer uma das 6 fotos da mesa */
function LightboxModal() {
  const slotId = useStore((s) => s.lightboxSlotId)
  const photos = useStore((s) => s.photos)
  const closeLightbox = useStore((s) => s.closeLightbox)

  useEffect(() => {
    if (!slotId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [slotId, closeLightbox])

  if (!slotId) return null
  const slot = photos[slotId]
  if (!slot) return null
  const src = slot.dataUrl || getPlaceholderArtworkDataUrl(slot.placeholderTheme)

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-4 backdrop-blur-md"
      onClick={closeLightbox}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-2xl overflow-auto rounded border border-amber-200/20 bg-[#121614] p-5 text-stone-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-4">
          <span className="text-xs uppercase tracking-[0.2em] text-amber-200/75">{slot.label}</span>
          <button
            type="button"
            onClick={closeLightbox}
            className="cursor-pointer rounded border border-stone-600/60 px-3 py-1 text-xs uppercase tracking-widest text-stone-300 hover:border-amber-200/60 hover:text-amber-100"
          >
            Fechar
          </button>
        </div>
        <div className="flex justify-center bg-black/40 p-2">
          <img
            src={src}
            alt={slot.caption}
            className="max-h-[66vh] max-w-full object-contain shadow-lg"
          />
        </div>
        {slot.caption && (
          <p className="mt-4 text-center text-sm italic leading-relaxed text-stone-300">
            {slot.caption}
          </p>
        )}
      </div>
    </div>
  )
}

/** Modal do dono: "Colocar minhas fotos" com upload, troca, remoção e edição de legenda (IndexedDB) */
function OwnerPhotosModal() {
  const open = useStore((s) => s.ownerModalOpen)
  const setOpen = useStore((s) => s.setOwnerModalOpen)
  const photos = useStore((s) => s.photos)
  const updatePhoto = useStore((s) => s.updatePhoto)
  const clearPhoto = useStore((s) => s.clearPhoto)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, setOpen])

  if (!open) return null

  const handleFile = async (slotId: string, file: File | undefined) => {
    if (!file) return
    setBusyId(slotId)
    setErrorMsg(null)
    try {
      const dataUrl = await readAndResizeImageFile(file)
      const current = photos[slotId]
      await updatePhoto(slotId, dataUrl, current?.caption ?? '')
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Erro ao processar imagem.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={() => setOpen(false)}
    >
      <div
        className="max-h-[88vh] w-full max-w-4xl overflow-y-auto rounded border border-amber-200/20 bg-[#121715] p-6 text-stone-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-stone-800 pb-3">
          <div>
            <h2 className="text-lg tracking-wide text-amber-100">Colocar minhas fotos na mesa</h2>
            <p className="text-xs text-stone-400">
              As imagens e legendas são salvas localmente no seu navegador (IndexedDB) e aparecem imediatamente sobre a mesa.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="cursor-pointer rounded border border-stone-600 px-3 py-1.5 text-xs uppercase tracking-widest text-stone-200 hover:border-amber-200/60"
          >
            Concluir
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 rounded border border-red-800/70 bg-red-950/60 px-3 py-2 text-xs text-red-200">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DEFAULT_PHOTO_SLOTS.map((def) => {
            const slot = photos[def.id] ?? def
            const preview = slot.dataUrl || getPlaceholderArtworkDataUrl(slot.placeholderTheme)
            const isCustom = Boolean(slot.dataUrl)
            return (
              <div
                key={def.id}
                className="flex flex-col rounded border border-stone-800 bg-stone-950/60 p-3"
              >
                <div className="mb-2 flex items-center justify-between text-xs text-amber-200/80">
                  <span>{slot.label}</span>
                  <span className="text-[10px] uppercase text-stone-500">
                    {isCustom ? 'Personalizada' : 'Modelo'}
                  </span>
                </div>
                <div className="mb-3 flex h-36 items-center justify-center overflow-hidden rounded bg-black/50">
                  <img src={preview} alt={slot.label} className="max-h-full max-w-full object-contain" />
                </div>
                <label className="mb-2 block">
                  <span className="sr-only">Legenda</span>
                  <input
                    type="text"
                    value={slot.caption}
                    onChange={(e) => void updatePhoto(slot.id, slot.dataUrl, e.target.value)}
                    placeholder="Legenda da foto…"
                    className="w-full rounded border border-stone-700 bg-stone-900 px-2.5 py-1.5 text-xs text-stone-200 outline-none focus:border-amber-300/60"
                  />
                </label>
                <div className="mt-auto flex items-center gap-2">
                  <label className="flex-1 cursor-pointer rounded border border-amber-200/40 bg-amber-950/35 px-2.5 py-1.5 text-center text-xs text-amber-100 hover:bg-amber-900/40">
                    {busyId === slot.id ? 'Salvando…' : isCustom ? 'Trocar foto' : 'Enviar foto'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        void handleFile(slot.id, e.target.files?.[0])
                        e.target.value = ''
                      }}
                    />
                  </label>
                  {isCustom && (
                    <button
                      type="button"
                      onClick={() => void clearPhoto(slot.id)}
                      className="cursor-pointer rounded border border-stone-700 px-2.5 py-1.5 text-xs text-stone-400 hover:border-red-500/60 hover:text-red-300"
                    >
                      Remover
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function App() {
  const entered = useStore((s) => s.entered)
  const sceneReady = useStore((s) => s.sceneReady)
  const contextLost = useStore((s) => s.contextLost)
  const rendererTier = useStore((s) => s.rendererTier)
  const webglError = useStore((s) => s.webglError)
  const glbStatus = useStore((s) => s.glbStatus)
  const enterRoom = useStore((s) => s.enterRoom)
  const setContextLost = useStore((s) => s.setContextLost)
  const advanceRendererTier = useStore((s) => s.advanceRendererTier)
  const retryWebGL = useStore((s) => s.retryWebGL)
  const goToPreset = useStore((s) => s.goToPreset)
  const setOwnerModalOpen = useStore((s) => s.setOwnerModalOpen)
  const initPhotos = useStore((s) => s.initPhotos)

  useEffect(() => {
    void initPhotos()
  }, [initPhotos])

  const isMobile = typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)
  const dpr: [number, number] =
    rendererTier >= 2 ? [1, 1] : isMobile ? [1, 1.5] : [1, 1.75]

  const loadingModels =
    glbStatus.chair === 'loading' ||
    glbStatus.desk === 'loading' ||
    glbStatus.rug === 'loading' ||
    glbStatus.daybed === 'loading' ||
    glbStatus.chesterfield === 'loading' ||
    glbStatus.deskItems === 'loading'

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0d1210] text-stone-200">
      {/* CENA 3D — montada em escada de tentativas, sem contexto WebGL sonda */}
      {!webglError && (
        <CanvasErrorBoundary key={rendererTier} onError={(err) => advanceRendererTier(err)}>
          <Canvas
            shadows={rendererTier === 0 ? 'soft' : false}
            dpr={dpr}
            camera={{ fov: 56, near: 0.08, far: 45, position: [0, 1.6, 3.65] }}
            gl={{
              antialias: rendererTier === 0,
              powerPreference: rendererTier === 0 ? 'high-performance' : 'default',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.05,
              outputColorSpace: THREE.SRGBColorSpace,
            }}
            onCreated={({ gl }) => {
              gl.shadowMap.type = THREE.PCFSoftShadowMap
              const canvas = gl.domElement
              // A sala é liberada assim que o contexto real existe (não espera os GLBs)
              useStore.getState().setSceneReady()
              const onLost = (e: Event) => {
                e.preventDefault()
                setContextLost(true)
              }
              const onRestored = () => {
                setContextLost(false)
              }
              canvas.addEventListener('webglcontextlost', onLost, false)
              canvas.addEventListener('webglcontextrestored', onRestored, false)
            }}
          >
            <Iluminacao />
            <Sala />
            <Moveis />
            <ModelosGLB />
            <FotosDaMesa />
            <Jogador />
          </Canvas>
        </CanvasErrorBoundary>
      )}

      {/* TELA DE CARREGAMENTO — garante que nunca haja tela preta */}
      {!sceneReady && !webglError && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-[#0c110f]/95">
          <div className="text-sm uppercase tracking-[0.22em] text-stone-300">
            Preparando a sala…
          </div>
          <div className="h-px w-36 bg-gradient-to-r from-transparent via-amber-400/60 to-transparent" />
        </div>
      )}

      {/* AVISO DE RESTAURAÇÃO DE CONTEXTO WEBGL (nunca erro fatal de primeira) */}
      {contextLost && !webglError && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-black/80 backdrop-blur-sm">
          <div className="text-sm uppercase tracking-[0.18em] text-amber-200">
            Restaurando a sala…
          </div>
          <p className="text-xs text-stone-400">O contexto gráfico está sendo reconectado.</p>
        </div>
      )}

      {/* ERRO REAL DE WEBGL (apenas se todas as tentativas falharem) */}
      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c110f] p-6">
          <div className="max-w-md rounded border border-stone-700 bg-stone-950 p-6 text-center shadow-2xl">
            <h1 className="mb-2 text-lg text-amber-100">
              Não foi possível abrir a cena 3D neste navegador
            </h1>
            <p className="mb-4 text-xs leading-relaxed text-stone-400">
              Verifique se a aceleração por hardware está ativada nas configurações do navegador.
            </p>
            <pre className="mb-4 max-h-28 overflow-auto rounded bg-black/60 p-2.5 text-left text-[11px] text-stone-300 select-text">
              {webglError.name}: {webglError.message}
            </pre>
            <button
              type="button"
              onClick={retryWebGL}
              className="cursor-pointer rounded border border-amber-200/50 bg-amber-950/40 px-4 py-2 text-xs uppercase tracking-widest text-amber-100 hover:bg-amber-900/50"
            >
              Tentar de novo
            </button>
          </div>
        </div>
      )}

      {/* TELA INICIAL CURTA E ELEGANTE EM PORTUGUÊS */}
      {sceneReady && !entered && !webglError && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-gradient-to-b from-black/60 via-black/45 to-black/75 p-6 backdrop-blur-[2px]">
          <div className="max-w-md rounded border border-amber-200/20 bg-[#101614]/88 p-8 text-center shadow-2xl">
            <div className="mb-2 text-[11px] uppercase tracking-[0.28em] text-amber-200/70">
              Visita em Primeira Pessoa
            </div>
            <h1 className="mb-3 text-2xl font-normal tracking-wide text-stone-100">
              O Escritório de Hannibal
            </h1>
            <p className="mb-6 text-sm leading-relaxed text-stone-300/90">
              Caminhe pela biblioteca até a mesa central e clique nas fotografias sobre o tampo para examiná-las em detalhe.
            </p>
            <button
              type="button"
              onClick={enterRoom}
              className="mb-6 cursor-pointer rounded border border-amber-200/50 bg-amber-950/45 px-7 py-2.5 text-xs uppercase tracking-[0.22em] text-amber-100 transition hover:bg-amber-900/55"
            >
              Entrar na sala
            </button>
            <div className="space-y-1 border-t border-stone-800 pt-4 text-[11px] text-stone-400">
              <div>PC: <span className="text-stone-300">WASD / Setas</span> para andar · <span className="text-stone-300">Arraste o mouse</span> para olhar</div>
              <div>Celular: <span className="text-stone-300">Joystick</span> à esquerda · <span className="text-stone-300">Arraste</span> à direita para olhar</div>
            </div>
          </div>
        </div>
      )}

      {/* HUD MÍNIMO DURANTE A EXPLORAÇÃO */}
      {entered && !webglError && (
        <>
          <div className="fixed right-3 top-3 z-20 flex flex-col items-end gap-1.5 md:top-auto md:bottom-5 md:right-5 md:flex-row md:flex-wrap md:justify-end md:gap-2">
            <button
              type="button"
              onClick={() => goToPreset('desk')}
              className="cursor-pointer rounded border border-amber-200/35 bg-[#101614]/82 px-2.5 py-1.5 text-[11px] tracking-wider text-amber-100 backdrop-blur-sm transition hover:border-amber-200/70 hover:bg-[#1a221f] md:px-3.5 md:py-2 md:text-xs"
            >
              Ir até a mesa
            </button>
            <button
              type="button"
              onClick={() => goToPreset('entrance')}
              className="cursor-pointer rounded border border-stone-600/60 bg-[#101614]/82 px-2.5 py-1.5 text-[11px] tracking-wider text-stone-200 backdrop-blur-sm transition hover:border-stone-400 hover:bg-[#1a221f] md:px-3.5 md:py-2 md:text-xs"
            >
              Voltar à entrada
            </button>
            <button
              type="button"
              onClick={() => setOwnerModalOpen(true)}
              className="cursor-pointer rounded border border-stone-600/60 bg-[#101614]/82 px-2.5 py-1.5 text-[11px] tracking-wider text-stone-200 backdrop-blur-sm transition hover:border-amber-200/60 hover:text-amber-100 md:px-3.5 md:py-2 md:text-xs"
            >
              Colocar minhas fotos
            </button>
          </div>

          {loadingModels && (
            <div className="pointer-events-none fixed left-5 top-5 z-20 rounded border border-stone-700/60 bg-[#101614]/75 px-3 py-1.5 text-[11px] tracking-wider text-stone-400 backdrop-blur-sm">
              Carregando detalhes dos móveis…
            </div>
          )}

          <JoystickMobile />
        </>
      )}

      <LightboxModal />
      <OwnerPhotosModal />
    </div>
  )
}

export default App
