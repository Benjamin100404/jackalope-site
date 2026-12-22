import { Component, type ReactNode, Suspense, useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { useStore, type GlbStatus } from '../store'
import { getPersianRugTexture, getWoodTexture } from '../textures'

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

/** Reserva procedural simples da poltrona de trás da mesa */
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

/** Reserva procedural simples da mesa principal enquanto mesa_vintage.glb carrega */
function ReservaMesaPrincipal() {
  const mahogany = useMemo(() => getWoodTexture('mahogany'), [])
  return (
    <group position={[0, 0, -1.35]}>
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 0.08, 1.1]} />
        <meshStandardMaterial map={mahogany} roughness={0.45} />
      </mesh>
      {[-0.84, 0.84].map((px, i) => (
        <mesh key={i} position={[px, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.56, 0.96]} />
          <meshStandardMaterial map={mahogany} roughness={0.5} />
        </mesh>
      ))}
    </group>
  )
}

/** Reserva procedural do divã azul-marinho sob as janelas enquanto diva_azul.glb carrega */
function ReservaDivaAzul() {
  return (
    <group position={[0, 0, 4.72]}>
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.88, 0.26, 0.85]} />
        <meshStandardMaterial color="#18273c" roughness={0.88} />
      </mesh>
      <mesh position={[-0.78, 0.48, 0]}>
        <boxGeometry args={[0.26, 0.22, 0.82]} />
        <meshStandardMaterial color="#162336" roughness={0.88} />
      </mesh>
    </group>
  )
}

/** Reserva procedural do tapete persa enquanto tapete.glb carrega */
function ReservaTapete() {
  const rugTex = useMemo(() => getPersianRugTexture(), [])
  return (
    <mesh position={[0, 0.004, -0.75]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[4.6, 3.6]} />
      <meshStandardMaterial map={rugTex} roughness={0.94} />
    </mesh>
  )
}

/** Reserva procedural simples de uma mesinha de vidro/cromo */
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

/** Componente genérico para modelos GLB sólidos com sombras configuradas */
function ModeloSolidoGLB({
  url,
  position,
  rotation = [0, 0, 0],
  scale = [1, 1, 1],
  statusKey,
  castShadow = true,
}: {
  url: string
  position: [number, number, number]
  rotation?: [number, number, number]
  scale?: [number, number, number]
  statusKey: keyof GlbStatus
  castShadow?: boolean
}) {
  const { scene } = useGLTF(url)
  const setGlbStatus = useStore((s) => s.setGlbStatus)

  const cloned = useMemo(() => {
    const copy = scene.clone(true)
    copy.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh
        mesh.castShadow = castShadow
        mesh.receiveShadow = true
      }
    })
    return copy
  }, [scene, castShadow])

  useEffect(() => {
    setGlbStatus(statusKey, 'loaded')
  }, [setGlbStatus, statusKey])

  return <primitive object={cloned} position={position} rotation={rotation} scale={scale} />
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
  const base = import.meta.env.BASE_URL + 'models/'

  const leftTablePos: [number, number, number] = [-2.05, 0, 1.98]
  const rightTablePos: [number, number, number] = [2.05, 0, 1.98]

  return (
    <group>
      {/* Tapete persa original (tapete.glb, 3,6 x 2,7 m escalado para cobrir mesa + poltronas) */}
      <GlbErrorBoundary
        fallback={<ReservaTapete />}
        onError={() => setGlbStatus('rug', 'error')}
      >
        <Suspense fallback={<ReservaTapete />}>
          <ModeloSolidoGLB
            url={base + 'tapete.glb'}
            position={[0, 0.002, -0.75]}
            scale={[1.28, 1, 1.32]}
            statusKey="rug"
            castShadow={false}
          />
        </Suspense>
      </GlbErrorBoundary>

      {/* Mesa principal original (mesa_vintage.glb, tampo em Y = 0,761 m, gavetas voltadas para a poltrona) */}
      <GlbErrorBoundary
        fallback={<ReservaMesaPrincipal />}
        onError={() => setGlbStatus('desk', 'error')}
      >
        <Suspense fallback={<ReservaMesaPrincipal />}>
          <ModeloSolidoGLB
            url={base + 'mesa_vintage.glb'}
            position={[0, 0, -1.35]}
            rotation={[0, Math.PI, 0]}
            statusKey="desk"
          />
        </Suspense>
      </GlbErrorBoundary>

      {/* Poltrona principal atrás da mesa (cadeira_mesa.glb, sem decimação) */}
      <GlbErrorBoundary
        fallback={<ReservaPoltronaMesa />}
        onError={() => setGlbStatus('chair', 'error')}
      >
        <Suspense fallback={<ReservaPoltronaMesa />}>
          <ModeloSolidoGLB
            url={base + 'cadeira_mesa.glb'}
            position={[0, 0, -2.18]}
            statusKey="chair"
          />
        </Suspense>
      </GlbErrorBoundary>

      {/* Divã azul-marinho sob as janelas listradas (diva_azul.glb) */}
      <GlbErrorBoundary
        fallback={<ReservaDivaAzul />}
        onError={() => setGlbStatus('daybed', 'error')}
      >
        <Suspense fallback={<ReservaDivaAzul />}>
          <ModeloSolidoGLB
            url={base + 'diva_azul.glb'}
            position={[0, 0, 4.72]}
            rotation={[0, Math.PI, 0]}
            statusKey="daybed"
          />
        </Suspense>
      </GlbErrorBoundary>

      {/* Mesinha esquerda: caixa de lenços */}
      <GlbErrorBoundary
        fallback={<ReservaMesinha position={leftTablePos} />}
        onError={() => setGlbStatus('leftTable', 'error')}
      >
        <Suspense fallback={<ReservaMesinha position={leftTablePos} />}>
          <MesinhaGLB
            url={base + 'mesinha_caixa_lencos.glb'}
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
            url={base + 'mesinha_livro.glb'}
            position={rightTablePos}
            rotationY={Math.PI}
            statusKey="rightTable"
          />
        </Suspense>
      </GlbErrorBoundary>
    </group>
  )
}
