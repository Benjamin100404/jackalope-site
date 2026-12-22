import { useMemo } from 'react'
import {
  getAgedPaperTexture,
  getCognacLeatherTexture,
  getPersianRugTexture,
  getWoodTexture,
} from '../textures'

/** Poltrona Chesterfield em couro conhaque capitonê, braços rolados, tachas douradas e pés com rodízios */
function PoltronaChesterfield({
  position,
  rotationY,
}: {
  position: [number, number, number]
  rotationY: number
}) {
  const leather = useMemo(() => getCognacLeatherTexture(), [])
  const leatherMat = {
    map: leather,
    color: '#c0643a',
    roughness: 0.32,
    metalness: 0.08,
  }

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Base estrutural */}
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.96, 0.22, 0.88]} />
        <meshStandardMaterial {...leatherMat} />
      </mesh>
      {/* Almofada do assento */}
      <mesh position={[0, 0.41, 0.04]} castShadow receiveShadow>
        <boxGeometry args={[0.64, 0.16, 0.66]} />
        <meshStandardMaterial {...leatherMat} />
      </mesh>
      {/* Encosto alto capitonê */}
      <mesh position={[0, 0.66, -0.34]} castShadow receiveShadow>
        <boxGeometry args={[0.96, 0.64, 0.22]} />
        <meshStandardMaterial {...leatherMat} />
      </mesh>
      {/* Rolo superior do encosto */}
      <mesh position={[0, 0.96, -0.35]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.13, 0.13, 0.98, 14]} />
        <meshStandardMaterial {...leatherMat} />
      </mesh>
      {/* Braços rolados esquerdo e direito + tachas douradas frontais */}
      {[-0.45, 0.45].map((ax, idx) => (
        <group key={idx} position={[ax, 0, 0]}>
          <mesh position={[0, 0.56, 0.02]} castShadow receiveShadow>
            <boxGeometry args={[0.2, 0.44, 0.86]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          <mesh position={[0, 0.78, 0.03]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.135, 0.135, 0.88, 14]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          {/* Tachas douradas na frente do braço */}
          {[-0.08, -0.02, 0.04, 0.09].map((ty, ti) => (
            <mesh key={ti} position={[0, 0.68 + ty, 0.475]}>
              <sphereGeometry args={[0.011, 6, 6]} />
              <meshStandardMaterial color="#c9a24b" metalness={0.88} roughness={0.25} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Pés de madeira escura com rodízios de latão */}
      {[
        [-0.38, -0.34],
        [0.38, -0.34],
        [-0.38, 0.34],
        [0.38, 0.34],
      ].map(([lx, lz], i) => (
        <group key={i} position={[lx, 0, lz]}>
          <mesh position={[0, 0.085, 0]}>
            <cylinderGeometry args={[0.032, 0.02, 0.11, 10]} />
            <meshStandardMaterial color="#24150e" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.022, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.035, 8]} />
            <meshStandardMaterial color="#bfa054" metalness={0.85} roughness={0.28} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Luminária articulada de latão sobre a mesa */
function LuminariaMesa({ position }: { position: [number, number, number] }) {
  const brass = { color: '#c4a254', metalness: 0.85, roughness: 0.25 }
  return (
    <group position={position}>
      {/* Base redonda pesada */}
      <mesh position={[0, 0.02, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.13, 0.04, 18]} />
        <meshStandardMaterial {...brass} />
      </mesh>
      {/* Haste inferior */}
      <mesh position={[0, 0.2, -0.02]} rotation={[-0.18, 0, 0]}>
        <cylinderGeometry args={[0.012, 0.014, 0.36, 10]} />
        <meshStandardMaterial {...brass} />
      </mesh>
      {/* Braço articulado inclinado para o centro da mesa */}
      <mesh position={[0.14, 0.42, 0.04]} rotation={[0.12, 0, -1.05]}>
        <cylinderGeometry args={[0.01, 0.012, 0.36, 10]} />
        <meshStandardMaterial {...brass} />
      </mesh>
      {/* Cúpula de latão + brilho interno */}
      <group position={[0.28, 0.45, 0.07]} rotation={[0.15, 0, -0.35]}>
        <mesh>
          <cylinderGeometry args={[0.04, 0.105, 0.09, 16, 1, false, 0, Math.PI * 2]} />
          <meshStandardMaterial {...brass} />
        </mesh>
        <mesh position={[0, -0.04, 0]}>
          <sphereGeometry args={[0.042, 10, 10]} />
          <meshStandardMaterial
            color="#fff2cc"
            emissive="#ffcf78"
            emissiveIntensity={2.2}
          />
        </mesh>
      </group>
    </group>
  )
}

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

/** Cadeira de madeira clássica encostada nas paredes */
function CadeiraMadeira({
  position,
  rotationY = 0,
}: {
  position: [number, number, number]
  rotationY?: number
}) {
  const wood = useMemo(() => getWoodTexture('oak'), [])
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[0.44, 0.04, 0.44]} />
        <meshStandardMaterial map={wood} roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.72, -0.2]}>
        <boxGeometry args={[0.42, 0.52, 0.04]} />
        <meshStandardMaterial map={wood} roughness={0.75} />
      </mesh>
      {[
        [-0.18, -0.18],
        [0.18, -0.18],
        [-0.18, 0.18],
        [0.18, 0.18],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.225, z]}>
          <boxGeometry args={[0.04, 0.45, 0.04]} />
          <meshStandardMaterial map={wood} roughness={0.75} />
        </mesh>
      ))}
    </group>
  )
}

export function Moveis() {
  const mahogany = useMemo(() => getWoodTexture('mahogany'), [])
  const darkWood = useMemo(() => getWoodTexture('dark'), [])
  const rugTex = useMemo(() => getPersianRugTexture(), [])
  const paperTex = useMemo(() => getAgedPaperTexture(), [])

  return (
    <group>
      {/* TAPETE PERSA CENTRAL sob a mesa e poltronas */}
      <mesh position={[0, 0.005, -0.75]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.6, 3.6]} />
        <meshStandardMaterial map={rugTex} roughness={0.94} />
      </mesh>

      {/* MESA PRINCIPAL DE MADEIRA ESCURA AVERMELHADA (Z = -1.35, topo em Y = 0.78) */}
      <group position={[0, 0, -1.35]}>
        {/* Tampo grosso */}
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.16, 0.08, 1.06]} />
          <meshStandardMaterial map={mahogany} roughness={0.42} metalness={0.06} />
        </mesh>
        {/* Painel frontal modesto */}
        <mesh position={[0, 0.46, 0.42]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 0.52, 0.05]} />
          <meshStandardMaterial map={mahogany} roughness={0.5} />
        </mesh>
        {/* Gaveteiros laterais esquerdo e direito */}
        {[-0.84, 0.84].map((px, i) => (
          <group key={i} position={[px, 0, 0]}>
            <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.42, 0.56, 0.96]} />
              <meshStandardMaterial map={mahogany} roughness={0.48} />
            </mesh>
            {/* Pés */}
            {[-0.14, 0.14].map((lx) =>
              [-0.38, 0.38].map((lz) => (
                <mesh key={`${lx}-${lz}`} position={[lx, 0.08, lz]}>
                  <boxGeometry args={[0.06, 0.16, 0.06]} />
                  <meshStandardMaterial color="#1a0d0a" roughness={0.6} />
                </mesh>
              ))
            )}
          </group>
        ))}

        {/* === OBJETOS SOBRE A MESA (Y = 0.78) === */}
        {/* Luminária de latão articulada acesa */}
        <LuminariaMesa position={[-0.72, 0.78, -0.18]} />

        {/* Relógio de mesa redondo dourado */}
        <group position={[-0.36, 0.78, -0.05]} rotation={[0, 0.25, 0]}>
          <mesh position={[0, 0.015, 0]}>
            <boxGeometry args={[0.1, 0.03, 0.06]} />
            <meshStandardMaterial color="#b89548" metalness={0.85} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.095, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.072, 0.072, 0.035, 18]} />
            <meshStandardMaterial color="#c4a150" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.095, 0.019]}>
            <circleGeometry args={[0.06, 16]} />
            <meshStandardMaterial color="#e6dec5" roughness={0.5} />
          </mesh>
        </group>

        {/* Livro aberto de páginas amareladas */}
        <group position={[0.02, 0.785, -0.22]} rotation={[0, 0.08, 0]}>
          <mesh position={[-0.11, 0.012, 0]} rotation={[0, 0, -0.06]}>
            <boxGeometry args={[0.21, 0.022, 0.26]} />
            <meshStandardMaterial map={paperTex} roughness={0.88} />
          </mesh>
          <mesh position={[0.11, 0.012, 0]} rotation={[0, 0, 0.06]}>
            <boxGeometry args={[0.21, 0.022, 0.26]} />
            <meshStandardMaterial map={paperTex} roughness={0.88} />
          </mesh>
        </group>

        {/* Tinteiro preto duplo + caneta */}
        <group position={[-0.12, 0.78, 0.05]}>
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[0.22, 0.04, 0.1]} />
            <meshStandardMaterial color="#141516" roughness={0.35} metalness={0.2} />
          </mesh>
          <mesh position={[-0.05, 0.045, 0]}>
            <cylinderGeometry args={[0.024, 0.024, 0.025, 12]} />
            <meshStandardMaterial color="#0b0c0d" roughness={0.2} />
          </mesh>
          <mesh position={[0.05, 0.045, 0]}>
            <cylinderGeometry args={[0.024, 0.024, 0.025, 12]} />
            <meshStandardMaterial color="#0b0c0d" roughness={0.2} />
          </mesh>
          {/* Caneta */}
          <mesh position={[0.19, 0.008, -0.04]} rotation={[0, 0.45, Math.PI / 2]}>
            <cylinderGeometry args={[0.005, 0.004, 0.17, 8]} />
            <meshStandardMaterial color="#181514" roughness={0.3} metalness={0.4} />
          </mesh>
        </group>

        {/* Pequeno ovo de pedra sobre base dourada */}
        <group position={[-0.48, 0.78, 0.09]}>
          <mesh position={[0, 0.015, 0]}>
            <cylinderGeometry args={[0.036, 0.044, 0.03, 14]} />
            <meshStandardMaterial color="#c4a150" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.072, 0]} scale={[0.82, 1.15, 0.82]}>
            <sphereGeometry args={[0.045, 14, 14]} />
            <meshStandardMaterial color="#8f8c82" roughness={0.35} metalness={0.1} />
          </mesh>
        </group>

        {/* Pilhas de livros antigos (capas verde, preta, marrom) nos cantos */}
        <group position={[0.76, 0.78, -0.26]} rotation={[0, -0.18, 0]}>
          <mesh position={[0, 0.022, 0]}>
            <boxGeometry args={[0.28, 0.044, 0.21]} />
            <meshStandardMaterial color="#1f3b2c" roughness={0.82} />
          </mesh>
          <mesh position={[0.01, 0.062, -0.01]} rotation={[0, 0.12, 0]}>
            <boxGeometry args={[0.25, 0.036, 0.19]} />
            <meshStandardMaterial color="#1b1c1f" roughness={0.8} />
          </mesh>
          <mesh position={[-0.01, 0.098, 0.01]} rotation={[0, -0.08, 0]}>
            <boxGeometry args={[0.22, 0.034, 0.17]} />
            <meshStandardMaterial color="#4e2b1d" roughness={0.8} />
          </mesh>
        </group>
        <group position={[-0.82, 0.78, 0.24]} rotation={[0, 0.22, 0]}>
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[0.24, 0.04, 0.18]} />
            <meshStandardMaterial color="#4a261a" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.056, 0]} rotation={[0, -0.1, 0]}>
            <boxGeometry args={[0.21, 0.032, 0.16]} />
            <meshStandardMaterial color="#1f3a2b" roughness={0.82} />
          </mesh>
        </group>
      </group>

      {/* DUAS POLTRONAS CHESTERFIELD DE COURO CONHAQUE (FRENTE A FRENTE, CAMINHO CENTRAL LIVRE) */}
      <PoltronaChesterfield position={[-2.05, 0, 1.05]} rotationY={Math.PI / 2 - 0.1} />
      <PoltronaChesterfield position={[2.05, 0, 1.05]} rotationY={-Math.PI / 2 + 0.1} />

      {/* MESA SECUNDÁRIA DE DESENHO À ESQUERDA DA PRINCIPAL + FOLHAS + LUMINÁRIA DE CHÃO + REFLETOR */}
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

      {/* Luminária de chão articulada preta + refletor de estúdio ao lado da mesa de desenho */}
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

      {/* CÔMODA NA PAREDE ESQUERDA (ATRÁS) */}
      <mesh position={[-4.68, 0.52, -3.5]} castShadow receiveShadow>
        <boxGeometry args={[0.68, 1.04, 1.25]} />
        <meshStandardMaterial map={mahogany} roughness={0.65} />
      </mesh>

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

      {/* SOFÁ / CHAISE AZUL-CLARO CAPITONÊ ENCOSTADO NA PAREDE BORDÔ (DIREITA) */}
      <group position={[4.35, 0, 0.85]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.85, 0.3, 0.78]} />
          <meshStandardMaterial color="#58809a" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.66, -0.32]} castShadow>
          <boxGeometry args={[1.85, 0.52, 0.16]} />
          <meshStandardMaterial color="#4e748d" roughness={0.85} />
        </mesh>
        {[-0.86, 0.86].map((ax, i) => (
          <mesh key={i} position={[ax, 0.52, 0]}>
            <boxGeometry args={[0.14, 0.36, 0.78]} />
            <meshStandardMaterial color="#4e748d" roughness={0.85} />
          </mesh>
        ))}
      </group>

      {/* ESTANTES LATERAIS NA PAREDE DIREITA E FUNDO-DIREITO */}
      <EstanteLateral position={[4.85, 0, -2.35]} rotationY={-Math.PI / 2} width={2.1} height={2.6} />
      <EstanteLateral position={[3.65, 0, -5.05]} rotationY={0} width={1.9} height={2.6} />

      {/* MESINHA REDONDA COM CADEIRAS DE MADEIRA + BUSTO BRANCO DE ESCULTURA NO CANTO FUNDO-DIREITO */}
      <group position={[3.45, 0, -3.75]}>
        <mesh position={[0, 0.72, 0]}>
          <cylinderGeometry args={[0.52, 0.52, 0.05, 20]} />
          <meshStandardMaterial map={darkWood} roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.36, 0]}>
          <cylinderGeometry args={[0.07, 0.16, 0.72, 12]} />
          <meshStandardMaterial map={darkWood} roughness={0.7} />
        </mesh>
        {/* Busto branco clássico */}
        <group position={[0.18, 0.75, -0.15]}>
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.07, 0.09, 0.16, 12]} />
            <meshStandardMaterial color="#d8d4c8" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.24, 0]}>
            <sphereGeometry args={[0.085, 14, 14]} />
            <meshStandardMaterial color="#e0dcd0" roughness={0.55} />
          </mesh>
        </group>
        <CadeiraMadeira position={[-0.78, 0, 0.05]} rotationY={Math.PI / 2} />
        <CadeiraMadeira position={[0.78, 0, 0.05]} rotationY={-Math.PI / 2} />
      </group>

      {/* CHAISE LONGUE AZUL-MARINHO COM ALMOFADA SOB AS JANELAS LISTRADAS (+Z) */}
      <group position={[0, 0, 4.72]}>
        <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.28, 0.85]} />
          <meshStandardMaterial color="#18273c" roughness={0.88} />
        </mesh>
        <mesh position={[-0.95, 0.62, 0]} rotation={[0, 0, 0.18]}>
          <boxGeometry args={[0.24, 0.45, 0.82]} />
          <meshStandardMaterial color="#162336" roughness={0.88} />
        </mesh>
        {/* Almofada */}
        <mesh position={[-0.65, 0.56, -0.05]} rotation={[0.1, 0.2, -0.35]}>
          <boxGeometry args={[0.36, 0.32, 0.16]} />
          <meshStandardMaterial color="#6e6656" roughness={0.9} />
        </mesh>
      </group>

      {/* Cadeiras de madeira encostadas nas paredes */}
      <CadeiraMadeira position={[4.55, 0, 2.5]} rotationY={-Math.PI / 2} />
      <CadeiraMadeira position={[-4.55, 0, 3.85]} rotationY={Math.PI / 2} />
    </group>
  )
}
