import { Component, type ReactNode, Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { useStore } from '../store'

/** ErrorBoundary para proteger PMREM/Environment contra falhas de driver */
class EnvErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed) return null
    return this.props.children
  }
}

/** Poeira flutuante muito leve no ar (1 único Points draw call) */
function PoeiraAmbiente() {
  const ref = useRef<THREE.Points>(null)
  const positions = useMemo(() => {
    const count = 90
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 8.5
      arr[i * 3 + 1] = 0.6 + Math.random() * 4.4
      arr[i * 3 + 2] = (Math.random() - 0.5) * 8.8
    }
    return arr
  }, [])

  useFrame(({ clock }) => {
    if (!ref.current) return
    ref.current.rotation.y = clock.elapsedTime * 0.008
    ref.current.position.y = Math.sin(clock.elapsedTime * 0.25) * 0.06
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#d8cca8"
        size={0.025}
        transparent
        opacity={0.28}
        depthWrite={false}
      />
    </points>
  )
}

export function Iluminacao() {
  const { gl } = useThree()
  const shadowRevision = useStore((s) => s.shadowRevision)
  const rendererTier = useStore((s) => s.rendererTier)
  const enableShadows = rendererTier === 0

  // Sombras estáticas: atualiza uma vez no boot e quando GLBs terminam de carregar
  useEffect(() => {
    if (!enableShadows) return
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
  }, [gl, enableShadows, shadowRevision])

  return (
    <>
      <color attach="background" args={['#0d1311']} />
      <fog attach="fog" args={['#0e1513', 9.5, 22]} />

      {/* Penumbra geral fria esverdeada, um pouco mais legível que os renders */}
      <hemisphereLight args={['#6e837c', '#26201a', 0.65]} />
      <ambientLight color="#384742" intensity={0.32} />

      {/* Luz quente da luminária de latão sobre a mesa (principal foco de leitura das fotos) */}
      <spotLight
        position={[-0.45, 1.55, -1.3]}
        target-position={[0.05, 0.78, -1.32]}
        angle={0.95}
        penumbra={0.85}
        intensity={4.2}
        distance={7.5}
        decay={1.6}
        color="#ffcf8c"
        castShadow={enableShadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0005}
      />
      <pointLight
        position={[0.0, 1.45, -1.35]}
        color="#ffca84"
        intensity={1.55}
        distance={5.5}
        decay={1.7}
      />

      {/* Luz fria difusa entrando pelas duas janelas com cortinas listradas */}
      <directionalLight
        position={[0.2, 4.6, 5.1]}
        intensity={0.72}
        color="#9db4bc"
        castShadow={enableShadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0006}
      />

      {/* Poças quentes de abajures ao fundo e na mesa de desenho */}
      <pointLight position={[-1.4, 1.5, -4.6]} color="#f5b873" intensity={1.1} distance={6.5} decay={1.8} />
      <pointLight position={[3.6, 1.5, -4.2]} color="#f2be7a" intensity={1.15} distance={6.0} decay={1.8} />
      <pointLight position={[-2.9, 1.8, -2.35]} color="#f0c790" intensity={1.1} distance={5.5} decay={1.8} />

      {/* Fill suave no corredor central e nas Chesterfields (couro conhaque e vincos legíveis) */}
      <pointLight position={[0, 2.5, 1.15]} color="#d6c8b4" intensity={1.65} distance={9.0} decay={1.6} />
      <pointLight position={[-1.45, 1.65, 1.35]} color="#f0caa0" intensity={1.15} distance={4.2} decay={1.7} />
      <pointLight position={[1.45, 1.65, 1.35]} color="#f0caa0" intensity={1.15} distance={4.2} decay={1.7} />
      {/* Luz rasante na parede bordô para ela aparecer */}
      <pointLight position={[3.4, 2.6, 1.0]} color="#d08a6a" intensity={0.85} distance={4.5} decay={1.8} />

      {/* Reflexos sutis 100% locais (sem fetch externo) protegidos por ErrorBoundary + Suspense */}
      {rendererTier === 0 && (
        <EnvErrorBoundary>
          <Suspense fallback={null}>
            <Environment resolution={64} frames={1} environmentIntensity={0.42}>
              <Lightformer intensity={2.2} color="#ffd69c" position={[0, 3, -1.5]} scale={[3.5, 2.5, 1]} />
              <Lightformer intensity={1.6} color="#9eb9c4" position={[0, 4, 5]} scale={[5, 4, 1]} />
              <Lightformer intensity={1.1} color="#d9bc94" position={[0, 2.5, 1.2]} scale={[3, 2, 1]} />
              <Lightformer intensity={0.7} color="#3a4a42" position={[-5, 2, 0]} scale={[4, 3, 1]} />
              <Lightformer intensity={0.65} color="#682428" position={[5, 2, 0]} scale={[4, 3, 1]} />
            </Environment>
          </Suspense>
        </EnvErrorBoundary>
      )}

      {rendererTier === 0 && <PoeiraAmbiente />}
    </>
  )
}
