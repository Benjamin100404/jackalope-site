import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import {
  getFloorTexture,
  getStripedCurtainTexture,
  getWallArtTexture,
  getWoodTexture,
} from '../textures'

// Dimensões da sala em metros: X ∈ [-5.2, 5.2], Z ∈ [-5.4, 5.4], altura 6.2m
const ROOM_W = 10.4
const ROOM_D = 10.8
const ROOM_H = 6.2
const MEZZ_Y = 3.15
const MEZZ_DEPTH = 1.65

/** Coluna dupla fina verde-escura com capitel */
function ColunaDupla({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Base */}
      <mesh position={[0, 0.14, 0]}>
        <boxGeometry args={[0.34, 0.28, 0.24]} />
        <meshStandardMaterial color="#2a352f" roughness={0.8} />
      </mesh>
      {/* Fustes duplos */}
      <mesh position={[-0.08, MEZZ_Y / 2, 0]}>
        <cylinderGeometry args={[0.055, 0.062, MEZZ_Y, 10]} />
        <meshStandardMaterial color="#2d3933" roughness={0.78} />
      </mesh>
      <mesh position={[0.08, MEZZ_Y / 2, 0]}>
        <cylinderGeometry args={[0.055, 0.062, MEZZ_Y, 10]} />
        <meshStandardMaterial color="#2d3933" roughness={0.78} />
      </mesh>
      {/* Capitel */}
      <mesh position={[0, MEZZ_Y - 0.14, 0]}>
        <boxGeometry args={[0.36, 0.22, 0.28]} />
        <meshStandardMaterial color="#26302b" roughness={0.78} />
      </mesh>
    </group>
  )
}

/** Arco gótico suave verde-escuro sob a viga do mezanino */
function ArcoGotico({
  position,
  width,
  rotationY = 0,
}: {
  position: [number, number, number]
  width: number
  rotationY?: number
}) {
  const half = width / 2
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Viga principal */}
      <mesh position={[0, 0.08, 0]}>
        <boxGeometry args={[width, 0.24, 0.22]} />
        <meshStandardMaterial color="#27322c" roughness={0.82} />
      </mesh>
      {/* Mísulas diagonais formando o arco gótico suave */}
      <mesh position={[-half * 0.52, -0.14, 0]} rotation={[0, 0, 0.14]}>
        <boxGeometry args={[half * 0.96, 0.12, 0.16]} />
        <meshStandardMaterial color="#2c3831" roughness={0.82} />
      </mesh>
      <mesh position={[half * 0.52, -0.14, 0]} rotation={[0, 0, -0.14]}>
        <boxGeometry args={[half * 0.96, 0.12, 0.16]} />
        <meshStandardMaterial color="#2c3831" roughness={0.82} />
      </mesh>
      {/* Pináculo central invertido (detalhe dos renders) */}
      <mesh position={[0, -0.26, 0]}>
        <coneGeometry args={[0.07, 0.18, 6]} />
        <meshStandardMaterial color="#25302a" roughness={0.8} />
      </mesh>
    </group>
  )
}

/** Guarda-corpo fino de metal claro com travessas em X */
function GuardaCorpoX({
  position,
  length,
  rotationY = 0,
}: {
  position: [number, number, number]
  length: number
  rotationY?: number
}) {
  const panels = Math.max(2, Math.round(length / 1.45))
  const pw = length / panels
  const h = 0.95
  const diag = Math.hypot(pw, h)
  const ang = Math.atan2(h, pw)

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Corrimão superior e barra inferior */}
      <mesh position={[0, h, 0]}>
        <boxGeometry args={[length, 0.04, 0.04]} />
        <meshStandardMaterial color="#757a74" metalness={0.55} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.06, 0]}>
        <boxGeometry args={[length, 0.03, 0.03]} />
        <meshStandardMaterial color="#686e68" metalness={0.55} roughness={0.5} />
      </mesh>
      {Array.from({ length: panels }).map((_, i) => {
        const cx = -length / 2 + pw * (i + 0.5)
        return (
          <group key={i} position={[cx, h / 2, 0]}>
            <mesh position={[-pw / 2, 0, 0]}>
              <boxGeometry args={[0.028, h, 0.028]} />
              <meshStandardMaterial color="#6e736d" metalness={0.55} roughness={0.48} />
            </mesh>
            <mesh rotation={[0, 0, ang]}>
              <boxGeometry args={[diag, 0.018, 0.018]} />
              <meshStandardMaterial color="#767c75" metalness={0.5} roughness={0.48} />
            </mesh>
            <mesh rotation={[0, 0, -ang]}>
              <boxGeometry args={[diag, 0.018, 0.018]} />
              <meshStandardMaterial color="#767c75" metalness={0.5} roughness={0.48} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

/** Centenas de livros antigos instanciados nas estantes do mezanino (1 único InstancedMesh!) */
function LivrosMezanino() {
  const meshRef = useRef<THREE.InstancedMesh>(null)

  const books = useMemo(() => {
    const items: { pos: [number, number, number]; scale: [number, number, number]; rotY: number; color: string }[] = []
    const colors = [
      '#5a1e1a', '#1d362a', '#232c3d', '#5c4223', '#3b261c',
      '#785930', '#381b25', '#2a3a35', '#4c3e32', '#6b2a22',
    ]
    let seed = 101
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }

    const addShelfRun = (
      start: [number, number, number],
      dir: [number, number, number],
      len: number,
      rotY: number
    ) => {
      for (let row = 0; row < 4; row++) {
        const y = MEZZ_Y + 0.68 + row * 0.48
        let d = 0.1
        while (d < len - 0.12) {
          const thick = 0.032 + rand() * 0.035
          const h = 0.24 + rand() * 0.14
          const depth = 0.2 + rand() * 0.06
          if (rand() > 0.08) {
            items.push({
              pos: [start[0] + dir[0] * d, y + h / 2, start[2] + dir[2] * d],
              scale: [thick, h, depth],
              rotY,
              color: colors[Math.floor(rand() * colors.length)],
            })
          }
          d += thick + 0.008
        }
      }
    }

    // Estantes ao longo da parede do fundo (-Z), esquerda (-X) e direita (+X)
    addShelfRun([-4.6, 0, -5.08], [1, 0, 0], 9.2, 0)
    addShelfRun([-4.88, 0, -4.6], [0, 0, 1], 8.6, Math.PI / 2)
    addShelfRun([4.88, 0, -4.6], [0, 0, 1], 8.6, Math.PI / 2)
    return items
  }, [])

  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const dummy = new THREE.Object3D()
    const col = new THREE.Color()
    books.forEach((b, i) => {
      dummy.position.set(...b.pos)
      dummy.scale.set(...b.scale)
      dummy.rotation.set(0, b.rotY, 0)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      col.set(b.color)
      mesh.setColorAt(i, col)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [books])

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, books.length]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={0.85} />
    </instancedMesh>
  )
}

/** Janela alta com cortinas listradas em faixas horizontais vermelho escuro e branco/cinza */
function JanelaComCortina({ x }: { x: number }) {
  const curtainTex = useMemo(() => getStripedCurtainTexture(), [])
  return (
    <group position={[x, 3.1, ROOM_D / 2 - 0.06]}>
      {/* Vão luminoso frio da janela (luz natural nublada entrando na sala) */}
      <mesh position={[0, 0, 0.02]}>
        <planeGeometry args={[1.25, 4.7]} />
        <meshStandardMaterial
          color="#d8e6ee"
          emissive="#bcd4e0"
          emissiveIntensity={1.7}
          roughness={0.4}
        />
      </mesh>
      {/* Feixe sutil de luz natural inclinado da janela para o piso */}
      <mesh position={[0, -0.75, -1.75]} rotation={[0.52, 0, 0]}>
        <planeGeometry args={[1.15, 4.8]} />
        <meshBasicMaterial
          color="#cce2ee"
          transparent
          opacity={0.04}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Grades/caixilhos escuros */}
      <mesh position={[0, 0, 0.01]}>
        <boxGeometry args={[0.06, 4.7, 0.06]} />
        <meshStandardMaterial color="#181c1a" roughness={0.7} />
      </mesh>
      {[-1.6, -0.8, 0, 0.8, 1.6].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0.01]}>
          <boxGeometry args={[1.25, 0.05, 0.06]} />
          <meshStandardMaterial color="#181c1a" roughness={0.7} />
        </mesh>
      ))}
      {/* Cortina esquerda e direita listradas */}
      <mesh position={[-0.64, -0.1, -0.12]}>
        <boxGeometry args={[0.56, 5.1, 0.1]} />
        <meshStandardMaterial map={curtainTex} roughness={0.92} />
      </mesh>
      <mesh position={[0.64, -0.1, -0.12]}>
        <boxGeometry args={[0.56, 5.1, 0.1]} />
        <meshStandardMaterial map={curtainTex} roughness={0.92} />
      </mesh>
    </group>
  )
}

export function Sala() {
  const floorTex = useMemo(() => getFloorTexture(), [])
  const darkWood = useMemo(() => getWoodTexture('dark'), [])
  const bw1 = useMemo(() => getWallArtTexture('bw1'), [])
  const bw2 = useMemo(() => getWallArtTexture('bw2'), [])
  const necklace = useMemo(() => getWallArtTexture('necklace'), [])
  const mantelArt = useMemo(() => getWallArtTexture('mantel'), [])

  const wallSage = '#2e3832'
  const wallBurgundy = '#4d1519'

  return (
    <group>
      {/* PISO DE RESERVA (abaixo de piso-hannibal.glb em Y = -0.006, sem z-fighting) */}
      <mesh position={[0, -0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[ROOM_W, ROOM_D]} />
        <meshStandardMaterial
          map={floorTex}
          color="#a8a298"
          roughness={0.56}
          metalness={0.04}
        />
      </mesh>

      {/* TETO ARQUITETÔNICO FECHADO (gesso/madeira fosca chumbo-musgo + vigas, sem vazio preto) */}
      <mesh position={[0, ROOM_H, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[ROOM_W + 0.4, ROOM_D + 0.4]} />
        <meshStandardMaterial color="#232d29" roughness={0.86} metalness={0.04} />
      </mesh>
      {/* Vigas arquitetônicas cruzando o teto acima das estantes do mezanino */}
      {[-3.6, -1.2, 1.2, 3.6].map((bz, idx) => (
        <mesh key={`beam-z-${idx}`} position={[0, ROOM_H - 0.14, bz]}>
          <boxGeometry args={[ROOM_W, 0.28, 0.26]} />
          <meshStandardMaterial color="#1d2622" roughness={0.84} metalness={0.05} />
        </mesh>
      ))}
      {[-3.55, 0, 3.55].map((bx, idx) => (
        <mesh key={`beam-x-${idx}`} position={[bx, ROOM_H - 0.12, 0]}>
          <boxGeometry args={[0.24, 0.24, ROOM_D]} />
          <meshStandardMaterial color="#1d2622" roughness={0.84} metalness={0.05} />
        </mesh>
      ))}

      {/* RODAPÉS VERDE-ESCURO EM VOLTA DAS 4 PAREDES (como nos renders) */}
      <mesh position={[0, 0.12, -ROOM_D / 2 + 0.02]}>
        <boxGeometry args={[ROOM_W, 0.24, 0.04]} />
        <meshStandardMaterial color="#273a34" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.12, ROOM_D / 2 - 0.02]}>
        <boxGeometry args={[ROOM_W, 0.24, 0.04]} />
        <meshStandardMaterial color="#273a34" roughness={0.78} />
      </mesh>
      <mesh position={[-ROOM_W / 2 + 0.02, 0.12, 0]}>
        <boxGeometry args={[0.04, 0.24, ROOM_D]} />
        <meshStandardMaterial color="#273a34" roughness={0.78} />
      </mesh>
      <mesh position={[ROOM_W / 2 - 0.02, 0.12, 0]}>
        <boxGeometry args={[0.04, 0.24, ROOM_D]} />
        <meshStandardMaterial color="#273a34" roughness={0.78} />
      </mesh>

      {/* PAREDE DO FUNDO (-Z): verde-sálvia escuro */}
      <mesh position={[0, ROOM_H / 2, -ROOM_D / 2]} receiveShadow>
        <planeGeometry args={[ROOM_W, ROOM_H]} />
        <meshStandardMaterial color={wallSage} roughness={0.92} />
      </mesh>

      {/* PAREDE DA ENTRADA (+Z): verde-sálvia com as 2 janelas listradas */}
      <mesh position={[0, ROOM_H / 2, ROOM_D / 2]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[ROOM_W, ROOM_H]} />
        <meshStandardMaterial color={wallSage} roughness={0.92} />
      </mesh>
      <JanelaComCortina x={-1.65} />
      <JanelaComCortina x={1.65} />

      {/* Quadro escuro com colar desenhado perto da janela esquerda */}
      <group position={[-3.55, 2.05, ROOM_D / 2 - 0.05]} rotation={[0, Math.PI, 0]}>
        <mesh>
          <boxGeometry args={[0.92, 1.12, 0.05]} />
          <meshStandardMaterial color="#18120e" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[0.78, 0.98]} />
          <meshStandardMaterial map={necklace} roughness={0.7} />
        </mesh>
      </group>

      {/* PAREDE ESQUERDA (-X): verde-sálvia escuro */}
      <mesh position={[-ROOM_W / 2, ROOM_H / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[ROOM_D, ROOM_H]} />
        <meshStandardMaterial color={wallSage} roughness={0.92} />
      </mesh>

      {/* PAREDE DIREITA (+X): vermelho escuro / bordô com quadros P&B */}
      <mesh position={[ROOM_W / 2, ROOM_H / 2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[ROOM_D, ROOM_H]} />
        <meshStandardMaterial color={wallBurgundy} roughness={0.88} />
      </mesh>

      {/* Quadros emoldurados em P&B na parede bordô */}
      {[
        { z: 2.2, y: 1.9, w: 0.9, h: 1.1, map: bw1 },
        { z: 0.95, y: 1.9, w: 1.1, h: 0.85, map: bw2 },
        { z: -0.45, y: 1.9, w: 0.85, h: 1.05, map: bw1 },
      ].map((f, i) => (
        <group key={i} position={[ROOM_W / 2 - 0.04, f.y, f.z]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh>
            <boxGeometry args={[f.w + 0.1, f.h + 0.1, 0.04]} />
            <meshStandardMaterial color="#1c1410" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0, 0.025]}>
            <planeGeometry args={[f.w, f.h]} />
            <meshStandardMaterial map={f.map} roughness={0.75} />
          </mesh>
        </group>
      ))}

      {/* LAREIRA ESCURA LARGA NO FUNDO (-Z) */}
      <group position={[-1.4, 0, -ROOM_D / 2 + 0.28]}>
        {/* Estrutura principal */}
        <mesh position={[0, 0.72, 0]}>
          <boxGeometry args={[2.1, 1.44, 0.52]} />
          <meshStandardMaterial color="#1a1c1a" roughness={0.75} />
        </mesh>
        {/* Abertura interna da lareira */}
        <mesh position={[0, 0.52, 0.14]}>
          <boxGeometry args={[1.25, 1.0, 0.3]} />
          <meshStandardMaterial color="#0b0c0b" roughness={0.95} />
        </mesh>
        {/* Manto superior */}
        <mesh position={[0, 1.48, 0.04]}>
          <boxGeometry args={[2.3, 0.1, 0.62]} />
          <meshStandardMaterial color="#1f2220" roughness={0.65} />
        </mesh>
        {/* Quadros pequenos e castiçais sobre o manto */}
        <mesh position={[-0.35, 1.82, -0.05]}>
          <boxGeometry args={[0.48, 0.56, 0.04]} />
          <meshStandardMaterial map={mantelArt} roughness={0.7} />
        </mesh>
        <mesh position={[0.25, 1.76, -0.05]}>
          <boxGeometry args={[0.38, 0.44, 0.04]} />
          <meshStandardMaterial map={bw2} roughness={0.7} />
        </mesh>
        {[-0.85, 0.85].map((cx, i) => (
          <group key={i} position={[cx, 1.53, 0.08]}>
            <mesh position={[0, 0.12, 0]}>
              <cylinderGeometry args={[0.022, 0.055, 0.24, 10]} />
              <meshStandardMaterial color="#b09152" metalness={0.8} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.29, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 0.12, 8]} />
              <meshStandardMaterial color="#dfd4bc" roughness={0.8} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Quadros entre a lareira e a porta do fundo */}
      {[0.15, 0.68].map((px, i) => (
        <group key={i} position={[px, 1.9, -ROOM_D / 2 + 0.04]}>
          <mesh>
            <boxGeometry args={[0.42, 0.56, 0.03]} />
            <meshStandardMaterial color="#1a1512" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[0.34, 0.48]} />
            <meshStandardMaterial map={i === 0 ? bw1 : bw2} roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* PORTA CINZA-ESVERDEADA FECHADA NO FUNDO À DIREITA */}
      <group position={[1.55, 0, -ROOM_D / 2 + 0.06]}>
        <mesh position={[0, 1.18, 0]}>
          <boxGeometry args={[1.18, 2.38, 0.1]} />
          <meshStandardMaterial color="#252e29" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.15, 0.03]}>
          <boxGeometry args={[0.98, 2.24, 0.06]} />
          <meshStandardMaterial color="#313c36" roughness={0.78} />
        </mesh>
        {/* Maçaneta */}
        <mesh position={[0.36, 1.05, 0.09]}>
          <sphereGeometry args={[0.035, 10, 10]} />
          <meshStandardMaterial color="#b39356" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      {/* PORTA NA PAREDE LATERAL ESQUERDA */}
      <group position={[-ROOM_W / 2 + 0.06, 0, 2.6]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 1.18, 0]}>
          <boxGeometry args={[1.14, 2.38, 0.1]} />
          <meshStandardMaterial color="#252e29" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.15, 0.03]}>
          <boxGeometry args={[0.94, 2.24, 0.06]} />
          <meshStandardMaterial color="#313c36" roughness={0.78} />
        </mesh>
      </group>

      {/* MEZANINO / BIBLIOTECA EM VOLTA (FUNDO E LATERAIS) */}
      {/* Laje do fundo */}
      <mesh position={[0, MEZZ_Y, -ROOM_D / 2 + MEZZ_DEPTH / 2]}>
        <boxGeometry args={[ROOM_W, 0.24, MEZZ_DEPTH]} />
        <meshStandardMaterial color="#252f29" roughness={0.82} />
      </mesh>
      {/* Laje esquerda */}
      <mesh position={[-ROOM_W / 2 + MEZZ_DEPTH / 2, MEZZ_Y, -0.4]}>
        <boxGeometry args={[MEZZ_DEPTH, 0.24, ROOM_D - 1.2]} />
        <meshStandardMaterial color="#252f29" roughness={0.82} />
      </mesh>
      {/* Laje direita */}
      <mesh position={[ROOM_W / 2 - MEZZ_DEPTH / 2, MEZZ_Y, -0.4]}>
        <boxGeometry args={[MEZZ_DEPTH, 0.24, ROOM_D - 1.2]} />
        <meshStandardMaterial color="#252f29" roughness={0.82} />
      </mesh>

      {/* Colunas duplas finas sob o mezanino */}
      <ColunaDupla position={[-3.55, 0, -3.75]} />
      <ColunaDupla position={[0, 0, -3.75]} />
      <ColunaDupla position={[3.55, 0, -3.75]} />
      <ColunaDupla position={[-3.55, 0, 0.35]} />
      <ColunaDupla position={[-3.55, 0, 4.15]} />
      <ColunaDupla position={[3.55, 0, 0.35]} />
      <ColunaDupla position={[3.55, 0, 4.15]} />

      {/* Arcos góticos suaves sob o mezanino */}
      <ArcoGotico position={[-1.775, MEZZ_Y - 0.18, -3.75]} width={3.55} />
      <ArcoGotico position={[1.775, MEZZ_Y - 0.18, -3.75]} width={3.55} />
      <ArcoGotico position={[-3.55, MEZZ_Y - 0.18, -1.7]} width={4.1} rotationY={Math.PI / 2} />
      <ArcoGotico position={[-3.55, MEZZ_Y - 0.18, 2.25]} width={3.8} rotationY={Math.PI / 2} />
      <ArcoGotico position={[3.55, MEZZ_Y - 0.18, -1.7]} width={4.1} rotationY={Math.PI / 2} />
      <ArcoGotico position={[3.55, MEZZ_Y - 0.18, 2.25]} width={3.8} rotationY={Math.PI / 2} />

      {/* Guarda-corpo fino de metal claro com travessas em X */}
      <GuardaCorpoX position={[0, MEZZ_Y + 0.12, -3.75]} length={7.1} />
      <GuardaCorpoX position={[-3.55, MEZZ_Y + 0.12, 0.2]} length={7.9} rotationY={Math.PI / 2} />
      <GuardaCorpoX position={[3.55, MEZZ_Y + 0.12, 0.2]} length={7.9} rotationY={Math.PI / 2} />

      {/* Estantes de madeira escura do mezanino + caixas de arquivo na prateleira inferior */}
      <mesh position={[0, MEZZ_Y + 1.45, -ROOM_D / 2 + 0.22]}>
        <boxGeometry args={[9.8, 2.65, 0.38]} />
        <meshStandardMaterial map={darkWood} roughness={0.85} />
      </mesh>
      <mesh position={[-ROOM_W / 2 + 0.22, MEZZ_Y + 1.45, -0.4]}>
        <boxGeometry args={[0.38, 2.65, 9.2]} />
        <meshStandardMaterial map={darkWood} roughness={0.85} />
      </mesh>
      <mesh position={[ROOM_W / 2 - 0.22, MEZZ_Y + 1.45, -0.4]}>
        <boxGeometry args={[0.38, 2.65, 9.2]} />
        <meshStandardMaterial map={darkWood} roughness={0.85} />
      </mesh>

      {/* Caixas de arquivo na prateleira inferior do mezanino */}
      {[-3.2, -2.2, -1.1, 0.2, 1.3, 2.4, 3.3].map((bx, i) => (
        <mesh key={i} position={[bx, MEZZ_Y + 0.36, -ROOM_D / 2 + 0.42]}>
          <boxGeometry args={[0.42, 0.32, 0.32]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#78664e' : '#5e503d'} roughness={0.9} />
        </mesh>
      ))}

      {/* Livros antigos coloridos instanciados */}
      <LivrosMezanino />

      {/* Escada de madeira encostada levando ao mezanino (próximo às janelas, lado direito) */}
      <group position={[3.1, 0, 4.65]} rotation={[-0.24, 0, 0]}>
        <mesh position={[-0.22, 1.9, 0]}>
          <boxGeometry args={[0.06, 3.85, 0.09]} />
          <meshStandardMaterial map={darkWood} roughness={0.8} />
        </mesh>
        <mesh position={[0.22, 1.9, 0]}>
          <boxGeometry args={[0.06, 3.85, 0.09]} />
          <meshStandardMaterial map={darkWood} roughness={0.8} />
        </mesh>
        {Array.from({ length: 11 }).map((_, idx) => (
          <mesh key={idx} position={[0, 0.32 + idx * 0.32, 0]}>
            <boxGeometry args={[0.44, 0.04, 0.08]} />
            <meshStandardMaterial map={darkWood} roughness={0.82} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
