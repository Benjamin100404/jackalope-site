import { Component, type ReactNode, useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { useStore } from '../store'

/** ErrorBoundary para proteger ContactShadows contra falhas de driver */
class ShadowBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed) return null
    return this.props.children
  }
}

export function Iluminacao() {
  const { gl, scene } = useThree()
  const shadowRevision = useStore((s) => s.shadowRevision)
  const rendererTier = useStore((s) => s.rendererTier)
  const enableShadows = rendererTier === 0

  // Environment Map via PMREMGenerator + RoomEnvironment (100% local, protegido por try/catch)
  useEffect(() => {
    if (rendererTier !== 0) return
    let pmrem: THREE.PMREMGenerator | null = null
    let envRT: THREE.WebGLRenderTarget | null = null
    let roomEnv: THREE.Scene | null = null
    try {
      pmrem = new THREE.PMREMGenerator(gl)
      pmrem.compileEquirectangularShader()
      roomEnv = new RoomEnvironment()
      envRT = pmrem.fromScene(roomEnv, 0.04)
      scene.environment = envRT.texture
      scene.environmentIntensity = 0.28
    } catch {
      // Fallback silencioso: iluminação direta/hemisférica continua operando normalmente
    }
    return () => {
      if (scene.environment === envRT?.texture) {
        scene.environment = null
      }
      envRT?.dispose()
      pmrem?.dispose()
      roomEnv?.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh
          m.geometry?.dispose()
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose())
          else m.material?.dispose()
        }
      })
    }
  }, [gl, scene, rendererTier])

  // Sombras suaves estáticas (PCFSoftShadowMap): atualiza no boot e quando os GLBs carregam
  useEffect(() => {
    if (!enableShadows) return
    gl.shadowMap.type = THREE.PCFSoftShadowMap
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
  }, [gl, enableShadows, shadowRevision])

  return (
    <>
      <color attach="background" args={['#141c1a']} />
      <fog attach="fog" args={['#141d1b', 14, 30]} />

      {/* Ambiente geral frio e suave (atmosfera sombria e elegante sem deixar móveis pretos) */}
      <hemisphereLight args={['#728e9e', '#201812', 0.42]} />
      <ambientLight color="#3a4c4a" intensity={0.12} />

      {/* Luz indireta suave voltada para o teto e mezanino (elimina preto absoluto no topo) */}
      <pointLight position={[0, 5.1, -0.5]} color="#5c7470" intensity={0.95} distance={13} decay={1.6} />

      {/* FOCO QUENTE (~2800K) SOB A CÚPULA DA LUMINÁRIA DA MESA (poça âmbar no livro aberto e tampo) */}
      <spotLight
        position={[-0.62, 1.24, -1.35]}
        target-position={[0.04, 0.76, -1.52]}
        angle={0.85}
        penumbra={0.88}
        intensity={7.5}
        distance={5.8}
        decay={1.7}
        color="#ffae4d"
        castShadow={enableShadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <pointLight
        position={[-0.58, 1.16, -1.35]}
        color="#ffa842"
        intensity={3.0}
        distance={3.6}
        decay={2.0}
      />

      {/* Luz natural fria de baixa intensidade vinda das duas janelas altas */}
      <directionalLight
        position={[0.2, 4.8, 5.2]}
        intensity={0.72}
        color="#a8c6d8"
        castShadow={enableShadows}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-6.5}
        shadow-camera-right={6.5}
        shadow-camera-top={6.5}
        shadow-camera-bottom={-6.5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />

      {/* Dois feixes frios suaves entrando pelas janelas */}
      <spotLight
        position={[-1.65, 4.2, 5.05]}
        target-position={[-1.0, 0.2, 0.2]}
        angle={0.95}
        penumbra={0.92}
        intensity={1.55}
        distance={15}
        decay={1.4}
        color="#b8d4e6"
      />
      <spotLight
        position={[1.65, 4.2, 5.05]}
        target-position={[1.0, 0.2, 0.2]}
        angle={0.95}
        penumbra={0.92}
        intensity={1.55}
        distance={15}
        decay={1.4}
        color="#b8d4e6"
      />

      {/* Preenchimento frio suave próximo às janelas e divã */}
      <pointLight position={[0, 3.2, 4.2]} color="#9ebcd0" intensity={0.78} distance={10} decay={1.7} />

      {/* Poças quentes sutis ao fundo (lareira, canto direito e mesa de desenho) */}
      <pointLight position={[-1.4, 1.5, -4.6]} color="#f0a85b" intensity={0.95} distance={6.0} decay={1.9} />
      <pointLight position={[3.6, 1.5, -4.2]} color="#e8ad66" intensity={0.85} distance={5.8} decay={1.9} />
      <pointLight position={[-2.9, 1.8, -2.35]} color="#eab87a" intensity={0.85} distance={5.2} decay={1.9} />

      {/* Preenchimento suave no corredor central e nas Chesterfields (couro conhaque rico e legível) */}
      <pointLight position={[0, 2.5, 1.15]} color="#bfa990" intensity={0.62} distance={8.5} decay={1.8} />
      <pointLight position={[-1.45, 1.65, 1.35]} color="#e6ba88" intensity={0.68} distance={4.0} decay={1.9} />
      <pointLight position={[1.45, 1.65, 1.35]} color="#e6ba88" intensity={0.68} distance={4.0} decay={1.9} />
      {/* Luz rasante na parede bordô direita */}
      <pointLight position={[3.4, 2.6, 1.0]} color="#c47c5e" intensity={0.68} distance={4.5} decay={1.9} />

      {/* Sombras de contato estáticas (frames=1 -> zero custo por frame) na base dos móveis, tapete e colunas */}
      {enableShadows && (
        <ShadowBoundary>
          <ContactShadows
            position={[0, 0.008, -0.4]}
            opacity={0.44}
            scale={11.5}
            blur={2.1}
            far={2.2}
            resolution={256}
            frames={1}
            color="#070a09"
          />
        </ShadowBoundary>
      )}
    </>
  )
}
