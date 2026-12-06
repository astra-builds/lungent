import * as THREE from 'three'
import { buildShapes } from './shapes'
import { particleVertex, particleFragment, lineVertex, lineFragment, skyVertex, skyFragment } from './shaders'
import type { Live, View } from '../scenes'

const FOV = 35
const DISTANCE = 5
const HALF_HEIGHT = Math.tan((FOV * Math.PI) / 360) * DISTANCE

export interface Stage {
  render: (view: View, live: Live, time: number, dt: number) => void
  dispose: () => void
}

export function createStage(canvas: HTMLCanvasElement, { reduced }: { reduced: boolean }): Stage {
  // Colours are authored in sRGB and written straight out by these custom shaders.
  THREE.ColorManagement.enabled = false
  // Without graphics hardware, drawing this in software would stall the whole page,
  // so refuse it and let the app fall back to a still background.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true })
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace
  // Some browsers accept the request above and still emulate the graphics card on the processor.
  const gl = renderer.getContext()
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const driver = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(driver)) {
    renderer.dispose()
    throw new Error(`Software graphics (${driver})`)
  }
  const compact = window.innerWidth < 820
  const shapes = buildShapes(compact ? 24000 : 52000)
  let maxRatio = Math.min(window.devicePixelRatio, compact ? 1.5 : 1.6)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 40)
  camera.position.z = DISTANCE

  const shared = {
    uTime: { value: 0 }, uBreath: { value: 0 }, uGrow: { value: 0 }, uPulse: { value: -1 },
    uAspect: { value: 1 }, uDeep: { value: new THREE.Color() }, uTissue: { value: new THREE.Color() },
    uSpark: { value: new THREE.Color() },
  }
  const uniforms = {
    ...shared,
    uScene: { value: 0 }, uSoot: { value: 0 }, uVoice: { value: 0 }, uDust: { value: 0.5 }, uSmog: { value: 0.5 },
    uPixel: { value: 10 }, uFocus: { value: DISTANCE }, uPointer: { value: new THREE.Vector2(9, 9) },
    uPointerPower: { value: 0 }, uFade: { value: 0 }, uInk: { value: 0 }, uCalm: { value: reduced ? 0 : 1 },
  }
  const blend = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }

  const geometry = new THREE.BufferGeometry()
  const attribute = (name: string, data: Float32Array, size: number) => geometry.setAttribute(name, new THREE.BufferAttribute(data, size))
  attribute('position', shapes.position, 3)
  attribute('aOrb', shapes.orb, 3)
  attribute('aAir', shapes.air, 3)
  attribute('aSacs', shapes.sacs, 3)
  attribute('aInfo', shapes.info, 4)
  const particleMaterial = new THREE.ShaderMaterial({ uniforms, vertexShader: particleVertex, fragmentShader: particleFragment, ...blend })
  const points = new THREE.Points(geometry, particleMaterial)
  points.frustumCulled = false

  const lineGeometry = new THREE.BufferGeometry()
  lineGeometry.setAttribute('position', new THREE.BufferAttribute(shapes.lines.position, 3))
  lineGeometry.setAttribute('aGen', new THREE.BufferAttribute(shapes.lines.gen, 1))
  const lineUniforms = { ...shared, uLine: { value: 0 } }
  const lineMaterial = new THREE.ShaderMaterial({ uniforms: lineUniforms, vertexShader: lineVertex, fragmentShader: lineFragment, ...blend })
  const lines = new THREE.LineSegments(lineGeometry, lineMaterial)
  lines.frustumCulled = false

  const skyUniforms = {
    uTop: { value: new THREE.Color() }, uBottom: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() },
    uGlowAt: { value: new THREE.Vector2(0.7, 0.5) }, uAspect: shared.uAspect, uBreath: shared.uBreath, uTime: shared.uTime,
  }
  const skyMaterial = new THREE.ShaderMaterial({ uniforms: skyUniforms, vertexShader: skyVertex, fragmentShader: skyFragment, depthTest: false, depthWrite: false })
  const skyGeometry = new THREE.PlaneGeometry(2, 2)
  const sky = new THREE.Mesh(skyGeometry, skyMaterial)
  sky.frustumCulled = false
  sky.renderOrder = -1

  const body = new THREE.Group()
  body.add(lines, points)
  scene.add(sky, body)

  const pointer = { tx: 9, ty: 9, sx: 0, sy: 0, power: 0 }
  const onMove = (e: PointerEvent) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1
    pointer.ty = 1 - (e.clientY / window.innerHeight) * 2
    pointer.power = e.pointerType === 'mouse' ? 1 : 0.4
  }
  const onLeave = () => { pointer.power = 0 }
  window.addEventListener('pointermove', onMove, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)

  function resize() {
    const w = window.innerWidth
    const h = window.innerHeight
    renderer.setPixelRatio(maxRatio)
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    shared.uAspect.value = w / h
    uniforms.uPixel.value = Math.max(h, 620) * maxRatio * 0.0128
  }
  window.addEventListener('resize', resize)
  resize()

  // Drop resolution once if the machine cannot hold a smooth frame rate.
  let slow = 0
  let frames = 0
  function watchPerformance(dt: number) {
    if (maxRatio <= 1 || frames > 400) return
    frames++
    if (frames > 60 && dt > 0.045) slow++
    if (slow > 90) { maxRatio = 1; resize() }
  }

  const ease = (dt: number, speed: number) => 1 - Math.exp(-dt * speed)

  function render(view: View, live: Live, time: number, dt: number) {
    watchPerformance(dt)
    const k = ease(dt, 6)
    pointer.sx += ((Math.abs(pointer.tx) > 1 ? 0 : pointer.tx) - pointer.sx) * ease(dt, 3)
    pointer.sy += ((Math.abs(pointer.ty) > 1 ? 0 : pointer.ty) - pointer.sy) * ease(dt, 3)
    uniforms.uPointer.value.set(pointer.tx, pointer.ty)
    uniforms.uPointerPower.value += (pointer.power - uniforms.uPointerPower.value) * k

    shared.uTime.value = reduced ? 3 : time
    shared.uBreath.value = live.breath
    shared.uPulse.value = live.pulse
    shared.uGrow.value = live.grow
    uniforms.uScene.value = view.scene
    uniforms.uSoot.value += (view.soot - uniforms.uSoot.value) * ease(dt, 4)
    uniforms.uVoice.value += (live.voice - uniforms.uVoice.value) * ease(dt, 8)
    uniforms.uDust.value += (live.dust - uniforms.uDust.value) * ease(dt, 2.5)
    uniforms.uSmog.value += (live.smog - uniforms.uSmog.value) * ease(dt, 2.5)
    uniforms.uFade.value = view.fade
    uniforms.uInk.value = view.ink
    const blending = view.ink > 0.5 ? THREE.NormalBlending : THREE.AdditiveBlending
    particleMaterial.blending = blending
    lineMaterial.blending = blending
    lineUniforms.uLine.value = view.line * view.fade * Math.max(0, 1 - view.scene, view.scene - 3)

    shared.uDeep.value.fromArray(view.deep)
    shared.uTissue.value.fromArray(view.tissue)
    shared.uSpark.value.fromArray(view.spark)
    skyUniforms.uTop.value.fromArray(view.top)
    skyUniforms.uBottom.value.fromArray(view.bottom)
    skyUniforms.uGlow.value.fromArray(view.glow)
    skyUniforms.uGlowAt.value.set(view.glowX, view.glowY)

    body.position.set(view.x * HALF_HEIGHT * camera.aspect, view.y * HALF_HEIGHT, 0)
    body.scale.setScalar(view.scale)
    const sway = reduced ? 0 : Math.sin(time * 0.17) * 0.14
    body.rotation.y = view.turn + sway + pointer.sx * 0.28
    body.rotation.x = -pointer.sy * 0.09
    renderer.render(scene, camera)
  }

  function dispose() {
    window.removeEventListener('resize', resize)
    window.removeEventListener('pointermove', onMove)
    document.documentElement.removeEventListener('pointerleave', onLeave)
    ;[geometry, lineGeometry, skyGeometry, particleMaterial, lineMaterial, skyMaterial].forEach((item) => item.dispose())
    renderer.dispose()
  }

  return { render, dispose }
}
