import { Component, type ReactNode, Suspense, useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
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
      <color attach="background" args={['#131b19']} />
      <fog attach="fog" args={['#151f1d', 13, 28]} />

      {/* Rebate suave da luz natural vinda das janelas */}
      <hemisphereLight args={['#a4bcc6', '#3d352c', 1.15]} />
      <ambientLight color="#5b6d68" intensity={0.55} />

      {/* Luz quente sobre a mesa principal (principal foco de leitura das fotos) */}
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

      {/* Luz natural fria entrando pelas duas janelas altas com cortinas listradas */}
      <directionalLight
        position={[0.2, 4.8, 5.2]}
        intensity={1.85}
        color="#cbe0ec"
        castShadow={enableShadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0006}
      />

      {/* Dois feixes amplos de luz natural derramando das janelas para o interior da sala */}
      <spotLight
        position={[-1.65, 4.2, 5.05]}
        target-position={[-1.0, 0.2, 0.2]}
        angle={0.95}
        penumbra={0.9}
        intensity={5.5}
        distance={16}
        decay={1.2}
        color="#d0e5f0"
      />
      <spotLight
        position={[1.65, 4.2, 5.05]}
        target-position={[1.0, 0.2, 0.2]}
        angle={0.95}
        penumbra={0.9}
        intensity={5.5}
        distance={16}
        decay={1.2}
        color="#d0e5f0"
      />

      {/* Preenchimento suave junto às janelas, cortinas e divã */}
      <pointLight position={[0, 3.2, 4.2]} color="#c4dce8" intensity={2.4} distance={11} decay={1.5} />

      {/* Poças quentes de abajures ao fundo e nas laterais */}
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
            <Environment resolution={64} frames={1} environmentIntensity={0.58}>
              <Lightformer intensity={2.2} color="#ffd69c" position={[0, 3, -1.5]} scale={[3.5, 2.5, 1]} />
              <Lightformer intensity={3.0} color="#d6e8f2" position={[0, 4, 5]} scale={[5, 4, 1]} />
              <Lightformer intensity={1.1} color="#d9bc94" position={[0, 2.5, 1.2]} scale={[3, 2, 1]} />
              <Lightformer intensity={0.7} color="#3a4a42" position={[-5, 2, 0]} scale={[4, 3, 1]} />
              <Lightformer intensity={0.65} color="#682428" position={[5, 2, 0]} scale={[4, 3, 1]} />
            </Environment>
          </Suspense>
        </EnvErrorBoundary>
      )}
    </>
  )
}
