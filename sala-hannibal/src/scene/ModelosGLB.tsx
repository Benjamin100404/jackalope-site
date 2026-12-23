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

/** Reserva procedural discreta da Chesterfield enquanto poltrona_chesterfield_v2.glb carrega */
function ReservaChesterfield({
  position,
  rotationY,
}: {
  position: [number, number, number]
  rotationY: number
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.34, 0]}>
        <boxGeometry args={[1.1, 0.42, 0.9]} />
        <meshStandardMaterial color="#7a3b20" roughness={0.48} />
      </mesh>
      <mesh position={[0, 0.62, -0.32]}>
        <boxGeometry args={[1.1, 0.44, 0.24]} />
        <meshStandardMaterial color="#7a3b20" roughness={0.48} />
      </mesh>
    </group>
  )
}

/** Poltronas Chesterfield originais (poltrona_chesterfield_v2.glb) — 1 único carregamento compartilhado */
function PoltronasChesterfieldGLB({
  leftPos,
  rightPos,
}: {
  leftPos: [number, number, number]
  rightPos: [number, number, number]
}) {
  const { scene } = useGLTF(import.meta.env.BASE_URL + 'models/poltrona_chesterfield_v2.glb')
  const setGlbStatus = useStore((s) => s.setGlbStatus)

  const [leftChair, rightChair] = useMemo(() => {
    const prep = () => {
      const copy = scene.clone(true)
      copy.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh
          mesh.castShadow = true
          mesh.receiveShadow = true
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
          mats.forEach((m) => {
            if (!m) return
            const std = m as THREE.MeshStandardMaterial
            if (std.isMeshStandardMaterial) {
              // Garante leitura nítida dos gomos de couro e brilho suave do latão no ambiente escuro
              std.envMapIntensity = Math.max(std.envMapIntensity ?? 1, 1.15)
              std.needsUpdate = true
            }
          })
        }
      })
      return copy
    }
    return [prep(), prep()]
  }, [scene])

  useEffect(() => {
    setGlbStatus('chesterfield', 'loaded')
  }, [setGlbStatus])

  return (
    <group>
      <primitive object={leftChair} position={leftPos} rotation={[0, Math.PI / 2 - 0.1, 0]} />
      <primitive object={rightChair} position={rightPos} rotation={[0, -Math.PI / 2 + 0.1, 0]} />
    </group>
  )
}

/** Objetos de mesa reais (itens_da_mesa.glb: luminária de latão, relógio, tinteiro + bandeja, livro aberto, caneta e pilhas de livros) */
function ItensDaMesaGLB() {
  const { scene } = useGLTF(import.meta.env.BASE_URL + 'models/itens_da_mesa.glb')
  const setGlbStatus = useStore((s) => s.setGlbStatus)

  const cloned = useMemo(() => {
    const copy = scene.clone(true)
    copy.traverse((obj) => {
      const objName = (obj.name || '').toLowerCase()
      if (objName.startsWith('tinteiro') || objName.startsWith('bandeja')) {
        // Blocos pretos (tinteiro duplo e bandeja) removidos a pedido do usuário
        obj.visible = false
        return
      }
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh
        const parentName = (mesh.parent?.name || '').toLowerCase()
        if (parentName.startsWith('tinteiro') || parentName.startsWith('bandeja')) {
          mesh.visible = false
          return
        }
        mesh.castShadow = true
        mesh.receiveShadow = true
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        mats.forEach((m) => {
          if (!m) return
          const std = m as THREE.MeshStandardMaterial
          if (!std.isMeshStandardMaterial) return
          const name = (std.name || '').toLowerCase()
          if (name.includes('latao')) {
            // Latão envelhecido/escovado mais natural, sem dourado saturado
            std.metalness = 0.82
            std.roughness = 0.34
            std.envMapIntensity = 1.15
            std.color.multiplyScalar(0.88)
            std.needsUpdate = true
          } else if (name.includes('pedra_preta')) {
            std.color.set('#151618')
            std.roughness = 0.48
            std.metalness = 0.08
            std.envMapIntensity = 0.45
            std.needsUpdate = true
          }
        })
      }
    })
    return copy
  }, [scene])

  useEffect(() => {
    setGlbStatus('deskItems', 'loaded')
  }, [setGlbStatus])

  // minY do GLB é 0.78 -> deslocamento -0.019 apoia exatamente sobre o tampo de mesa_vintage.glb (Y = 0.761)
  return <primitive object={cloned} position={[0, -0.019, -1.35]} rotation={[0, 0, 0]} />
}

/** Piso de tábuas de madeira envelhecida (piso-hannibal.glb, topo exatamente em Y = 0.0) */
function PisoGLB() {
  const { scene } = useGLTF(import.meta.env.BASE_URL + 'models/piso-hannibal.glb')
  const setGlbStatus = useStore((s) => s.setGlbStatus)

  const cloned = useMemo(() => {
    const copy = scene.clone(true)
    copy.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh
        mesh.receiveShadow = true
        mesh.castShadow = false
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        mats.forEach((m) => {
          if (!m) return
          const std = m as THREE.MeshStandardMaterial
          if (!std.isMeshStandardMaterial) return
          // Madeira acinzentada/marrom-frio envelhecida com reflexo acetinado discreto
          std.color.set('#786f65')
          std.roughness = 0.5
          std.metalness = 0.04
          std.envMapIntensity = 0.65
          if (std.map) {
            std.map.anisotropy = 8
            std.bumpMap = std.map
            std.bumpScale = 0.012
          }
          std.needsUpdate = true
        })
      }
    })
    return copy
  }, [scene])

  useEffect(() => {
    setGlbStatus('floor', 'loaded')
  }, [setGlbStatus])

  // Tamanho original: 12.0 x 9.0 m -> escala Z = 1.24 cobre toda a sala (10.4 x 10.8 m) com topo em Y = 0.0
  return <primitive object={cloned} position={[0, 0, 0]} scale={[1, 1, 1.24]} />
}

export function ModelosGLB() {
  const setGlbStatus = useStore((s) => s.setGlbStatus)
  const base = import.meta.env.BASE_URL + 'models/'

  const leftChairPos: [number, number, number] = [-2.12, 0, 1.05]
  const rightChairPos: [number, number, number] = [2.12, 0, 1.05]
  const leftTablePos: [number, number, number] = [-2.12, 0, 2.04]
  const rightTablePos: [number, number, number] = [2.12, 0, 2.04]

  return (
    <group>
      {/* Piso de tábuas de madeira envelhecida (piso-hannibal.glb) */}
      <GlbErrorBoundary
        fallback={null}
        onError={() => setGlbStatus('floor', 'error')}
      >
        <Suspense fallback={null}>
          <PisoGLB />
        </Suspense>
      </GlbErrorBoundary>

      {/* Duas poltronas Chesterfield de couro conhaque frente a frente (poltrona_chesterfield_v2.glb) */}
      <GlbErrorBoundary
        fallback={
          <>
            <ReservaChesterfield position={leftChairPos} rotationY={Math.PI / 2 - 0.1} />
            <ReservaChesterfield position={rightChairPos} rotationY={-Math.PI / 2 + 0.1} />
          </>
        }
        onError={() => setGlbStatus('chesterfield', 'error')}
      >
        <Suspense
          fallback={
            <>
              <ReservaChesterfield position={leftChairPos} rotationY={Math.PI / 2 - 0.1} />
              <ReservaChesterfield position={rightChairPos} rotationY={-Math.PI / 2 + 0.1} />
            </>
          }
        >
          <PoltronasChesterfieldGLB leftPos={leftChairPos} rightPos={rightChairPos} />
        </Suspense>
      </GlbErrorBoundary>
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

      {/* Objetos sobre a mesa (itens_da_mesa.glb, sem ovo duplicado) */}
      <GlbErrorBoundary
        fallback={null}
        onError={() => setGlbStatus('deskItems', 'error')}
      >
        <Suspense fallback={null}>
          <ItensDaMesaGLB />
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
