import { useEffect, useRef } from 'react'
import * as THREE from 'three'

function textTexture(text: string, bg: string, fg: string, w = 512, h = 160) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const ctx = c.getContext('2d')!
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = fg; ctx.lineWidth = 10; ctx.strokeRect(14, 14, w - 28, h - 28)
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.font = `700 ${text.length > 14 ? 52 : 68}px "Hind Siliguri", sans-serif`
  ctx.fillText(text, w / 2, h / 2 + 4)
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
const mat = (color: number, rough = 0.9) => new THREE.MeshStandardMaterial({ color, roughness: rough })
function box(w: number, h: number, d: number, color: number, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color))
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true
  return m
}
function cow(bodyColor: number, patchColor: number) {
  const g = new THREE.Group()
  const body = box(1.5, 0.85, 0.8, bodyColor, 0, 0.95, 0); g.add(body)
  g.add(box(0.55, 0.5, 0.55, patchColor, -0.25, 1.05, 0.42))
  const head = box(0.5, 0.55, 0.5, bodyColor, 1.0, 1.15, 0); g.add(head)
  g.add(box(0.28, 0.3, 0.42, 0xf2c9b8, 1.32, 0.98, 0))
  for (const [x, z] of [[-0.55, 0.28], [0.55, 0.28], [-0.55, -0.28], [0.55, -0.28]])
    g.add(box(0.18, 0.75, 0.18, bodyColor, x, 0.38, z))
  g.add(box(0.08, 0.7, 0.08, patchColor, -0.82, 0.85, 0))
  for (const s of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 6), mat(0xe8dcc8))
    horn.position.set(0.95, 1.52, 0.3 * s); horn.rotation.x = 0.7 * s; g.add(horn)
  }
  return g
}
function chicken(color: number) {
  const g = new THREE.Group()
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), mat(color))
  body.scale.set(1.25, 1, 1); body.position.y = 0.3; body.castShadow = true; g.add(body)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), mat(color))
  head.position.set(0.26, 0.52, 0); g.add(head)
  const comb = box(0.12, 0.1, 0.05, 0xdc2626, 0.26, 0.66, 0); g.add(comb)
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 6), mat(0xf59e0b))
  beak.rotation.z = -Math.PI / 2; beak.position.set(0.42, 0.5, 0); g.add(beak)
  const tail = box(0.22, 0.26, 0.06, color, -0.3, 0.48, 0); tail.rotation.z = 0.6; g.add(tail)
  return g
}
function goat() {
  const g = new THREE.Group()
  g.add(box(0.85, 0.55, 0.45, 0xf5f0e6, 0, 0.72, 0))
  g.add(box(0.32, 0.4, 0.32, 0xf5f0e6, 0.58, 0.95, 0))
  g.add(box(0.2, 0.22, 0.26, 0xe7d8c4, 0.8, 0.82, 0))
  for (const [x, z] of [[-0.3, 0.16], [0.3, 0.16], [-0.3, -0.16], [0.3, -0.16]])
    g.add(box(0.1, 0.55, 0.1, 0xe7d8c4, x, 0.28, z))
  for (const s of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.28, 6), mat(0xcbb99b))
    horn.position.set(0.52, 1.25, 0.14 * s); horn.rotation.z = 0.5; g.add(horn)
  }
  return g
}
function tree(scale = 1) {
  const g = new THREE.Group()
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.1, 7), mat(0x7c4a2d))
  trunk.position.y = 0.55; trunk.castShadow = true; g.add(trunk)
  const greens = [0x2f9e44, 0x37b24d, 0x40c057]
  ;[[0, 1.7, 0, 0.85], [0.45, 1.35, 0.15, 0.55], [-0.45, 1.4, -0.1, 0.6]].forEach(([x, y, z, r], i) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat(greens[i % 3]))
    s.position.set(x, y, z); s.castShadow = true; g.add(s)
  })
  g.scale.setScalar(scale)
  return g
}

export default function Farm3D({ farmName }: { farmName: string }) {
  const hostRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const host = hostRef.current; if (!host) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
    host.appendChild(renderer.domElement)
    const scene = new THREE.Scene()
    scene.fog = new THREE.Fog(0xcfe8d8, 26, 46)
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)
    camera.position.set(0, 7.5, 17.5); camera.lookAt(0, 1.2, 0)

    scene.add(new THREE.HemisphereLight(0xfff6e5, 0x5da864, 1.05))
    const sun = new THREE.DirectionalLight(0xffe3b3, 2.1)
    sun.position.set(9, 14, 7); sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.camera.left = -14; sun.shadow.camera.right = 14
    sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -14
    scene.add(sun)

    // Ground + field patches + path + pond
    const ground = new THREE.Mesh(new THREE.CircleGeometry(15, 48), mat(0x57b368, 1))
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground)
    const patch = (w: number, d: number, color: number, x: number, z: number, rot = 0) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(color, 1))
      p.rotation.x = -Math.PI / 2; p.rotation.z = rot; p.position.set(x, 0.02, z); p.receiveShadow = true; scene.add(p)
    }
    patch(7, 4.5, 0x74c69d, -6.5, 3.5, 0.2); patch(6, 4, 0x95d5a2, 6.8, 4, -0.15)
    patch(5, 3.4, 0xd9c07a, 6.5, -4.5, 0.1); patch(2.2, 11, 0xe8dcc0, 0, 2.5)
    const pond = new THREE.Mesh(new THREE.CircleGeometry(2.1, 32),
      new THREE.MeshStandardMaterial({ color: 0x38b6c9, roughness: 0.15, metalness: 0.1 }))
    pond.rotation.x = -Math.PI / 2; pond.position.set(-6.8, 0.04, -3.4); pond.scale.set(1.25, 0.8, 1); scene.add(pond)

    // Barn with farm name
    const barn = new THREE.Group(); barn.position.set(-3.6, 0, -3.2); barn.rotation.y = 0.32
    barn.add(box(4.6, 2.7, 3.4, 0xb3401f, 0, 1.35, 0))
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 3.1, 2.0, 4, 1), mat(0x7c2d12))
    roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.78); roof.position.y = 3.65; roof.castShadow = true; barn.add(roof)
    barn.add(box(1.5, 1.9, 0.12, 0xfff7ed, 0, 0.95, 1.72))
    barn.add(box(1.3, 1.7, 0.14, 0x9a3412, 0, 0.9, 1.74))
    const barnSign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85),
      new THREE.MeshStandardMaterial({ map: textTexture(farmName, '#FFF7ED', '#9A3412'), roughness: 0.7 }))
    barnSign.position.set(0, 2.45, 1.73); barn.add(barnSign)
    for (const x of [-1.6, 1.6]) barn.add(box(0.7, 0.7, 0.1, 0xfde68a, x, 1.5, 1.72))
    scene.add(barn)

    // Silo
    const silo = new THREE.Group(); silo.position.set(1.8, 0, -4.6)
    const siloBody = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 4.6, 20), mat(0xd6d3d1, 0.45))
    siloBody.position.y = 2.3; siloBody.castShadow = true; silo.add(siloBody)
    const siloTop = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.9, 20), mat(0xc2410c, 0.6))
    siloTop.position.y = 5.05; siloTop.castShadow = true; silo.add(siloTop)
    scene.add(silo)

    // Small fixed signboard at path entrance
    const sign = new THREE.Group(); sign.position.set(2.6, 0, 5.6); sign.rotation.y = -0.18
    for (const x of [-0.85, 0.85]) sign.add(box(0.12, 1.15, 0.12, 0x7c4a2d, x, 0.57, 0))
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.72, 0.09),
      [mat(0x7c4a2d), mat(0x7c4a2d), mat(0x7c4a2d), mat(0x7c4a2d),
       new THREE.MeshStandardMaterial({ map: textTexture(farmName, '#1C1917', '#FDBA74', 640, 200), roughness: 0.7 }),
       mat(0x7c4a2d)])
    board.position.y = 1.35; board.castShadow = true; sign.add(board)
    scene.add(sign)

    // Fence
    const fence = new THREE.Group()
    for (let i = 0; i <= 10; i++) {
      fence.add(box(0.12, 0.85, 0.12, 0xa9744f, -6 + i * 1.2, 0.42, 0))
    }
    fence.add(box(12.2, 0.1, 0.06, 0xbf8a5e, 0, 0.68, 0)); fence.add(box(12.2, 0.1, 0.06, 0xbf8a5e, 0, 0.35, 0))
    fence.position.set(0, 0, 7.6); scene.add(fence)

    // Animals
    const animals: { g: THREE.Group; baseY: number; speed: number; phase: number; wander: number; cx: number; cz: number }[] = []
    const addAnimal = (g: THREE.Group, x: number, z: number, rot: number, speed: number, wander: number) => {
      g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g)
      animals.push({ g, baseY: 0, speed, phase: Math.random() * 6.28, wander, cx: x, cz: z })
    }
    addAnimal(cow(0xffffff, 0x44403c), 4.6, 0.6, -0.6, 0.5, 0.7)
    addAnimal(cow(0xb07a4a, 0x8a5a33), 6.4, -1.6, 2.4, 0.42, 0.6)
    addAnimal(cow(0xf5f0e6, 0xc2410c), -1.2, 2.2, 0.9, 0.38, 0.5)
    addAnimal(goat(), -4.4, 1.8, 0.7, 0.9, 0.9)
    addAnimal(goat(), -3.2, 3.1, -1.9, 1.0, 0.8)
    const chickenColors = [0xffffff, 0xf59e0b, 0xb45309, 0xfde68a, 0xffffff, 0x92400e]
    chickenColors.forEach((c, i) => addAnimal(chicken(c), 2.8 + (i % 3) * 1.1, 3.4 + Math.floor(i / 3) * 1.2, i * 1.1, 1.6, 1.1))
    addAnimal(chicken(0xffffff), -5.6, -1.4, 2.2, 1.4, 0.7) // duck-like by pond

    // Trees + bushes + hay
    ;[[-8.5, 0.5, 1.25], [8.6, -0.5, 1.35], [8.2, 3.2, 1], [-8.8, -5.5, 1.15], [4.5, -6.8, 1.2], [-1.5, -7.2, 1.05], [10, 5.5, 0.9], [-10, 5, 0.95]]
      .forEach(([x, z, s]) => { const tr = tree(s); tr.position.set(x, 0, z); scene.add(tr) })
    for (let i = 0; i < 14; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.32 + Math.random() * 0.25, 9, 7), mat(i % 2 ? 0x40916c : 0x52b788))
      const ang = Math.random() * 6.28, rad = 8.5 + Math.random() * 4.5
      b.position.set(Math.cos(ang) * rad, 0.3, Math.sin(ang) * rad * 0.72); b.castShadow = true; scene.add(b)
    }
    for (const [x, z] of [[5.6, -4.2], [6.7, -3.4]]) {
      const hay = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 14), mat(0xe3b505, 1))
      hay.rotation.z = Math.PI / 2; hay.position.set(x, 0.55, z); hay.castShadow = true; scene.add(hay)
    }
    // Clouds + sun disc
    const clouds: THREE.Group[] = []
    for (let i = 0; i < 4; i++) {
      const cl = new THREE.Group()
      ;[[0, 0, 0, 0.9], [0.9, -0.12, 0, 0.65], [-0.9, -0.1, 0, 0.7]].forEach(([x, y, z, r]) => {
        const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10),
          new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.92 }))
        s.position.set(x, y, z); s.scale.y = 0.55; cl.add(s)
      })
      cl.position.set(-11 + i * 6.5, 7.6 + (i % 2), -8 - i)
      scene.add(cl); clouds.push(cl)
    }
    const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(1.15, 32),
      new THREE.MeshBasicMaterial({ color: 0xffd166 }))
    sunDisc.position.set(10.5, 8.6, -13); scene.add(sunDisc)

    let targetX = 0, targetY = 0
    const onPointer = (e: PointerEvent) => {
      const r = host.getBoundingClientRect()
      targetX = ((e.clientX - r.left) / r.width - 0.5) * 2
      targetY = ((e.clientY - r.top) / r.height - 0.5) * 2
    }
    host.addEventListener('pointermove', onPointer)

    const resize = () => {
      const w = host.clientWidth || 600, h = host.clientHeight || 340
      renderer.setSize(w, h); camera.aspect = w / h
      camera.position.z = w < 520 ? 21 : 17.5
      camera.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize); ro.observe(host)

    let raf = 0; const clock = new THREE.Clock(); let visible = true
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting }, { threshold: 0.02 })
    io.observe(host)
    const animate = () => {
      raf = requestAnimationFrame(animate)
      if (!visible) return
      const t = clock.getElapsedTime()
      if (!reduced) {
        for (const a of animals) {
          a.g.position.y = Math.abs(Math.sin(t * a.speed * 2 + a.phase)) * 0.06
          a.g.position.x = a.cx + Math.sin(t * a.speed * 0.35 + a.phase) * a.wander
          a.g.position.z = a.cz + Math.cos(t * a.speed * 0.28 + a.phase) * a.wander * 0.6
          a.g.rotation.y += Math.sin(t * 0.4 + a.phase) * 0.0016
        }
        clouds.forEach((cl, i) => { cl.position.x += 0.004 + i * 0.0012; if (cl.position.x > 15) cl.position.x = -15 })
        pond.scale.set(1.25 + Math.sin(t * 1.4) * 0.015, 0.8 + Math.cos(t * 1.4) * 0.01, 1)
      }
      camera.position.x += (targetX * 1.6 - camera.position.x) * 0.04
      camera.position.y += (7.5 - targetY * 0.9 - camera.position.y) * 0.04
      camera.lookAt(0, 1.2, 0)
      renderer.render(scene, camera)
    }
    animate()
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect()
      host.removeEventListener('pointermove', onPointer)
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh
        mesh.geometry?.dispose()
        const m = mesh.material as THREE.Material | THREE.Material[] | undefined
        if (Array.isArray(m)) m.forEach((x) => x.dispose()); else m?.dispose()
      })
      renderer.dispose(); host.removeChild(renderer.domElement)
    }
  }, [farmName])
  return <div ref={hostRef} className="absolute inset-0" role="img" aria-label={farmName} />
}
