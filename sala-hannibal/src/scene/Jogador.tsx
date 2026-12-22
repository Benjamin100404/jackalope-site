import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore } from '../store'

const EYE_HEIGHT = 1.6
const PLAYER_RADIUS = 0.34
const ROOM_BOUNDS = { minX: -4.75, maxX: 4.75, minZ: -4.9, maxZ: 4.85 }

interface Box2D {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

// Colisões AABB com mesa, poltronas, mesinhas, mesa de desenho, estantes e móveis
const COLLIDERS: Box2D[] = [
  // Mesa principal
  { minX: -1.12, maxX: 1.12, minZ: -1.92, maxZ: -0.78 },
  // Poltrona atrás da mesa
  { minX: -0.45, maxX: 0.45, minZ: -2.65, maxZ: -1.78 },
  // Chesterfield esquerda + mesinha lenços
  { minX: -2.62, maxX: -1.48, minZ: 0.52, maxZ: 2.34 },
  // Chesterfield direita + mesinha livro
  { minX: 1.48, maxX: 2.62, minZ: 0.52, maxZ: 2.34 },
  // Mesa de desenho + luminária
  { minX: -3.95, maxX: -2.05, minZ: -2.92, maxZ: -1.82 },
  // Lareira
  { minX: -2.55, maxX: -0.25, minZ: -5.4, maxZ: -4.78 },
  // Armoire + estante vidro + cômoda na parede esquerda
  { minX: -5.2, maxX: -4.05, minZ: -4.2, maxZ: 2.0 },
  // Sofá azul claro + estante parede direita
  { minX: 3.9, maxX: 5.2, minZ: -3.5, maxZ: 2.0 },
  // Mesinha redonda canto fundo-direito
  { minX: 2.35, maxX: 4.15, minZ: -5.05, maxZ: -3.85 },
  // Chaise azul-marinho sob as janelas
  { minX: -1.15, maxX: 1.15, minZ: 4.22, maxZ: 5.3 },
]

function resolveCollisions(x: number, z: number): [number, number] {
  let rx = THREE.MathUtils.clamp(x, ROOM_BOUNDS.minX + PLAYER_RADIUS, ROOM_BOUNDS.maxX - PLAYER_RADIUS)
  let rz = THREE.MathUtils.clamp(z, ROOM_BOUNDS.minZ + PLAYER_RADIUS, ROOM_BOUNDS.maxZ - PLAYER_RADIUS)

  for (const b of COLLIDERS) {
    const cx = THREE.MathUtils.clamp(rx, b.minX, b.maxX)
    const cz = THREE.MathUtils.clamp(rz, b.minZ, b.maxZ)
    const dx = rx - cx
    const dz = rz - cz
    const distSq = dx * dx + dz * dz
    if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq)
        const push = PLAYER_RADIUS - dist
        rx += (dx / dist) * push
        rz += (dz / dist) * push
      } else {
        // Dentro da caixa: empurra pela menor penetração
        const dLeft = Math.abs(rx - b.minX)
        const dRight = Math.abs(b.maxX - rx)
        const dFront = Math.abs(b.maxZ - rz)
        const dBack = Math.abs(rz - b.minZ)
        const m = Math.min(dLeft, dRight, dFront, dBack)
        if (m === dLeft) rx = b.minX - PLAYER_RADIUS
        else if (m === dRight) rx = b.maxX + PLAYER_RADIUS
        else if (m === dFront) rz = b.maxZ + PLAYER_RADIUS
        else rz = b.minZ - PLAYER_RADIUS
      }
    }
  }
  return [rx, rz]
}

const PRESETS = {
  entrance: { pos: new THREE.Vector3(0, EYE_HEIGHT, 3.65), yaw: 0, pitch: -0.05 },
  desk: { pos: new THREE.Vector3(0, EYE_HEIGHT, -0.18), yaw: 0, pitch: -0.42 },
}

export function Jogador() {
  const { camera, gl } = useThree()
  const entered = useStore((s) => s.entered)
  const lightboxSlotId = useStore((s) => s.lightboxSlotId)
  const ownerModalOpen = useStore((s) => s.ownerModalOpen)
  const cameraTarget = useStore((s) => s.cameraTarget)
  const goToPreset = useStore((s) => s.goToPreset)
  const setSceneReady = useStore((s) => s.setSceneReady)

  const keysRef = useRef({ fwd: false, back: false, left: false, right: false })
  const velRef = useRef(new THREE.Vector3())
  const yawRef = useRef(PRESETS.entrance.yaw)
  const pitchRef = useRef(PRESETS.entrance.pitch)
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  })
  const touchLookIdRef = useRef<number | null>(null)
  const bobPhaseRef = useRef(0)

  // Posição inicial: perto da entrada olhando para a mesa
  useEffect(() => {
    camera.position.copy(PRESETS.entrance.pos)
    camera.rotation.order = 'YXZ'
    camera.rotation.set(pitchRef.current, yawRef.current, 0)
    setSceneReady()
  }, [camera, setSceneReady])

  // Controles de teclado + arrastar mouse para olhar (sem prender o usuário)
  useEffect(() => {
    const dom = gl.domElement

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.code === 'KeyW' || e.code === 'ArrowUp') keysRef.current.fwd = true
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keysRef.current.back = true
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keysRef.current.left = true
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keysRef.current.right = true
      if (e.code === 'Escape' && document.pointerLockElement === dom) {
        document.exitPointerLock()
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') keysRef.current.fwd = false
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keysRef.current.back = false
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keysRef.current.left = false
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keysRef.current.right = false
    }
    const onBlur = () => {
      keysRef.current = { fwd: false, back: false, left: false, right: false }
      dragRef.current.active = false
    }

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button === 0) {
        dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY }
      }
    }
    const onPointerMove = (e: PointerEvent) => {
      const state = useStore.getState()
      if (!state.entered || state.lightboxSlotId || state.ownerModalOpen) return
      if (document.pointerLockElement === dom) {
        yawRef.current -= e.movementX * 0.0022
        pitchRef.current = THREE.MathUtils.clamp(pitchRef.current - e.movementY * 0.0022, -1.15, 0.85)
        if (state.cameraTarget) state.goToPreset(null)
      } else if (dragRef.current.active && e.pointerType === 'mouse') {
        const dx = e.clientX - dragRef.current.lastX
        const dy = e.clientY - dragRef.current.lastY
        dragRef.current.lastX = e.clientX
        dragRef.current.lastY = e.clientY
        yawRef.current -= dx * 0.0042
        pitchRef.current = THREE.MathUtils.clamp(pitchRef.current - dy * 0.0036, -1.15, 0.85)
        if (Math.abs(dx) + Math.abs(dy) > 2 && state.cameraTarget) state.goToPreset(null)
      }
    }
    const onPointerUp = () => {
      dragRef.current.active = false
    }

    // Touch para olhar no celular (fora da área do joystick)
    const onTouchStart = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.clientX > window.innerWidth * 0.34 && touchLookIdRef.current === null) {
          touchLookIdRef.current = t.identifier
          dragRef.current = { active: true, lastX: t.clientX, lastY: t.clientY }
        }
      }
    }
    const onTouchMove = (e: TouchEvent) => {
      if (touchLookIdRef.current === null) return
      const state = useStore.getState()
      if (!state.entered || state.lightboxSlotId || state.ownerModalOpen) return
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === touchLookIdRef.current) {
          const dx = t.clientX - dragRef.current.lastX
          const dy = t.clientY - dragRef.current.lastY
          dragRef.current.lastX = t.clientX
          dragRef.current.lastY = t.clientY
          yawRef.current -= dx * 0.0052
          pitchRef.current = THREE.MathUtils.clamp(pitchRef.current - dy * 0.0045, -1.15, 0.85)
          if (state.cameraTarget) state.goToPreset(null)
        }
      }
    }
    const onTouchEnd = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier === touchLookIdRef.current) {
          touchLookIdRef.current = null
          dragRef.current.active = false
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    dom.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    dom.addEventListener('touchstart', onTouchStart, { passive: true })
    dom.addEventListener('touchmove', onTouchMove, { passive: true })
    dom.addEventListener('touchend', onTouchEnd)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      dom.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      dom.removeEventListener('touchstart', onTouchStart)
      dom.removeEventListener('touchmove', onTouchMove)
      dom.removeEventListener('touchend', onTouchEnd)
    }
  }, [gl])

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const blocked = !entered || Boolean(lightboxSlotId) || ownerModalOpen

    // Voo suave para atalho ("Ir até a mesa" / "Voltar à entrada")
    if (cameraTarget && !blocked) {
      const target = PRESETS[cameraTarget]
      const k = 1 - Math.exp(-dt * 4.2)
      camera.position.lerp(target.pos, k)
      // Interpolação suave do ângulo
      let dyaw = target.yaw - yawRef.current
      while (dyaw > Math.PI) dyaw -= Math.PI * 2
      while (dyaw < -Math.PI) dyaw += Math.PI * 2
      yawRef.current += dyaw * k
      pitchRef.current += (target.pitch - pitchRef.current) * k
      camera.rotation.set(pitchRef.current, yawRef.current, 0)
      if (camera.position.distanceTo(target.pos) < 0.03 && Math.abs(dyaw) < 0.02) {
        goToPreset(null)
      }
      return
    }

    const keys = keysRef.current
    const joy = useStore.getState().joystick
    let moveZ = 0
    let moveX = 0
    if (!blocked) {
      moveZ = (keys.fwd ? 1 : 0) - (keys.back ? 1 : 0) - joy.y
      moveX = (keys.right ? 1 : 0) - (keys.left ? 1 : 0) + joy.x
    }

    const speed = 2.65
    const desired = new THREE.Vector3()
    if (Math.abs(moveZ) > 0.01 || Math.abs(moveX) > 0.01) {
      if (cameraTarget) goToPreset(null)
      const fwd = new THREE.Vector3(-Math.sin(yawRef.current), 0, -Math.cos(yawRef.current))
      const right = new THREE.Vector3(Math.cos(yawRef.current), 0, -Math.sin(yawRef.current))
      desired.addScaledVector(fwd, moveZ).addScaledVector(right, moveX)
      if (desired.lengthSq() > 1) desired.normalize()
      desired.multiplyScalar(speed)
    }

    // Aceleração e desaceleração suaves
    const damping = desired.lengthSq() > 0 ? 7.5 : 8.5
    velRef.current.lerp(desired, 1 - Math.exp(-dt * damping))

    const nextX = camera.position.x + velRef.current.x * dt
    const nextZ = camera.position.z + velRef.current.z * dt
    const [rx, rz] = resolveCollisions(nextX, nextZ)

    const planarSpeed = Math.hypot(velRef.current.x, velRef.current.z)
    if (planarSpeed > 0.08) {
      bobPhaseRef.current += dt * planarSpeed * 3.2
    }
    const bob = Math.sin(bobPhaseRef.current * 2) * Math.min(planarSpeed / speed, 1) * 0.018

    camera.position.set(rx, EYE_HEIGHT + bob, rz)
    camera.rotation.set(pitchRef.current, yawRef.current, 0)
  })

  return null
}
