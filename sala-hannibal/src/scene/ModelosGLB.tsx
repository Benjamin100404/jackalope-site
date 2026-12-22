import { Component, type ReactNode, Suspense, useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { useStore } from '../store'

/** ErrorBoundary isolado por modelo GLB: falha de um arquivo nunca derruba a sala */
class GlbErrorBoundary extends Component<
  { fallback: ReactNode; onError?: () => void; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  componentDidCatch() {
    this.props.onError?.()
  }
  render() {
    if (this.state.hasError) return this.props.fallback
    return this.props.children
  }
}

/** Reserva procedural simples da poltrona de trás da mesa enquanto cadeira_mesa.glb carrega */
function ReservaPoltronaMesa() {
  return (
    <group position={[0, 0, -2.18]}>
      <mesh position={[0, 0.48, 0]}>
        <boxGeometry args={[0.68, 0.14, 0.62]} />
        <meshStandardMaterial color="#4a2819" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.88, -0.26]}>
        <boxGeometry args={[0.66, 0.72, 0.14]} />
        <meshStandardMaterial color="#4a2819" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.42, 10]} />
        <meshStandardMaterial color="#9aa0a4" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.32, 0.34, 0.06, 12]} />
        <meshStandardMaterial color="#2a2b2d" roughness={0.5} />
      </mesh>
    </group>
  )
}

/** Reserva procedural simples de uma mesinha de vidro/cromo enquanto o GLB carrega */
function ReservaMesinha({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.62, 0]}>
        <cylinderGeometry args={[0.27, 0.27, 0.02, 20]} />
        <meshStandardMaterial color="#a4b8b5" transparent opacity={0.35} roughness={0.15} />
      </mesh>
      <mesh position={[0, 0.31, -0.22]}>
        <cylinderGeometry args={[0.016, 0.016, 0.62, 10]} />
        <meshStandardMaterial color="#c4c8cc" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.24, 0.015, 8, 24]} />
        <meshStandardMaterial color="#c4c8cc" metalness={0.85} roughness={0.2} />
      </mesh>
    </group>
  )
}

/**
 * Poltrona original cadeira_mesa.glb (8,9 MB, 362.652 triângulos, 123 meshes).
 * Geometria, materiais e texturas mantidos 100% fiéis — sem decimação.
 */
function CadeiraMesaGLB() {
  const { scene } = useGLTF(import.meta.env.BASE_URL + 'models/cadeira_mesa.glb')
  const setGlbStatus = useStore((s) => s.setGlbStatus)

  const cloned = useMemo(() => {
    const copy = scene.clone(true)
    copy.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh
        mesh.castShadow = true
        mesh.receiveShadow = true
      }
    })
    return copy
  }, [scene])

  useEffect(() => {
    setGlbStatus('chair', 'loaded')
  }, [setGlbStatus])

  // Atrás da mesa principal, centrada sobre o tapete, de frente para quem entra (+Z)
  return <primitive object={cloned} position={[0, 0, -2.18]} rotation={[0, 0, 0]} />
}

/** Mesinha lateral GLB com tratamento cuidadoso de vidro transparente */
function MesinhaGLB({
  url,
  position,
  rotationY,
  statusKey,
}: {
  url: string
  position: [number, number, number]
  rotationY: number
  statusKey: 'leftTable' | 'rightTable'
}) {
  const { scene } = useGLTF(url)
  const setGlbStatus = useStore((s) => s.setGlbStatus)

  const cloned = useMemo(() => {
    const copy = scene.clone(true)
    copy.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        mats.forEach((m) => {
          if (!m) return
          const name = (m.name || '').toLowerCase()
          if (name.includes('vidro') || name.includes('glass')) {
            // Vidro transparente real sem escurecer a cena e sem artefatos de depthWrite
            const mat = m as THREE.MeshPhysicalMaterial
            mat.transparent = true
            mat.opacity = 0.28
            mat.roughness = 0.08
            mat.metalness = 0.05
            mat.depthWrite = false
            mat.side = THREE.DoubleSide
            mat.needsUpdate = true
            mesh.renderOrder = 2
            mesh.castShadow = false
          } else {
            mesh.castShadow = true
            mesh.receiveShadow = true
          }
        })
      }
    })
    return copy
  }, [scene])

  useEffect(() => {
    setGlbStatus(statusKey, 'loaded')
  }, [setGlbStatus, statusKey])

  return <primitive object={cloned} position={position} rotation={[0, rotationY, 0]} />
}

export function ModelosGLB() {
  const setGlbStatus = useStore((s) => s.setGlbStatus)

  // Posições das mesinhas ao lado de cada Chesterfield:
  // Haste cromada para trás, abertura da base em C voltada para a poltrona
  const leftTablePos: [number, number, number] = [-2.05, 0, 1.98]
  const rightTablePos: [number, number, number] = [2.05, 0, 1.98]

  return (
    <group>
      {/* Poltrona principal atrás da mesa (carrega em segundo plano) */}
      <GlbErrorBoundary
        fallback={<ReservaPoltronaMesa />}
        onError={() => setGlbStatus('chair', 'error')}
      >
        <Suspense fallback={<ReservaPoltronaMesa />}>
          <CadeiraMesaGLB />
        </Suspense>
      </GlbErrorBoundary>

      {/* Mesinha esquerda: caixa de lenços */}
      <GlbErrorBoundary
        fallback={<ReservaMesinha position={leftTablePos} />}
        onError={() => setGlbStatus('leftTable', 'error')}
      >
        <Suspense fallback={<ReservaMesinha position={leftTablePos} />}>
          <MesinhaGLB
            url={import.meta.env.BASE_URL + "models/mesinha_caixa_lencos.glb"}
            position={leftTablePos}
            rotationY={Math.PI}
            statusKey="leftTable"
          />
        </Suspense>
      </GlbErrorBoundary>

      {/* Mesinha direita: livro preto */}
      <GlbErrorBoundary
        fallback={<ReservaMesinha position={rightTablePos} />}
        onError={() => setGlbStatus('rightTable', 'error')}
      >
        <Suspense fallback={<ReservaMesinha position={rightTablePos} />}>
          <MesinhaGLB
            url={import.meta.env.BASE_URL + "models/mesinha_livro.glb"}
            position={rightTablePos}
            rotationY={Math.PI}
            statusKey="rightTable"
          />
        </Suspense>
      </GlbErrorBoundary>
    </group>
  )
}
