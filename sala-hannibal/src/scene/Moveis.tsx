import { useMemo } from 'react'
import {
  getAgedPaperTexture,
  getWoodTexture,
} from '../textures'

/** Estante lateral simples com livros coloridos */
function EstanteLateral({
  position,
  rotationY = 0,
  width = 1.6,
  height = 2.5,
  glassDoors = false,
}: {
  position: [number, number, number]
  rotationY?: number
  width?: number
  height?: number
  glassDoors?: boolean
}) {
  const darkWood = useMemo(() => getWoodTexture('dark'), [])
  const colors = ['#591f1b', '#1e382b', '#273142', '#614626', '#3d251b', '#6d532d']
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.42]} />
        <meshStandardMaterial map={darkWood} roughness={0.82} />
      </mesh>
      {/* Fileiras de livros */}
      {[0.55, 1.0, 1.45, 1.9].map((sy, ri) => (
        <group key={ri} position={[0, sy, 0.16]}>
          {Array.from({ length: 10 }).map((_, bi) => {
            const bx = -width / 2 + 0.14 + bi * ((width - 0.28) / 9)
            const bh = 0.22 + ((bi * 7 + ri * 3) % 4) * 0.025
            return (
              <mesh key={bi} position={[bx, bh / 2, 0]}>
                <boxGeometry args={[0.085, bh, 0.18]} />
                <meshStandardMaterial color={colors[(bi + ri * 2) % colors.length]} roughness={0.85} />
              </mesh>
            )
          })}
        </group>
      ))}
      {glassDoors && (
        <mesh position={[0, height / 2 + 0.15, 0.22]}>
          <planeGeometry args={[width - 0.14, height - 0.55]} />
          <meshStandardMaterial
            color="#9cb5b0"
            transparent
            opacity={0.18}
            roughness={0.15}
            metalness={0.2}
          />
        </mesh>
      )}
    </group>
  )
}

export function Moveis() {
  const mahogany = useMemo(() => getWoodTexture('mahogany'), [])
  const darkWood = useMemo(() => getWoodTexture('dark'), [])
  const paperTex = useMemo(() => getAgedPaperTexture(), [])

  return (
    <group>
      {/* MESA SECUNDÁRIA DE DESENHO À ESQUERDA DA PRINCIPAL + FOLHAS */}
      <group position={[-2.85, 0, -2.35]} rotation={[0, 0.12, 0]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.45, 0.06, 0.85]} />
          <meshStandardMaterial map={mahogany} roughness={0.55} />
        </mesh>
        {[
          [-0.64, -0.35],
          [0.64, -0.35],
          [-0.64, 0.35],
          [0.64, 0.35],
        ].map(([lx, lz], i) => (
          <mesh key={i} position={[lx, 0.37, lz]}>
            <boxGeometry args={[0.06, 0.74, 0.06]} />
            <meshStandardMaterial map={darkWood} roughness={0.7} />
          </mesh>
        ))}
        {/* Folhas de desenho anatômico/arquitetônico espalhadas */}
        {[
          { x: -0.28, z: 0.06, r: 0.18 },
          { x: 0.12, z: -0.05, r: -0.14 },
          { x: 0.35, z: 0.14, r: 0.32 },
        ].map((sh, i) => (
          <mesh key={i} position={[sh.x, 0.774 + i * 0.002, sh.z]} rotation={[-Math.PI / 2, 0, sh.r]}>
            <planeGeometry args={[0.38, 0.28]} />
            <meshStandardMaterial map={paperTex} roughness={0.85} />
          </mesh>
        ))}
      </group>

      {/* Luminária de chão articulada preta ao lado da mesa de desenho */}
      <group position={[-3.75, 0, -2.5]}>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.16, 0.18, 0.04, 14]} />
          <meshStandardMaterial color="#181a1b" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.88, 0]}>
          <cylinderGeometry args={[0.014, 0.018, 1.74, 8]} />
          <meshStandardMaterial color="#1c1e1f" metalness={0.65} roughness={0.4} />
        </mesh>
        <mesh position={[0.25, 1.65, 0.1]} rotation={[0, 0, -1.1]}>
          <cylinderGeometry args={[0.01, 0.012, 0.55, 8]} />
          <meshStandardMaterial color="#1c1e1f" metalness={0.65} roughness={0.4} />
        </mesh>
        <mesh position={[0.48, 1.56, 0.14]} rotation={[0, 0, -0.5]}>
          <coneGeometry args={[0.11, 0.18, 12]} />
          <meshStandardMaterial color="#1b1d1e" metalness={0.6} roughness={0.4} />
        </mesh>
      </group>

      {/* ARMÁRIO ALTO ANTIGO (ARMOIRE) NA PAREDE ESQUERDA */}
      <group position={[-4.55, 0, 0.35]}>
        <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.82, 2.5, 1.55]} />
          <meshStandardMaterial map={darkWood} roughness={0.62} />
        </mesh>
        <mesh position={[0, 2.58, 0]}>
          <boxGeometry args={[0.92, 0.18, 1.68]} />
          <meshStandardMaterial map={darkWood} roughness={0.6} />
        </mesh>
      </group>

      {/* ARMÁRIO-BIBLIOTECA COM PORTAS DE VIDRO NA PAREDE ESQUERDA */}
      <EstanteLateral position={[-4.85, 0, -1.55]} rotationY={Math.PI / 2} width={1.85} height={2.4} glassDoors />

      {/* ESTATUETA DE CERVO SOBRE PEDESTAL */}
      <group position={[-4.55, 0, 1.65]}>
        <mesh position={[0, 0.55, 0]}>
          <boxGeometry args={[0.36, 1.1, 0.36]} />
          <meshStandardMaterial map={darkWood} roughness={0.7} />
        </mesh>
        <mesh position={[0, 1.24, 0]}>
          <boxGeometry args={[0.12, 0.22, 0.26]} />
          <meshStandardMaterial color="#2a241d" metalness={0.55} roughness={0.45} />
        </mesh>
        <mesh position={[0, 1.42, 0.08]}>
          <sphereGeometry args={[0.06, 10, 10]} />
          <meshStandardMaterial color="#2a241d" metalness={0.55} roughness={0.45} />
        </mesh>
      </group>

      {/* SOFÁ / CHAISE AZUL-TURQUESA CAPITONÊ ENCOSTADO NA PAREDE BORDÔ (DIREITA) */}
      <group position={[4.35, 0, 0.85]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.85, 0.3, 0.78]} />
          <meshStandardMaterial color="#1f707a" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.66, -0.32]} castShadow>
          <boxGeometry args={[1.85, 0.52, 0.16]} />
          <meshStandardMaterial color="#19616a" roughness={0.78} />
        </mesh>
        {[-0.86, 0.86].map((ax, i) => (
          <mesh key={i} position={[ax, 0.52, 0]}>
            <boxGeometry args={[0.14, 0.36, 0.78]} />
            <meshStandardMaterial color="#19616a" roughness={0.78} />
          </mesh>
        ))}
      </group>

      {/* ESTANTES LATERAIS NA PAREDE DIREITA E FUNDO-DIREITO */}
      <EstanteLateral position={[4.85, 0, -2.35]} rotationY={-Math.PI / 2} width={2.1} height={2.6} />
      <EstanteLateral position={[3.65, 0, -5.05]} rotationY={0} width={1.9} height={2.6} />
    </group>
  )
}
