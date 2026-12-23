import { useEffect, useState } from 'react'
import * as THREE from 'three'
import { useStore } from '../store'
import { getPlaceholderArtworkDataUrl } from '../textures'
import type { PhotoSlotData } from '../photoStore'

interface SlotPlacement {
  id: string
  position: [number, number, number]
  rotation: [number, number, number]
  size: [number, number]
}

// 6 espaços sobre a mesa principal (mesa_vintage.glb, tampo em Y = 0.761, centro Z = -1.35):
// 2 emoldurados em pé + 4 impressões/fotos deitadas nas áreas livres da frente, sem tocar os itens 3D
const PLACEMENTS: SlotPlacement[] = [
  // 2 emoldurados em pé nas pontas frontais (voltados para quem se aproxima da mesa)
  { id: 'foto-1', position: [-0.88, 0.762, -0.92], rotation: [0, 0.36, 0], size: [0.18, 0.23] },
  { id: 'foto-2', position: [0.90, 0.762, -0.92], rotation: [0, -0.36, 0], size: [0.18, 0.23] },
  // 4 impressões deitadas sobre o tampo
  { id: 'foto-3', position: [-0.56, 0.764, -0.90], rotation: [-Math.PI / 2, 0, 0.08], size: [0.18, 0.23] },
  { id: 'foto-4', position: [-0.14, 0.764, -0.96], rotation: [-Math.PI / 2, 0, -0.05], size: [0.20, 0.25] },
  { id: 'foto-5', position: [0.13, 0.764, -0.96], rotation: [-Math.PI / 2, 0, 0.05], size: [0.20, 0.25] },
  { id: 'foto-6', position: [0.46, 0.764, -0.89], rotation: [-Math.PI / 2, 0, -0.09], size: [0.18, 0.22] },
]

function useSlotTexture(slot: PhotoSlotData): THREE.Texture | null {
  const [tex, setTex] = useState<THREE.Texture | null>(null)
  const src = slot.dataUrl || getPlaceholderArtworkDataUrl(slot.placeholderTheme)

  useEffect(() => {
    let active = true
    const loader = new THREE.TextureLoader()
    loader.load(src, (loaded) => {
      if (!active) {
        loaded.dispose()
        return
      }
      loaded.colorSpace = THREE.SRGBColorSpace
      loaded.anisotropy = 4
      setTex((prev) => {
        prev?.dispose()
        return loaded
      })
    })
    return () => {
      active = false
    }
  }, [src])

  return tex
}

function EspacoFoto({ placement, slot }: { placement: SlotPlacement; slot: PhotoSlotData }) {
  const openLightbox = useStore((s) => s.openLightbox)
  const [hovered, setHovered] = useState(false)
  const tex = useSlotTexture(slot)
  const [w, h] = placement.size

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered])

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation()
    openLightbox(slot.id)
  }

  if (slot.kind === 'framed') {
    return (
      <group
        position={placement.position}
        rotation={placement.rotation}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
      >
        {/* Porta-retrato em pé levemente inclinado para trás */}
        <group position={[0, h / 2 + 0.012, 0]} rotation={[-0.18, 0, 0]}>
          {/* Moldura de madeira escura com filete dourado */}
          <mesh castShadow>
            <boxGeometry args={[w + 0.036, h + 0.036, 0.022]} />
            <meshStandardMaterial
              color={hovered ? '#574126' : '#241812'}
              roughness={0.5}
              metalness={0.25}
            />
          </mesh>
          {/* Filete dourado interno */}
          <mesh position={[0, 0, 0.0115]}>
            <planeGeometry args={[w + 0.014, h + 0.014]} />
            <meshStandardMaterial color="#b9954c" metalness={0.75} roughness={0.3} />
          </mesh>
          {/* Imagem */}
          <mesh position={[0, 0, 0.013]}>
            <planeGeometry args={[w, h]} />
            <meshStandardMaterial
              key={tex ? tex.uuid : 'sem-textura'}
              map={tex ?? undefined}
              color={tex ? '#ffffff' : '#c9bc9c'}
              emissive={hovered ? '#403420' : '#000000'}
              emissiveIntensity={hovered ? 0.35 : 0}
              roughness={0.45}
            />
          </mesh>
        </group>
        {/* Apoio traseiro do porta-retrato */}
        <mesh position={[0, h * 0.32, -0.065]} rotation={[0.38, 0, 0]}>
          <boxGeometry args={[0.04, h * 0.65, 0.01]} />
          <meshStandardMaterial color="#1d1410" roughness={0.7} />
        </mesh>
      </group>
    )
  }

  // Impressão / foto deitada sobre a mesa
  return (
    <group
      position={placement.position}
      rotation={placement.rotation}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Borda de papel fotográfico/gravura */}
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[w + 0.022, h + 0.022]} />
        <meshStandardMaterial color={hovered ? '#ebe2cb' : '#d5cab0'} roughness={0.85} />
      </mesh>
      {/* Imagem */}
      <mesh position={[0, 0, 0.002]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial
          key={tex ? tex.uuid : 'sem-textura'}
          map={tex ?? undefined}
          color={tex ? '#ffffff' : '#c9bc9c'}
          emissive={hovered ? '#3d3222' : '#000000'}
          emissiveIntensity={hovered ? 0.35 : 0}
          roughness={0.55}
        />
      </mesh>
    </group>
  )
}

export function FotosDaMesa() {
  const photos = useStore((s) => s.photos)
  return (
    <group>
      {PLACEMENTS.map((p) => {
        const slot = photos[p.id]
        // Não exibe as folhas/molduras de exemplo sobre a mesa — só aparece se o dono enviar uma foto real
        if (!slot || !slot.dataUrl) return null
        return <EspacoFoto key={p.id} placement={p} slot={slot} />
      })}
    </group>
  )
}
