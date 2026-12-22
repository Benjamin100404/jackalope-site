import * as THREE from 'three'
import type { PhotoSlotData } from './photoStore'

const cache = new Map<string, THREE.CanvasTexture>()

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  return [c, ctx]
}

function finalizeTexture(
  key: string,
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
  if (repeatX > 1 || repeatY > 1) tex.repeat.set(repeatX, repeatY)
  tex.anisotropy = 4
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  cache.set(key, tex)
  return tex
}

/** Tábuas largas de madeira clara acinzentada correndo no sentido do comprimento */
export function getFloorTexture(): THREE.CanvasTexture {
  const key = 'floor'
  if (cache.has(key)) return cache.get(key)!
  const [c, ctx] = makeCanvas(512, 512)
  ctx.fillStyle = '#6c706b'
  ctx.fillRect(0, 0, 512, 512)

  const planks = 6
  const pw = 512 / planks
  for (let i = 0; i < planks; i++) {
    const shade = 98 + ((i * 19) % 24) - 10
    ctx.fillStyle = `rgb(${shade + 4}, ${shade + 5}, ${shade})`
    ctx.fillRect(i * pw + 1, 0, pw - 2, 512)
    // Veios sutis
    ctx.strokeStyle = 'rgba(42, 46, 43, 0.22)'
    ctx.lineWidth = 1
    for (let g = 0; g < 18; g++) {
      const gx = i * pw + 4 + ((g * 13 + i * 7) % Math.floor(pw - 8))
      ctx.beginPath()
      ctx.moveTo(gx, 0)
      ctx.bezierCurveTo(gx + 3, 170, gx - 3, 340, gx + 1, 512)
      ctx.stroke()
    }
    // Junta entre tábuas
    ctx.fillStyle = '#3b3e3b'
    ctx.fillRect(i * pw, 0, 2, 512)
    const jointY = ((i * 173 + 90) % 440) + 30
    ctx.fillRect(i * pw, jointY, pw, 2)
  }
  return finalizeTexture(key, c, 4, 5, true)
}

/** Madeira nobre com veios (mogno avermelhado ou nogueira escura) */
export function getWoodTexture(variant: 'mahogany' | 'dark' | 'oak'): THREE.CanvasTexture {
  const key = `wood-${variant}`
  if (cache.has(key)) return cache.get(key)!
  const [c, ctx] = makeCanvas(512, 512)
  const palette =
    variant === 'mahogany'
      ? { base: '#3d1d15', dark: '#24100b', light: '#5c2c20' }
      : variant === 'dark'
        ? { base: '#251a14', dark: '#150e0b', light: '#38271d' }
        : { base: '#594230', dark: '#3c2b1e', light: '#735740' }

  ctx.fillStyle = palette.base
  ctx.fillRect(0, 0, 512, 512)

  for (let i = 0; i < 90; i++) {
    const y = (i / 90) * 512
    ctx.strokeStyle = i % 3 === 0 ? palette.light : palette.dark
    ctx.globalAlpha = 0.22
    ctx.lineWidth = 1 + (i % 3)
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.bezierCurveTo(170, y + Math.sin(i) * 8, 340, y - Math.cos(i) * 8, 512, y)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  return finalizeTexture(key, c, 1, 1, true)
}

/** Couro conhaque capitonê brilhante para as poltronas Chesterfield */
export function getCognacLeatherTexture(): THREE.CanvasTexture {
  const key = 'leather-cognac'
  if (cache.has(key)) return cache.get(key)!
  const [c, ctx] = makeCanvas(512, 512)
  ctx.fillStyle = '#73341d'
  ctx.fillRect(0, 0, 512, 512)

  // Nuances de couro gasto
  for (let i = 0; i < 60; i++) {
    const x = (i * 89) % 512
    const y = (i * 137) % 512
    const r = 30 + (i % 40)
    const g = ctx.createRadialGradient(x, y, 4, x, y, r)
    g.addColorStop(0, i % 2 === 0 ? 'rgba(155, 76, 40, 0.22)' : 'rgba(54, 21, 12, 0.26)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }

  // Padrão losangular capitonê + botões escuros
  const step = 64
  ctx.strokeStyle = 'rgba(34, 12, 6, 0.42)'
  ctx.lineWidth = 2
  for (let y = -64; y <= 576; y += step) {
    for (let x = -64; x <= 576; x += step) {
      const cx = x + (Math.floor(y / step) % 2 === 0 ? 0 : step / 2)
      ctx.beginPath()
      ctx.moveTo(cx, y - step / 2)
      ctx.lineTo(cx + step / 2, y)
      ctx.lineTo(cx, y + step / 2)
      ctx.lineTo(cx - step / 2, y)
      ctx.closePath()
      ctx.stroke()

      // Botão central com sombra
      const bg = ctx.createRadialGradient(cx, y, 1, cx, y, 11)
      bg.addColorStop(0, 'rgba(24, 8, 4, 0.85)')
      bg.addColorStop(0.55, 'rgba(42, 16, 8, 0.45)')
      bg.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = bg
      ctx.beginPath()
      ctx.arc(cx, y, 11, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  return finalizeTexture(key, c, 2, 2, true)
}

/** Tapete persa detalhado vermelho, creme e preto */
export function getPersianRugTexture(): THREE.CanvasTexture {
  const key = 'persian-rug'
  if (cache.has(key)) return cache.get(key)!
  const [c, ctx] = makeCanvas(1024, 768)

  // Fundo creme/bege envelhecido
  ctx.fillStyle = '#b99f78'
  ctx.fillRect(0, 0, 1024, 768)

  // Molduras concêntricas
  const borders = [
    { inset: 14, color: '#1b1715', width: 28 },
    { inset: 46, color: '#6b1d1c', width: 52 },
    { inset: 102, color: '#c4ab82', width: 16 },
    { inset: 122, color: '#221d1a', width: 12 },
  ]
  for (const b of borders) {
    ctx.strokeStyle = b.color
    ctx.lineWidth = b.width
    ctx.strokeRect(b.inset + b.width / 2, b.inset + b.width / 2, 1024 - (b.inset + b.width / 2) * 2, 768 - (b.inset + b.width / 2) * 2)
  }

  // Campo interno vermelho escuro
  ctx.fillStyle = '#5c1817'
  ctx.fillRect(140, 140, 744, 488)

  // Padrão floral geométrico nas bordas
  ctx.fillStyle = '#cbb186'
  for (let x = 72; x < 960; x += 36) {
    ctx.fillRect(x - 6, 66, 12, 12)
    ctx.fillRect(x - 6, 690, 12, 12)
  }
  for (let y = 72; y < 700; y += 36) {
    ctx.fillRect(66, y - 6, 12, 12)
    ctx.fillRect(946, y - 6, 12, 12)
  }

  // Medalhão central persa
  const drawMedallion = (rx: number, ry: number, color: string) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(512, 384 - ry)
    ctx.quadraticCurveTo(512 + rx * 0.7, 384 - ry * 0.5, 512 + rx, 384)
    ctx.quadraticCurveTo(512 + rx * 0.7, 384 + ry * 0.5, 512, 384 + ry)
    ctx.quadraticCurveTo(512 - rx * 0.7, 384 + ry * 0.5, 512 - rx, 384)
    ctx.quadraticCurveTo(512 - rx * 0.7, 384 - ry * 0.5, 512, 384 - ry)
    ctx.fill()
  }
  drawMedallion(240, 165, '#c2a67d')
  drawMedallion(185, 125, '#1d1917')
  drawMedallion(120, 82, '#7c241f')
  drawMedallion(52, 38, '#ccb287')

  // Ornamentos nos 4 cantos do campo interno
  const corners = [
    [165, 165],
    [859, 165],
    [165, 603],
    [859, 603],
  ]
  for (const [cx, cy] of corners) {
    ctx.fillStyle = '#bfa379'
    ctx.beginPath()
    ctx.arc(cx, cy, 44, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#211c19'
    ctx.beginPath()
    ctx.arc(cx, cy, 24, 0, Math.PI * 2)
    ctx.fill()
  }

  // Motivos florais miúdos espalhados no campo (aparência de tapete tecido à mão)
  const floralColors = ['#c4a77a', '#1e1a17', '#8a2f26', '#3c4a3a', '#d2b98c']
  let fs = 7
  const frand = () => {
    fs = (fs * 16807) % 2147483647
    return fs / 2147483647
  }
  for (let i = 0; i < 900; i++) {
    const x = 150 + frand() * 724
    const y = 150 + frand() * 468
    const dx = (x - 512) / 240
    const dy = (y - 384) / 165
    if (dx * dx + dy * dy < 1.05) continue
    ctx.fillStyle = floralColors[Math.floor(frand() * floralColors.length)]
    ctx.globalAlpha = 0.55 + frand() * 0.4
    const r = 2 + frand() * 5
    ctx.beginPath()
    ctx.ellipse(x, y, r, r * (0.5 + frand()), frand() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }
  // Vinhas curvas no medalhão
  ctx.strokeStyle = '#d0b68a'
  ctx.lineWidth = 2
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    ctx.globalAlpha = 0.6
    ctx.beginPath()
    ctx.moveTo(512 + Math.cos(a) * 60, 384 + Math.sin(a) * 42)
    ctx.quadraticCurveTo(
      512 + Math.cos(a + 0.3) * 150, 384 + Math.sin(a + 0.3) * 105,
      512 + Math.cos(a) * 175, 384 + Math.sin(a) * 120
    )
    ctx.stroke()
  }
  ctx.globalAlpha = 1

  // Textura sutil de trama tecida + desgaste
  ctx.fillStyle = 'rgba(18, 14, 12, 0.14)'
  for (let y = 0; y < 768; y += 4) ctx.fillRect(0, y, 1024, 1)
  for (let i = 0; i < 40; i++) {
    const x = frand() * 1024
    const y = frand() * 768
    const g = ctx.createRadialGradient(x, y, 2, x, y, 60 + frand() * 80)
    g.addColorStop(0, 'rgba(20, 14, 10, 0.18)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - 140, y - 140, 280, 280)
  }

  return finalizeTexture(key, c, 1, 1, true)
}

/** Cortinas listradas em faixas horizontais largas vermelho escuro e branco/cinza */
export function getStripedCurtainTexture(): THREE.CanvasTexture {
  const key = 'striped-curtain'
  if (cache.has(key)) return cache.get(key)!
  const [c, ctx] = makeCanvas(256, 512)
  const stripes = 10
  const sh = 512 / stripes
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#5c1418' : '#a8a7a0'
    ctx.fillRect(0, i * sh, 256, sh + 1)
  }
  // Pregas verticais suaves
  for (let x = 0; x < 256; x += 32) {
    const g = ctx.createLinearGradient(x, 0, x + 32, 0)
    g.addColorStop(0, 'rgba(0,0,0,0.28)')
    g.addColorStop(0.5, 'rgba(255,255,255,0.06)')
    g.addColorStop(1, 'rgba(0,0,0,0.28)')
    ctx.fillStyle = g
    ctx.fillRect(x, 0, 32, 512)
  }
  return finalizeTexture(key, c, 1, 1, true)
}

/** Papel amarelado para livros e pranchas de desenho */
export function getAgedPaperTexture(): THREE.CanvasTexture {
  const key = 'aged-paper'
  if (cache.has(key)) return cache.get(key)!
  const [c, ctx] = makeCanvas(256, 256)
  ctx.fillStyle = '#d3c39d'
  ctx.fillRect(0, 0, 256, 256)
  ctx.fillStyle = 'rgba(84, 62, 36, 0.28)'
  for (let y = 26; y < 230; y += 10) {
    ctx.fillRect(24, y, 208 - ((y * 7) % 36), 2)
  }
  return finalizeTexture(key, c, 1, 1, true)
}

/** Quadros emoldurados das paredes (gravuras P&B, colar escuro perto das janelas) */
export function getWallArtTexture(kind: 'bw1' | 'bw2' | 'necklace' | 'mantel'): THREE.CanvasTexture {
  const key = `wall-art-${kind}`
  if (cache.has(key)) return cache.get(key)!
  const [c, ctx] = makeCanvas(256, 320)

  if (kind === 'necklace') {
    ctx.fillStyle = '#0e1010'
    ctx.fillRect(0, 0, 256, 320)
    ctx.strokeStyle = '#9b9687'
    ctx.lineWidth = 2.5
    for (let r = 0; r < 5; r++) {
      ctx.beginPath()
      ctx.arc(128, 125, 42 + r * 12, 0.25, Math.PI - 0.25)
      ctx.stroke()
    }
    ctx.fillStyle = '#b9b09a'
    for (let i = 0; i < 16; i++) {
      const a = 0.35 + (i / 15) * (Math.PI - 0.7)
      ctx.beginPath()
      ctx.arc(128 + Math.cos(a) * 90, 125 + Math.sin(a) * 90, 3.5, 0, Math.PI * 2)
      ctx.fill()
    }
  } else {
    ctx.fillStyle = kind === 'mantel' ? '#241e1a' : '#cfc9bc'
    ctx.fillRect(0, 0, 256, 320)
    ctx.fillStyle = kind === 'mantel' ? '#4a3d31' : '#1b1d1c'
    ctx.fillRect(22, 22, 212, 276)
    // Desenho arquitetônico / gravura abstrata clássica
    ctx.strokeStyle = kind === 'mantel' ? '#a69274' : '#b7b2a4'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(128, 145, 58, Math.PI, 0)
    ctx.lineTo(186, 255)
    ctx.lineTo(70, 255)
    ctx.closePath()
    ctx.stroke()
    for (let i = 0; i < 6; i++) {
      ctx.beginPath()
      ctx.moveTo(78 + i * 20, 145)
      ctx.lineTo(78 + i * 20, 255)
      ctx.stroke()
    }
  }
  return finalizeTexture(key, c, 1, 1, true)
}

const placeholderDataUrls = new Map<string, string>()

/** Gera ilustrações vintage em DataURL para os 6 espaços de foto enquanto o dono não envia as próprias */
export function getPlaceholderArtworkDataUrl(theme: PhotoSlotData['placeholderTheme']): string {
  if (placeholderDataUrls.has(theme)) return placeholderDataUrls.get(theme)!
  const [c, ctx] = makeCanvas(512, 640)

  // Papel pergaminho envelhecido
  const bg = ctx.createRadialGradient(256, 300, 40, 256, 320, 420)
  bg.addColorStop(0, '#dfd2b5')
  bg.addColorStop(1, '#a99672')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 512, 640)

  // Moldura de nanquim dupla
  ctx.strokeStyle = '#3b2e22'
  ctx.lineWidth = 3
  ctx.strokeRect(24, 24, 464, 592)
  ctx.lineWidth = 1
  ctx.strokeRect(34, 34, 444, 572)

  ctx.strokeStyle = '#241b15'
  ctx.fillStyle = '#241b15'
  ctx.lineCap = 'round'

  if (theme === 'stag') {
    // Cervo clássico com galhada
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.ellipse(256, 390, 52, 80, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(256, 265, 30, 42, 0, 0, Math.PI * 2)
    ctx.stroke()
    // Galhadas simétricas
    for (const dir of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(256 + dir * 16, 232)
      ctx.bezierCurveTo(256 + dir * 65, 195, 256 + dir * 115, 145, 256 + dir * 125, 95)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(256 + dir * 62, 185)
      ctx.lineTo(256 + dir * 58, 128)
      ctx.moveTo(256 + dir * 94, 152)
      ctx.lineTo(256 + dir * 145, 138)
      ctx.stroke()
    }
  } else if (theme === 'dome') {
    // Cúpula de Florença
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(116, 460)
    ctx.lineTo(116, 340)
    ctx.quadraticCurveTo(130, 190, 256, 130)
    ctx.quadraticCurveTo(382, 190, 396, 340)
    ctx.lineTo(396, 460)
    ctx.closePath()
    ctx.stroke()
    // Nervuras da cúpula
    for (const k of [-0.55, -0.22, 0.22, 0.55]) {
      ctx.beginPath()
      ctx.moveTo(256, 130)
      ctx.quadraticCurveTo(256 + k * 140, 220, 256 + k * 210, 340)
      ctx.stroke()
    }
    ctx.strokeRect(236, 94, 40, 36)
  } else if (theme === 'anatomy') {
    // Estudo anatômico vitruviano
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(256, 310, 155, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeRect(126, 180, 260, 260)
    // Figura estilizada
    ctx.beginPath()
    ctx.arc(256, 220, 22, 0, Math.PI * 2)
    ctx.moveTo(256, 242)
    ctx.lineTo(256, 355)
    ctx.moveTo(148, 268)
    ctx.lineTo(364, 268)
    ctx.moveTo(256, 355)
    ctx.lineTo(205, 440)
    ctx.moveTo(256, 355)
    ctx.lineTo(307, 440)
    ctx.stroke()
  } else if (theme === 'stillLife') {
    // Natureza-morta clássica (taça + frutos)
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(120, 440)
    ctx.lineTo(392, 440)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(210, 392, 48, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(285, 404, 36, 0, Math.PI * 2)
    ctx.stroke()
    // Taça alta
    ctx.beginPath()
    ctx.moveTo(315, 220)
    ctx.quadraticCurveTo(325, 310, 345, 310)
    ctx.quadraticCurveTo(365, 310, 375, 220)
    ctx.closePath()
    ctx.moveTo(345, 310)
    ctx.lineTo(345, 435)
    ctx.moveTo(318, 435)
    ctx.lineTo(372, 435)
    ctx.stroke()
  } else if (theme === 'architecture') {
    // Fachada clássica com arcos e colunas
    ctx.lineWidth = 2.5
    ctx.strokeRect(100, 170, 312, 290)
    ctx.beginPath()
    ctx.moveTo(86, 170)
    ctx.lineTo(256, 108)
    ctx.lineTo(426, 170)
    ctx.closePath()
    ctx.stroke()
    for (let i = 0; i < 4; i++) {
      const x = 132 + i * 74
      ctx.strokeRect(x, 190, 26, 270)
    }
  } else {
    // Estudo botânico
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(256, 490)
    ctx.bezierCurveTo(235, 370, 275, 260, 256, 125)
    ctx.stroke()
    for (let i = 0; i < 6; i++) {
      const y = 175 + i * 48
      const dir = i % 2 === 0 ? 1 : -1
      ctx.beginPath()
      ctx.moveTo(256, y)
      ctx.quadraticCurveTo(256 + dir * 75, y - 35, 256 + dir * 105, y - 8)
      ctx.quadraticCurveTo(256 + dir * 60, y + 22, 256, y)
      ctx.stroke()
    }
  }

  // Legenda caligráfica discreta no rodapé da prancha
  ctx.font = 'italic 18px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#473728'
  ctx.fillText('TABULA · ESTUDO DE ACERVO', 256, 560)

  const url = c.toDataURL('image/jpeg', 0.86)
  placeholderDataUrls.set(theme, url)
  return url
}
