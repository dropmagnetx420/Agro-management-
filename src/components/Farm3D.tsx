import { useEffect, useRef, useState } from 'react'

/**
 * Procedural low-poly 3D farm (Three.js, lazy-loaded).
 * Falls back to a painted gradient scene if WebGL is unavailable.
 */
export default function Farm3D({ className = '', interactive = true, onReady, farmName = 'বিশ্বাস এগ্রো' }: { className?: string; interactive?: boolean; onReady?: () => void; farmName?: string }) {
  const onReadyRef = useRef(onReady)
  onReadyRef.current = onReady
  const mountRef = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let disposed = false
    let cleanup = () => undefined

    ;(async () => {
      try {
        const THREE = await import('three')
        const mount = mountRef.current
        if (!mount || disposed) return

        const smallScreen = window.matchMedia('(max-width: 767px)').matches
        const renderer = new THREE.WebGLRenderer({ antialias: !smallScreen, alpha: true, powerPreference: 'low-power' })
        // Mobile: cap pixel ratio + no shadow maps (big GPU/battery saving).
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, smallScreen ? 1.5 : 1.75))
        renderer.shadowMap.enabled = !smallScreen
        renderer.shadowMap.type = THREE.PCFSoftShadowMap
        mount.appendChild(renderer.domElement)

        const scene = new THREE.Scene()
        scene.fog = new THREE.Fog(0xd8ecd2, 42, 95)
        const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 200)
        // Standard framing: whole farm + entrance signboard stay
        // inside the frame (nothing cropped), on every screen size.
        let camDist = 25
        camera.position.set(17, 12, 19)

        const hemi = new THREE.HemisphereLight(0xeaf6ff, 0x5f8f4e, 1.05)
        scene.add(hemi)
        const sun = new THREE.DirectionalLight(0xfff1c4, 2.2)
        sun.position.set(16, 24, 10)
        sun.castShadow = !smallScreen
        sun.shadow.mapSize.set(smallScreen ? 512 : 1024, smallScreen ? 512 : 1024)
        sun.shadow.camera.left = -22; sun.shadow.camera.right = 22
        sun.shadow.camera.top = 22; sun.shadow.camera.bottom = -22
        scene.add(sun)

        const mat = (color: number, rough = 0.9) =>
          new THREE.MeshStandardMaterial({ color, roughness: rough, flatShading: true })
        const box = (w: number, h: number, d: number, color: number, x = 0, y = 0, z = 0) => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color))
          m.position.set(x, y, z)
          m.castShadow = true; m.receiveShadow = true
          return m
        }
        const cyl = (rt: number, rb: number, h: number, color: number, x = 0, y = 0, z = 0, seg = 10) => {
          const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color))
          m.position.set(x, y, z)
          m.castShadow = true; m.receiveShadow = true
          return m
        }
        const ball = (r: number, color: number, x = 0, y = 0, z = 0) => {
          const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat(color))
          m.position.set(x, y, z)
          m.castShadow = true
          return m
        }

        const farm = new THREE.Group()
        scene.add(farm)

        // ground: layered discs = fields
        const ground = cyl(17, 18.5, 1.6, 0x6db35a, 0, -0.8, 0, 48)
        ground.receiveShadow = true
        farm.add(ground)
        const field = cyl(9.5, 9.5, 0.12, 0x8fce6e, -5.5, 0.06, 4.5, 36)
        farm.add(field)
        const cropPatch = box(8.5, 0.14, 5.5, 0x4e9a3d, 6.8, 0.07, 6.2)
        farm.add(cropPatch)
        for (let i = 0; i < 5; i++) farm.add(box(8.5, 0.1, 0.5, 0x3d7d2e, 6.8, 0.16, 4.1 + i * 1.05))
        const path = box(2.2, 0.1, 15, 0xe3d3a8, 0.6, 0.05, 3.5)
        path.rotation.y = 0.22
        farm.add(path)
        // pond
        const pond = cyl(3.1, 3.1, 0.14, 0x5db8d6, -8.6, 0.08, -4.6, 28)
        pond.material = new THREE.MeshStandardMaterial({ color: 0x5db8d6, roughness: 0.25, metalness: 0.1 })
        farm.add(pond)
        farm.add(cyl(3.45, 3.45, 0.08, 0xe3d3a8, -8.6, 0.03, -4.6, 28))

        // barn / shed
        const barn = new THREE.Group()
        barn.position.set(-4.6, 0, -6.4)
        barn.rotation.y = 0.35
        barn.add(box(7, 3.6, 4.6, 0xa34a2e, 0, 1.8, 0))
        const roof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 2.4, 4), mat(0x7c2d12))
        roof.position.y = 4.8; roof.rotation.y = Math.PI / 4; roof.scale.set(1.18, 1, 0.82)
        roof.castShadow = true
        barn.add(roof)
        barn.add(box(1.9, 2.6, 0.18, 0x5d2d1d, 0, 1.3, 2.36))
        barn.add(box(1.1, 1.1, 0.16, 0xffe9a8, -2.2, 2.3, 2.36))
        barn.add(box(1.1, 1.1, 0.16, 0xffe9a8, 2.2, 2.3, 2.36))
        barn.add(box(7.3, 0.35, 4.9, 0xf3ead8, 0, 3.65, 0))
        farm.add(barn)
        // silo
        const silo = new THREE.Group()
        silo.position.set(1.8, 0, -8.2)
        silo.add(cyl(1.35, 1.35, 6.4, 0xd8dde2, 0, 3.2, 0, 18))
        const siloTop = new THREE.Mesh(new THREE.ConeGeometry(1.55, 1.5, 18), mat(0x9aa5ad))
        siloTop.position.y = 7.1; siloTop.castShadow = true
        silo.add(siloTop)
        farm.add(silo)
        // poultry shed
        const coop = new THREE.Group()
        coop.position.set(8.4, 0, -3.4)
        coop.rotation.y = -0.5
        coop.add(box(5.4, 2.2, 3.4, 0xe8dcc3, 0, 1.1, 0))
        const coopRoof = box(5.9, 0.3, 4, 0x9a3412, 0, 2.45, 0)
        coopRoof.rotation.z = 0.1
        coop.add(coopRoof)
        for (let i = 0; i < 4; i++) coop.add(box(0.8, 0.9, 0.14, 0x8a6b45, -1.9 + i * 1.25, 1.2, 1.74))
        farm.add(coop)

        // fences
        const fenceMat = mat(0x9a7448)
        const fenceRun = (x1: number, z1: number, x2: number, z2: number) => {
          const len = Math.hypot(x2 - x1, z2 - z1)
          const posts = Math.max(2, Math.round(len / 1.5))
          for (let i = 0; i <= posts; i++) {
            const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.16), fenceMat)
            p.position.set(x1 + ((x2 - x1) * i) / posts, 0.52, z1 + ((z2 - z1) * i) / posts)
            p.castShadow = true
            farm.add(p)
          }
          for (const h of [0.42, 0.82]) {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.11, 0.08), fenceMat)
            rail.position.set((x1 + x2) / 2, h, (z1 + z2) / 2)
            rail.rotation.y = -Math.atan2(z2 - z1, x2 - x1)
            farm.add(rail)
          }
        }
        fenceRun(-12, 1.5, -1, 1.5)
        fenceRun(-12, 1.5, -12, 10.5)
        fenceRun(-12, 10.5, -1, 10.5)
        fenceRun(3.5, -0.5, 12.5, -0.5)
        fenceRun(12.5, -0.5, 12.5, 3.5)

        // trees
        const tree = (x: number, z: number, s = 1) => {
          const g = new THREE.Group()
          g.position.set(x, 0, z)
          g.scale.setScalar(s)
          g.add(cyl(0.22, 0.32, 1.7, 0x7a5230, 0, 0.85, 0, 7))
          g.add(ball(1.5, 0x2e7d32, 0, 2.7, 0))
          g.add(ball(1.05, 0x43a047, 0.85, 2.1, 0.3))
          g.add(ball(0.95, 0x66bb6a, -0.8, 2.25, -0.25))
          farm.add(g)
          return g
        }
        tree(-11.5, -7.5, 1.25); tree(11.8, -7.8, 1.1); tree(12.6, 8.6, 1.3)
        tree(-13, 5.5, 0.95); tree(4.5, -11, 1.05); tree(-2.5, 12.2, 0.9)

        // cows from primitives
        const cow = (x: number, z: number, rot: number, body: number, patch: number) => {
          const g = new THREE.Group()
          g.position.set(x, 0, z)
          g.rotation.y = rot
          const b = box(1.9, 1.05, 0.95, body, 0, 1.12, 0)
          g.add(b)
          g.add(box(0.8, 0.7, 0.06, patch, -0.25, 1.22, 0.5))
          g.add(box(0.55, 0.5, 0.06, patch, 0.55, 0.95, -0.5))
          const head = box(0.62, 0.6, 0.58, body, 1.28, 1.32, 0)
          g.add(head)
          g.add(box(0.34, 0.36, 0.5, 0xe8b4b8, 1.68, 1.14, 0))
          g.add(box(0.1, 0.1, 0.5, 0xf3ead8, 1.15, 1.72, 0.42))
          g.add(box(0.1, 0.1, 0.5, 0xf3ead8, 1.15, 1.72, -0.42))
          g.add(ball(0.16, patch, 1.05, 1.62, 0.42))
          g.add(ball(0.16, patch, 1.05, 1.62, -0.42))
          for (const [lx, lz] of [[-0.75, 0.32], [-0.75, -0.32], [0.75, 0.32], [0.75, -0.32]] as const)
            g.add(cyl(0.11, 0.09, 0.72, body, lx, 0.36, lz, 7))
          const tail = cyl(0.045, 0.045, 0.95, patch, -1.02, 1.05, 0, 6)
          tail.rotation.z = 0.35
          g.add(tail)
          farm.add(g)
          return g
        }
        const cows = [
          cow(-7.5, 6.5, 0.6, 0xf5f1e8, 0x4a3428),
          cow(-4.2, 8.6, -0.4, 0xb5713f, 0x8a5228),
          cow(-9.3, 3.6, 1.9, 0xf5f1e8, 0x2e2a26),
          cow(-2.8, 5.2, 2.6, 0x8a5a34, 0xf5f1e8),
        ]

        // chickens
        const chickens: InstanceType<typeof THREE.Group>[] = []
        const chicken = (x: number, z: number, color: number) => {
          const g = new THREE.Group()
          g.position.set(x, 0, z)
          g.rotation.y = Math.random() * Math.PI * 2
          const bodyM = ball(0.3, color, 0, 0.34, 0)
          bodyM.scale.set(1.25, 0.95, 0.95)
          g.add(bodyM)
          g.add(ball(0.17, color, 0.34, 0.58, 0))
          const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), mat(0xd9a441))
          beak.position.set(0.55, 0.56, 0); beak.rotation.z = -Math.PI / 2
          g.add(beak)
          g.add(ball(0.09, 0xc0392b, 0.32, 0.76, 0))
          const tailM = box(0.3, 0.34, 0.1, color, -0.38, 0.52, 0)
          tailM.rotation.z = 0.7
          g.add(tailM)
          farm.add(g)
          chickens.push(g)
          return g
        }
        const chickenColors = [0xffffff, 0xf3d9a4, 0xc98a4b, 0xffffff, 0xe8e0d0, 0xb5713f, 0xffffff, 0xf3d9a4]
        // Fewer animated objects on small screens (GPU/battery), scene still full.
        ;(smallScreen ? chickenColors.slice(0, 5) : chickenColors)
          .forEach((c, i) => chicken(5.6 + (i % 4) * 1.5, 1.2 + Math.floor(i / 4) * 1.6, c))


        // goats (small, white/brown, curved horns)
        const goat = (x: number, z: number, rot: number, body: number) => {
          const g = new THREE.Group()
          g.position.set(x, 0, z); g.rotation.y = rot
          g.add(box(0.95, 0.55, 0.5, body, 0, 0.62, 0))
          g.add(box(0.34, 0.36, 0.32, body, 0.68, 0.82, 0))
          g.add(box(0.2, 0.18, 0.24, 0xe8b4b8, 0.92, 0.72, 0))
          for (const sgn of [1, -1]) {
            const horn = cyl(0.035, 0.035, 0.42, 0xd8c49a, 0.58, 1.12, 0.16 * sgn, 6)
            horn.rotation.z = 0.9; g.add(horn)
            g.add(ball(0.09, body, 0.55, 0.95, 0.26 * sgn))
          }
          for (const [lx, lz] of [[-0.35, 0.16], [-0.35, -0.16], [0.35, 0.16], [0.35, -0.16]] as const)
            g.add(cyl(0.055, 0.045, 0.42, body, lx, 0.21, lz, 6))
          const gt = cyl(0.03, 0.03, 0.4, body, -0.55, 0.78, 0, 6)
          gt.rotation.z = -0.7; g.add(gt)
          farm.add(g)
          return g
        }
        const goats = [goat(-6.2, 9.8, 0.8, 0xffffff), goat(-3.4, 3.4, -1.2, 0xb5713f), goat(9.8, 5.2, 2.4, 0xf3ead8)]

        // hay bales + sun + clouds
        for (const [x, z] of [[2.2, 8.8], [3.6, 9.6], [-10.8, -1.2]] as const) {
          const bale = cyl(0.62, 0.62, 0.95, 0xe3c26a, x, 0.62, z, 14)
          bale.rotation.z = Math.PI / 2
          farm.add(bale)
        }
        const sunBall = new THREE.Mesh(
          new THREE.IcosahedronGeometry(2.1, 2),
          new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
        )
        sunBall.position.set(-26, 17, -30)
        scene.add(sunBall)
        const clouds: InstanceType<typeof THREE.Group>[] = []
        const cloud = (x: number, y: number, z: number, s: number) => {
          const g = new THREE.Group()
          g.position.set(x, y, z)
          g.scale.setScalar(s)
          const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, transparent: true, opacity: 0.82 })
          for (const [cx, cy, r] of [[0, 0, 1.5], [1.5, -0.25, 1.1], [-1.5, -0.3, 1.05], [0.5, 0.55, 1.05]] as const) {
            const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cm)
            m.position.set(cx, cy, 0)
            m.scale.y = 0.62
            g.add(m)
          }
          scene.add(g)
          clouds.push(g)
        }
        cloud(-14, 13.5, -20, 1.5); cloud(10, 15.5, -24, 1.9)
        if (!smallScreen) cloud(20, 12, -12, 1.2)


        // ---- Entrance signboard with the farm name (canvas texture) ----
        // Planted FIXED in one spot inside the farm (part of the farm
        // group, like a real signboard at the entrance) — it never
        // follows or billboards toward the camera. The farm only
        // sways gently (no full spin, see animate), so the board
        // stays at the front and the name stays readable.
        try {
          await Promise.race([
            document.fonts?.load('900 120px "Hind Siliguri"'),
            new Promise((r) => setTimeout(r, 600)),
          ])
        } catch { /* system font fallback */ }
        if (disposed) return
        const signCanvas = document.createElement('canvas')
        signCanvas.width = 1024; signCanvas.height = 512
        const ctx = signCanvas.getContext('2d')
        if (ctx) {
          // cream board + orange double border
          ctx.fillStyle = '#FAF7F2'; ctx.fillRect(0, 0, 1024, 512)
          ctx.strokeStyle = '#C2410C'; ctx.lineWidth = 26; ctx.strokeRect(20, 20, 984, 472)
          ctx.strokeStyle = '#E8A33D'; ctx.lineWidth = 6; ctx.strokeRect(56, 56, 912, 400)
          // sprout mark
          ctx.strokeStyle = '#2E7D32'; ctx.lineWidth = 16; ctx.lineCap = 'round'
          ctx.beginPath(); ctx.moveTo(512, 150); ctx.quadraticCurveTo(512, 108, 512, 84); ctx.stroke()
          ctx.fillStyle = '#43A047'
          ctx.beginPath(); ctx.ellipse(472, 92, 46, 24, -0.6, 0, Math.PI * 2); ctx.fill()
          ctx.beginPath(); ctx.ellipse(552, 92, 46, 24, 0.6, 0, Math.PI * 2); ctx.fill()
          // farm name (shrink to fit)
          ctx.fillStyle = '#1C1917'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
          let nameSize = 148
          ctx.font = `900 ${nameSize}px "Hind Siliguri", "Noto Sans Bengali", sans-serif`
          while (ctx.measureText(farmName).width > 880 && nameSize > 60) {
            nameSize -= 8
            ctx.font = `900 ${nameSize}px "Hind Siliguri", "Noto Sans Bengali", sans-serif`
          }
          ctx.fillText(farmName, 512, 268)
          // divider + tagline
          ctx.fillStyle = '#C2410C'; ctx.fillRect(392, 356, 240, 8)
          ctx.fillStyle = '#9A3412'
          ctx.font = '700 58px "Hind Siliguri", "Noto Sans Bengali", sans-serif'
          ctx.fillText('খামার থেকে আপনার ঘরে', 512, 420)
          const signTex = new THREE.CanvasTexture(signCanvas)
          signTex.colorSpace = THREE.SRGBColorSpace
          signTex.anisotropy = 4
          const boardSide = mat(0x7a5230)
          const boardFront = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.65 })
          const sign = new THREE.Group()
          const board = new THREE.Mesh(
            new THREE.BoxGeometry(7.6, 3.8, 0.28),
            [boardSide, boardSide, boardSide, boardSide, boardFront, boardSide],
          )
          board.position.y = 3.1
          board.castShadow = true
          sign.add(board)
          // wooden posts + crossbar
          for (const px of [-2.9, 2.9]) sign.add(cyl(0.17, 0.2, 3.4, 0x7a5230, px, 1.2, -0.12, 8))
          sign.add(box(6.6, 0.22, 0.2, 0x8a6238, 0, 1.35, -0.12))
          // little roof cap
          const cap = box(8.1, 0.24, 0.9, 0x9A3412, 0, 5.18, 0)
          cap.rotation.x = 0.12
          sign.add(cap)
          sign.scale.setScalar(0.62) // small, standard signboard — readable, never covers the farm
          // Fixed world spot at the farm entrance (front-right, by the
          // path), angled toward the default camera. Static from here:
          // no per-frame updates, no camera tracking.
          sign.position.set(4.4, 0, 12.2)
          sign.rotation.y = 0.55
          farm.add(sign)

          // ---- Farm name written on the barn (bari) ----
          // Cream board under the barn roof trim, same brand style.
          const barnCanvas = document.createElement('canvas')
          barnCanvas.width = 1024; barnCanvas.height = 224
          const bctx = barnCanvas.getContext('2d')
          if (bctx) {
            bctx.fillStyle = '#FAF7F2'; bctx.fillRect(0, 0, 1024, 224)
            bctx.strokeStyle = '#C2410C'; bctx.lineWidth = 16; bctx.strokeRect(12, 12, 1000, 200)
            bctx.fillStyle = '#1C1917'; bctx.textAlign = 'center'; bctx.textBaseline = 'middle'
            let bSize = 128
            bctx.font = `900 ${bSize}px "Hind Siliguri", "Noto Sans Bengali", sans-serif`
            while (bctx.measureText(farmName).width > 920 && bSize > 52) {
              bSize -= 8
              bctx.font = `900 ${bSize}px "Hind Siliguri", "Noto Sans Bengali", sans-serif`
            }
            bctx.fillText(farmName, 512, 118)
            const barnTex = new THREE.CanvasTexture(barnCanvas)
            barnTex.colorSpace = THREE.SRGBColorSpace
            barnTex.anisotropy = 4
            const barnBoard = new THREE.Mesh(
              new THREE.BoxGeometry(5.9, 1.29, 0.14),
              [boardSide, boardSide, boardSide, boardSide,
                new THREE.MeshStandardMaterial({ map: barnTex, roughness: 0.65 }), boardSide],
            )
            barnBoard.position.set(0, 3.02, 2.42)
            barnBoard.castShadow = true
            barn.add(barnBoard)
          }
        }

        // interaction: gentle sway + mouse parallax (no full spin, so
        // the fixed entrance signboard + barn name stay in view)
        let mx = 0, my = 0, tx = 0, ty = 0
        const onMove = (e: PointerEvent) => {
          const rect = mount.getBoundingClientRect()
          tx = ((e.clientX - rect.left) / rect.width - 0.5) * 2
          ty = ((e.clientY - rect.top) / rect.height - 0.5) * 2
        }
        if (interactive && window.matchMedia('(pointer: fine)').matches) mount.addEventListener('pointermove', onMove)
        renderer.domElement.style.touchAction = 'pan-y'
        renderer.domElement.style.pointerEvents = 'none'

        const resize = () => {
          const w = mount.clientWidth || 600
          const h = mount.clientHeight || 400
          renderer.setSize(w, h)
          camera.aspect = w / h
          // Pull back enough that the full farm and the signboard
          // (front edge) are always inside the frame, never cropped.
          camDist = camera.aspect < 0.75 ? 31 : camera.aspect < 1.15 ? 28 : 25
          camera.updateProjectionMatrix()
        }
        resize()
        const ro = new ResizeObserver(resize)
        ro.observe(mount)

        const clock = new THREE.Clock()
        let raf = 0
        let t = 0
        let onScreen = true
        const visIo = new IntersectionObserver((es) => { onScreen = es.some((e) => e.isIntersecting) })
        visIo.observe(mount)
        let readySent = false
        const animate = () => {
          if (disposed) return
          raf = requestAnimationFrame(animate)
          const dt = Math.min(clock.getDelta(), 0.05)
          if (document.hidden || !onScreen) return
          t += dt
          mx += (tx - mx) * 0.045
          my += (ty - my) * 0.045
          // Gentle sway only (±~13°): the farm rocks slowly around its
          // front-facing pose instead of spinning, so the fixed
          // signboard stays planted in view and readable.
          farm.rotation.y = Math.sin(t * 0.16) * 0.22 + mx * 0.1
          camera.position.set(camDist * 0.68, camDist * 0.48 - my * 1.4, camDist * 0.76)
          camera.lookAt(0, 1.4, 0)
          cows.forEach((c, i) => { c.position.y = Math.abs(Math.sin(t * 1.6 + i * 1.7)) * 0.05 })
          goats.forEach((g, i) => { g.position.y = Math.abs(Math.sin(t * 2.6 + i * 2.3)) * 0.07 })
          chickens.forEach((c, i) => {
            c.position.y = Math.abs(Math.sin(t * 5 + i * 2.1)) * 0.09
            c.rotation.y += Math.sin(t * 0.7 + i) * 0.004
          })
          clouds.forEach((c, i) => {
            c.position.x += 0.008 + i * 0.003
            if (c.position.x > 34) c.position.x = -34
          })
          renderer.render(scene, camera)
          if (!readySent) { readySent = true; onReadyRef.current?.() }
        }
        animate()

        cleanup = () => {
          cancelAnimationFrame(raf)
          visIo.disconnect()
          ro.disconnect()
          mount.removeEventListener('pointermove', onMove)
          renderer.dispose()
          scene.traverse((o) => {
            const mesh = o as InstanceType<typeof THREE.Mesh>
            if (mesh.geometry) mesh.geometry.dispose()
          })
          mount.removeChild(renderer.domElement)
        }
      } catch {
        // WebGL unavailable: static hero (underneath) remains; tell the
        // wrapper so the loading pill disappears.
        if (!disposed) { setFailed(true); onReadyRef.current?.() }
      }
    })()

    return () => { disposed = true; cleanup() }
  }, [interactive, farmName])

  if (failed) {
    return (
      <div className={`relative overflow-hidden ${className}`} aria-hidden="true"
        style={{ background: 'linear-gradient(180deg,#eaf6ff 0%,#d8ecd2 42%,#a8d88a 74%,#6db35a 100%)' }}>
        <div className="absolute left-[12%] top-[16%] h-16 w-16 rounded-full bg-honey-300 shadow-[0_0_60px_24px_rgba(194,65,12,.55)]" />
        <div className="absolute bottom-[30%] left-[8%] h-10 w-40 rounded-full bg-white/80" />
        <div className="absolute bottom-[38%] right-[10%] h-8 w-32 rounded-full bg-white/70" />
      </div>
    )
  }
  return (
    <div
      ref={mountRef}
      className={className}
      role="img"
      aria-label="3D farm view"
      style={{ background: 'linear-gradient(180deg,#eaf6ff 0%,#d8ecd2 42%,#a8d88a 74%,#6db35a 100%)' }}
    />
  )
}
