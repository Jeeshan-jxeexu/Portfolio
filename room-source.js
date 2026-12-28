import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// 2D projective homography helpers: fit rectangle (0,0)-(w,h) to 4 page points
function adj3(m) {
  return [
    m[4] * m[8] - m[5] * m[7],
    m[2] * m[7] - m[1] * m[8],
    m[1] * m[5] - m[2] * m[4],
    m[5] * m[6] - m[3] * m[8],
    m[0] * m[8] - m[2] * m[6],
    m[2] * m[3] - m[0] * m[5],
    m[3] * m[7] - m[4] * m[6],
    m[1] * m[6] - m[0] * m[7],
    m[0] * m[4] - m[1] * m[3],
  ]
}
function mul3(a, b) {
  const c = new Array(9)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      c[i * 3 + j] =
        a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]
  return c
}
function mul3v(m, v) {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ]
}
function basisToPoints(x1, y1, x2, y2, x3, y3, x4, y4) {
  const m = [x1, x2, x3, y1, y2, y3, 1, 1, 1]
  const v = mul3v(adj3(m), [x4, y4, 1])
  return mul3(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]])
}
function quadToMatrix3d(w, h, p0, p1, p2, p3) {
  const s = basisToPoints(0, 0, w, 0, 0, h, w, h)
  const d = basisToPoints(p0.x, p0.y, p1.x, p1.y, p2.x, p2.y, p3.x, p3.y)
  const t = mul3(d, adj3(s))
  const k = t[8]
  if (!Number.isFinite(k) || Math.abs(k) < 1e-8) return ''
  for (let i = 0; i < 9; i++) t[i] /= k
  return (
    'matrix3d(' +
    t[0].toFixed(6) +
    ',' +
    t[3].toFixed(6) +
    ',0,' +
    t[6].toFixed(8) +
    ',' +
    t[1].toFixed(6) +
    ',' +
    t[4].toFixed(6) +
    ',0,' +
    t[7].toFixed(8) +
    ',' +
    '0,0,1,0,' +
    t[2].toFixed(3) +
    ',' +
    t[5].toFixed(3) +
    ',0,1)'
  )
}
function pointInQuad(px, py, q, pad = 0) {
  // q = [TL, TR, BL, BR]; test convex quad TL -> TR -> BR -> BL
  const poly = [q[0], q[1], q[3], q[2]]
  let cx = 0,
    cy = 0
  if (pad) {
    for (const p of poly) {
      cx += p.x
      cy += p.y
    }
    cx /= 4
    cy /= 4
  }
  let pos = false,
    neg = false
  for (let i = 0; i < 4; i++) {
    let a = poly[i],
      b = poly[(i + 1) % 4]
    if (pad) {
      const da = Math.hypot(a.x - cx, a.y - cy) || 1
      const db = Math.hypot(b.x - cx, b.y - cy) || 1
      a = { x: a.x + ((a.x - cx) / da) * pad, y: a.y + ((a.y - cy) / da) * pad }
      b = { x: b.x + ((b.x - cx) / db) * pad, y: b.y + ((b.y - cy) / db) * pad }
    }
    const cross = (b.x - a.x) * (py - a.y) - (b.y - a.y) * (px - a.x)
    if (cross > 0) pos = true
    if (cross < 0) neg = true
    if (pos && neg) return false
  }
  return true
}

function studio() {
  const surface = document.createElement('canvas')
  const config = { antialias: true, alpha: false }
  const context =
    surface.getContext('webgl2', config) || surface.getContext('webgl', config)
  if (!context) return
  const renderer = new T.WebGLRenderer({ canvas: surface, context, ...config })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(39, 1, 0.1, 65)
  const canvas = renderer.domElement
  canvas.id = 'scene'
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  scene.background = new T.Color(0x16172a)
  const mat = (c, lit = false) =>
    typeof c === 'object'
      ? c
      : lit
        ? new T.MeshBasicMaterial({ color: c })
        : new T.MeshStandardMaterial({ color: c, roughness: 0.77 })
  function mesh(g, c, x, y, z, shadow = true) {
    const m = new T.Mesh(g, mat(c))
    m.position.set(x, y, z)
    m.castShadow = shadow
    m.receiveShadow = true
    scene.add(m)
    return m
  }
  const box = (x, y, z, w, h, d, c, r = 0) =>
    mesh(
      r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
    )
  const tube = (x, y, z, t, b, h, c) =>
    mesh(new T.CylinderGeometry(t, b, h, 32), c, x, y, z)
  function rod(a, b, r, c) {
    const d = new T.Vector3(...b).sub(new T.Vector3(...a)),
      m = tube(...a, r, r, d.length(), c)
    m.position.addScaledVector(d, 0.5)
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())
    return m
  }
  function print(x, y, z, w, h, draw, bright = false) {
    const can = document.createElement('canvas')
    can.width = 768
    can.height = Math.round((768 * h) / w)
    draw(can.getContext('2d'), can.width, can.height)
    const tex = new T.CanvasTexture(can)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    return mesh(
      new T.PlaneGeometry(w, h),
      bright
        ? new T.MeshBasicMaterial({ map: tex })
        : new T.MeshStandardMaterial({ map: tex }),
      x,
      y,
      z,
      false,
    )
  }
  let seed = 77
  function random() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const ivory = 0xe3dacc,
    ink = 0x202032,
    metal = 0x454252,
    walnut = 0x865540,
    lav = 0xa8a0cb
  const hemi = new T.HemisphereLight(0xffe7db, 0x9497e7, 1.28)
  scene.add(hemi)
  const key = new T.DirectionalLight(0xffe1b2, 1.9)
  key.position.set(-5, 8, 5)
  scene.add(key)
  key.castShadow = true
  key.shadow.mapSize.set(1536, 1536)
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 })
  key.shadow.normalBias = 0.012
  const light = (x, y, z, c, p, range) => {
    const l = new T.PointLight(c, p, range)
    l.position.set(x, y, z)
    scene.add(l)
    return l
  }
  const fillLight = light(5, 5, -1, 0x797dff, 55, 12)
  light(0, 2, 1.7, 0xd3e1ff, 3, 5)
  // Desk and the evening skyline
  box(0, -0.22, 0.42, 18, 0.44, 8.2, walnut, 0.1)
  box(0, -2.2, 1, 15, 3.6, 5, 0x392839)
  box(0, 4, -4, 32, 17, 0.25, 0x494058)
  const grain = print(0, 0.005, 0.42, 17.8, 8, (g, w, h) => {
    g.fillStyle = '#965e43'
    g.fillRect(0, 0, w, h)
    for (let j = 0; j < 1400; j++) {
      g.fillStyle = random() < 0.5 ? '#6b332325' : '#fcb88822'
      g.fillRect(random() * w, random() * h, random() * 130, 1)
    }
    for (let j = 0; j < 8; j++) {
      g.fillStyle = '#39253366'
      g.fillRect(0, (j * h) / 8, w, 1)
    }
  })
  grain.rotation.x = -Math.PI / 2
  // --- Layered Animated Window Scene (back-to-front, ~24 fps, zero external assets) ---
  let winSeed = 409
  const winRand = () => {
    winSeed = (winSeed * 16807) % 2147483647
    return winSeed / 2147483647
  }
  const WIN_W = 1024,
    WIN_H = 644,
    PAD_X = 68, // extra horizontal bleed for camera parallax
    LAYER_W = WIN_W + PAD_X * 2
  const winCanvas = document.createElement('canvas')
  winCanvas.width = WIN_W
  winCanvas.height = WIN_H
  const wg = winCanvas.getContext('2d')
  const winTex = new T.CanvasTexture(winCanvas)
  winTex.colorSpace = T.SRGBColorSpace
  winTex.anisotropy = 4
  mesh(
    new T.PlaneGeometry(11.6, 7.3),
    new T.MeshBasicMaterial({ map: winTex }),
    3.9,
    4.4,
    -3.82,
    false,
  )

  // 1. Pre-rendered sky gradient: deep navy -> violet -> soft pink horizon
  const skyCanvas = document.createElement('canvas')
  skyCanvas.width = WIN_W
  skyCanvas.height = WIN_H
  {
    const g = skyCanvas.getContext('2d')
    const grad = g.createLinearGradient(0, 0, 0, WIN_H)
    grad.addColorStop(0.0, '#070b22')
    grad.addColorStop(0.28, '#171f4f')
    grad.addColorStop(0.52, '#413275')
    grad.addColorStop(0.74, '#804c86')
    grad.addColorStop(0.9, '#d88296')
    grad.addColorStop(1.0, '#f4b6a4')
    g.fillStyle = grad
    g.fillRect(0, 0, WIN_W, WIN_H)
    // Soft warm glow haze band near the horizon
    const glow = g.createRadialGradient(
      WIN_W * 0.55,
      WIN_H * 0.96,
      40,
      WIN_W * 0.55,
      WIN_H * 0.92,
      WIN_W * 0.72,
    )
    glow.addColorStop(0, 'rgba(255, 198, 170, 0.36)')
    glow.addColorStop(0.5, 'rgba(218, 126, 152, 0.14)')
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
    g.fillStyle = glow
    g.fillRect(0, 0, WIN_W, WIN_H)
  }

  // 2. Seeded stars in varied sizes with slow twinkling subset
  const stars = []
  for (let i = 0; i < 165; i++) {
    const tier = winRand()
    const r =
      tier > 0.93
        ? 2.4 + winRand() * 1.0
        : tier > 0.65
          ? 1.4 + winRand() * 0.7
          : 0.7 + winRand() * 0.6
    const tint = winRand()
    const color = tint > 0.78 ? '#cfe4ff' : tint > 0.55 ? '#fff2cf' : '#ffffff'
    stars.push({
      x: -PAD_X + winRand() * (WIN_W + PAD_X * 2),
      y: winRand() * WIN_H * 0.68,
      r,
      baseAlpha: 0.38 + winRand() * 0.6,
      color,
      twinkle: winRand() > 0.68,
      speed: 0.55 + winRand() * 1.15,
      phase: winRand() * Math.PI * 2,
      sparkle: r > 2.75,
    })
  }

  // 3. Pre-rendered moon with soft outer glow and faint craters
  const moonCanvas = document.createElement('canvas')
  moonCanvas.width = 260
  moonCanvas.height = 260
  {
    const g = moonCanvas.getContext('2d')
    const mx = 130,
      my = 130,
      mr = 38
    const halo = g.createRadialGradient(mx, my, mr * 0.7, mx, my, 126)
    halo.addColorStop(0, 'rgba(255, 248, 220, 0.55)')
    halo.addColorStop(0.28, 'rgba(232, 212, 255, 0.24)')
    halo.addColorStop(0.65, 'rgba(165, 130, 220, 0.06)')
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)')
    g.fillStyle = halo
    g.fillRect(0, 0, 260, 260)

    g.save()
    g.beginPath()
    g.arc(mx, my, mr, 0, Math.PI * 2)
    g.clip()
    const body = g.createRadialGradient(mx - 12, my - 12, 6, mx, my, mr * 1.15)
    body.addColorStop(0, '#fffff2')
    body.addColorStop(0.65, '#f2e8cf')
    body.addColorStop(1, '#c8bdd1')
    g.fillStyle = body
    g.fillRect(mx - mr, my - mr, mr * 2, mr * 2)

    // Faint craters with subtle shadow/rim
    const craters = [
      [-13, -8, 8.5, 0.14],
      [11, -13, 6.2, 0.12],
      [4, 9, 10.5, 0.11],
      [-16, 13, 5.4, 0.13],
      [18, 4, 4.8, 0.11],
      [-2, -19, 4.2, 0.1],
      [14, 18, 4.0, 0.1],
    ]
    for (const [cx, cy, cr, a] of craters) {
      g.fillStyle = `rgba(110, 98, 130, ${a})`
      g.beginPath()
      g.arc(mx + cx, my + cy, cr, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = `rgba(255, 255, 240, ${a * 0.55})`
      g.beginPath()
      g.arc(mx + cx - 1.2, my + cy - 1.2, cr * 0.72, 0, Math.PI * 2)
      g.fill()
    }
    g.restore()
  }

  // 4 & 5. Pre-render 3 city layers + collect toggleable warm yellow/cyan windows
  const toggleWindows = []
  let beaconTower = null

  function buildCityLayer(cfg) {
    const can = document.createElement('canvas')
    can.width = LAYER_W
    can.height = WIN_H
    const g = can.getContext('2d')

    let x = -10
    let idx = 0
    while (x < LAYER_W + 10) {
      const bw = cfg.minW + Math.floor(winRand() * (cfg.maxW - cfg.minW))
      const bh = cfg.minH + Math.floor(winRand() * (cfg.maxH - cfg.minH))
      const topY = WIN_H - bh
      const roof = winRand()

      g.fillStyle = cfg.bodyColor
      g.fillRect(x, topY, bw + 1, bh)

      // Varied rooftops: stepped penthouse, sloped crown, water tower, spire/antennas
      if (roof > 0.76 && bw >= 36) {
        const sw = Math.round(bw * 0.58)
        const sh = 12 + Math.floor(winRand() * 20)
        g.fillRect(x + Math.round((bw - sw) / 2), topY - sh, sw, sh + 1)
        if (winRand() > 0.45) {
          g.fillRect(
            x + Math.round(bw / 2) - 1,
            topY - sh - 18 - winRand() * 22,
            2,
            42,
          )
        }
      } else if (roof > 0.54 && bw >= 28) {
        g.beginPath()
        g.moveTo(x, topY)
        g.lineTo(x + bw * 0.15, topY - 12 - winRand() * 14)
        g.lineTo(x + bw, topY)
        g.closePath()
        g.fill()
      } else if (roof > 0.36 && bw >= 34 && cfg.layerIndex > 0) {
        // Rooftop water tank / AC structure
        const tx = x + 6 + Math.floor(winRand() * Math.max(4, bw - 22))
        g.fillRect(tx, topY - 10, 14, 10)
        if (winRand() > 0.5) {
          g.fillRect(tx + 3, topY - 22, 2, 12)
          g.fillRect(tx + 9, topY - 22, 2, 12)
          g.fillRect(tx + 1, topY - 30, 12, 9)
        }
      }

      // Antennas & hero blinking red light tower on near layer (open right sky pane)
      const isHeroBeacon =
        cfg.layerIndex === 2 &&
        !beaconTower &&
        x >= LAYER_W * 0.78 &&
        x <= LAYER_W * 0.92
      if (winRand() > 0.68 || isHeroBeacon) {
        const ax =
          x + Math.round(bw * (isHeroBeacon ? 0.5 : 0.25 + winRand() * 0.5))
        const ah = isHeroBeacon ? 78 : 18 + Math.floor(winRand() * 38)
        g.fillRect(ax - 1, topY - ah, 2, ah + 1)
        if (isHeroBeacon) {
          beaconTower = { x: ax, y: topY - ah }
        }
      }

      // Subtle rim highlight on roof edge from the glowing moon/horizon
      if (cfg.rimColor) {
        g.fillStyle = cfg.rimColor
        g.fillRect(x, topY, bw, 1.5)
      }

      // Building windows (warm yellow and cyan)
      const cols = Math.max(1, Math.floor((bw - 10) / cfg.wxStep))
      const rows = Math.max(1, Math.floor((bh - 18) / cfg.wyStep))
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const wx = x + 6 + c * cfg.wxStep
          const wy = topY + 10 + r * cfg.wyStep
          const lit = winRand() > cfg.darkChance
          const isCyan = winRand() > 0.68
          const color = isCyan
            ? cfg.cyanPalette[Math.floor(winRand() * cfg.cyanPalette.length)]
            : cfg.yellowPalette[
                Math.floor(winRand() * cfg.yellowPalette.length)
              ]
          if (lit) {
            g.fillStyle = color
            g.fillRect(wx, wy, cfg.winW, cfg.winH)
          }
          // Register a calm subset of mid/near windows to slowly switch on/off
          if (cfg.layerIndex > 0 && winRand() > 0.962) {
            toggleWindows.push({
              layer: cfg.layerIndex,
              x: wx,
              y: wy,
              w: cfg.winW,
              h: cfg.winH,
              onColor: color,
              offColor: cfg.bodyColor,
              on: lit,
              nextToggle: 2500 + winRand() * 9000,
            })
          }
        }
      }

      x += bw + cfg.gap + Math.floor(winRand() * cfg.gapRand)
      idx++
    }

    // Soft atmospheric haze gradient over lower buildings for depth separation
    if (cfg.hazeColor) {
      const hg = g.createLinearGradient(0, WIN_H * 0.48, 0, WIN_H)
      hg.addColorStop(0, 'rgba(0,0,0,0)')
      hg.addColorStop(1, cfg.hazeColor)
      g.globalCompositeOperation = 'source-atop'
      g.fillStyle = hg
      g.fillRect(0, 0, LAYER_W, WIN_H)
      g.globalCompositeOperation = 'source-over'
    }

    return can
  }

  const farCity = buildCityLayer({
    layerIndex: 0,
    minW: 32,
    maxW: 72,
    minH: 150,
    maxH: 315,
    gap: -6,
    gapRand: 12,
    bodyColor: '#564778',
    rimColor: 'rgba(244, 182, 164, 0.25)',
    hazeColor: 'rgba(210, 140, 165, 0.36)',
    wxStep: 11,
    wyStep: 15,
    winW: 3,
    winH: 4,
    darkChance: 0.78,
    yellowPalette: ['#ffd69c88', '#ffc47e77'],
    cyanPalette: ['#8ee4ff77', '#a6d8ff66'],
  })

  const midCity = buildCityLayer({
    layerIndex: 1,
    minW: 38,
    maxW: 84,
    minH: 115,
    maxH: 255,
    gap: -4,
    gapRand: 14,
    bodyColor: '#2d2850',
    rimColor: 'rgba(220, 152, 178, 0.22)',
    hazeColor: 'rgba(106, 68, 128, 0.26)',
    wxStep: 12,
    wyStep: 16,
    winW: 4,
    winH: 6,
    darkChance: 0.72,
    yellowPalette: ['#ffcf75cc', '#ffe199bb'],
    cyanPalette: ['#6be4ffbb', '#88f2ffcc'],
  })

  const nearCity = buildCityLayer({
    layerIndex: 2,
    minW: 48,
    maxW: 102,
    minH: 85,
    maxH: 205,
    gap: 2,
    gapRand: 24,
    bodyColor: '#14152a',
    rimColor: 'rgba(165, 142, 198, 0.16)',
    hazeColor: 'rgba(26, 24, 52, 0.18)',
    wxStep: 14,
    wyStep: 18,
    winW: 5,
    winH: 7,
    darkChance: 0.7,
    yellowPalette: ['#ffd470e8', '#ffb85ce0'],
    cyanPalette: ['#5ce1ffe0', '#8ef2ffd8'],
  })

  // Fallback beacon position if random widths shifted tower count
  if (!beaconTower) beaconTower = { x: LAYER_W * 0.64, y: WIN_H - 255 }

  // 6a. Slow thin drifting clouds
  const clouds = []
  for (let i = 0; i < 6; i++) {
    clouds.push({
      x: winRand() * (LAYER_W + 260) - 130,
      y: 78 + winRand() * 255,
      w: 180 + winRand() * 220,
      h: 16 + winRand() * 18,
      speed: 5 + winRand() * 9,
      alpha: 0.11 + winRand() * 0.12,
      pink: winRand() > 0.45,
    })
  }

  // 6b. Shooting star state (every 15 to 20 seconds)
  let meteor = null
  let nextMeteorAt = 6500 + winRand() * 7500 // first one reasonably soon, then 15-20s

  // 6c. Light rain streaks & glass droplets
  const rain = []
  for (let i = 0; i < 58; i++) {
    rain.push({
      x: winRand() * LAYER_W,
      y: winRand() * WIN_H,
      len: 14 + winRand() * 18,
      speed: 290 + winRand() * 180,
      alpha: 0.08 + winRand() * 0.16,
    })
  }
  const drops = []
  for (let i = 0; i < 20; i++) {
    drops.push({
      x: winRand() * LAYER_W,
      y: winRand() * WIN_H,
      r: 1.3 + winRand() * 2.1,
      speed: 3 + winRand() * 9,
      alpha: 0.14 + winRand() * 0.18,
    })
  }

  const WIN_FRAME_MS = 1000 / 24
  let winLastDraw = 0
  let winSimTime = 0
  let winTimer = 0
  let daylight = read('sky') === 'day' ? 1 : 0,
    destination = daylight
  let weather = read('weather') || 'auto',
    skyDirty = true
  const morning = wg.createLinearGradient(0, 0, 0, WIN_H)
  morning.addColorStop(0, '#458fd0')
  morning.addColorStop(0.52, '#a1d9ec')
  morning.addColorStop(1, '#fff0c1')
  function rainLevel() {
    return weather === 'auto' ? 1 - daylight : weather === 'rain' ? 1 : 0
  }

  let winLastReal = 0

  function drawWindowScene(now, animate) {
    const dt = animate
      ? Math.min(0.12, Math.max(0, (now - winLastReal) / 1000))
      : 0
    winLastReal = now
    winLastDraw = now
    if (animate) winSimTime += dt

    // Camera-driven parallax offset (normalized gently from hero desk angle)
    const parX = T.MathUtils.clamp(
      (camera.position.x - 2.2) * 5.2,
      -PAD_X * 0.9,
      PAD_X * 0.9,
    )
    const parY = T.MathUtils.clamp((camera.position.y - 4.8) * 2.4, -14, 14)

    // 1. Sky
    wg.drawImage(skyCanvas, 0, 0)

    wg.save()
    wg.globalAlpha = 1 - daylight
    // 2. Stars (subtle parallax + slow twinkle)
    for (const s of stars) {
      let a = s.baseAlpha
      if (animate && s.twinkle) {
        a *=
          0.45 + 0.55 * (0.5 + 0.5 * Math.sin(winSimTime * s.speed + s.phase))
      }
      const sx = s.x - parX * 0.08
      const sy = s.y + parY * 0.06
      wg.globalAlpha = a
      wg.fillStyle = s.color
      wg.beginPath()
      wg.arc(sx, sy, s.r, 0, Math.PI * 2)
      wg.fill()
      if (s.sparkle) {
        wg.fillRect(sx - s.r * 2.2, sy - 0.5, s.r * 4.4, 1)
        wg.fillRect(sx - 0.5, sy - s.r * 2.2, 1, s.r * 4.4)
      }
    }
    wg.globalAlpha = 1

    // 3. Shooting star (every 15-20s, behind clouds/city)
    if (animate) {
      if (!meteor && now >= nextMeteorAt) {
        meteor = {
          x: WIN_W * (0.12 + winRand() * 0.55),
          y: 28 + winRand() * 145,
          vx: 440 + winRand() * 160,
          vy: 155 + winRand() * 85,
          age: 0,
          life: 0.85,
        }
        nextMeteorAt = now + 15000 + winRand() * 5000
      }
      if (meteor) {
        meteor.age += dt
        meteor.x += meteor.vx * dt
        meteor.y += meteor.vy * dt
        const p = meteor.age / meteor.life
        if (p >= 1) {
          meteor = null
        } else {
          const alpha = Math.sin(p * Math.PI)
          const tx = meteor.x - meteor.vx * 0.22
          const ty = meteor.y - meteor.vy * 0.22
          const mg = wg.createLinearGradient(tx, ty, meteor.x, meteor.y)
          mg.addColorStop(0, 'rgba(255, 255, 255, 0)')
          mg.addColorStop(1, `rgba(255, 248, 228, ${alpha})`)
          wg.strokeStyle = mg
          wg.lineWidth = 2.4
          wg.beginPath()
          wg.moveTo(tx, ty)
          wg.lineTo(meteor.x, meteor.y)
          wg.stroke()
          wg.fillStyle = `rgba(255, 255, 255, ${alpha})`
          wg.beginPath()
          wg.arc(meteor.x, meteor.y, 2.2, 0, Math.PI * 2)
          wg.fill()
        }
      }
    }

    // 4. Moon with glow and faint craters
    wg.drawImage(
      moonCanvas,
      WIN_W * 0.57 - 130 - parX * 0.14,
      WIN_H * 0.28 - 130 + parY * 0.1,
    )

    wg.restore()
    if (daylight > 0) {
      wg.save()
      wg.globalAlpha = daylight
      wg.fillStyle = morning
      wg.fillRect(0, 0, WIN_W, WIN_H)
      const sx = WIN_W * 0.57 - parX * 0.14,
        sy = WIN_H * (0.43 - 0.16 * daylight)
      const sun = wg.createRadialGradient(sx, sy, 0, sx, sy, 175)
      sun.addColorStop(0, '#ffffe9')
      sun.addColorStop(0.27, '#fffbd0')
      sun.addColorStop(0.285, '#ffe4a188')
      sun.addColorStop(1, '#fff8da00')
      wg.fillStyle = sun
      wg.fillRect(0, 0, WIN_W, WIN_H)
      wg.restore()
    }
    // 5. Slow thin drifting clouds
    for (const c of clouds) {
      if (animate) {
        c.x += c.speed * dt
        if (c.x - c.w > LAYER_W + 40) c.x = -c.w - 40
      }
      const cx = c.x - PAD_X - parX * 0.22
      const cy = c.y + parY * 0.12
      const cg = wg.createLinearGradient(cx, cy - c.h, cx, cy + c.h)
      cg.addColorStop(
        0,
        c.pink
          ? `rgba(244, 184, 198, ${c.alpha})`
          : `rgba(182, 168, 228, ${c.alpha})`,
      )
      cg.addColorStop(1, 'rgba(120, 92, 150, 0)')
      wg.fillStyle = cg
      wg.beginPath()
      wg.ellipse(cx, cy, c.w * 0.5, c.h * 0.55, 0, 0, Math.PI * 2)
      wg.ellipse(
        cx - c.w * 0.24,
        cy + 4,
        c.w * 0.34,
        c.h * 0.42,
        0,
        0,
        Math.PI * 2,
      )
      wg.ellipse(
        cx + c.w * 0.26,
        cy + 3,
        c.w * 0.3,
        c.h * 0.38,
        0,
        0,
        Math.PI * 2,
      )
      wg.fill()
    }

    // 6. Three city layers with parallax
    const farX = -PAD_X - parX * 0.3
    const midX = -PAD_X - parX * 0.55
    const nearX = -PAD_X - parX * 0.85
    const cityY = 0

    wg.drawImage(farCity, farX, cityY + parY * 0.18)
    wg.drawImage(midCity, midX, cityY + parY * 0.26)

    // Mid-layer switching windows
    for (const tw of toggleWindows) {
      if (animate && now >= tw.nextToggle) {
        tw.on = !tw.on
        tw.nextToggle = now + 3500 + winRand() * 11000
      }
      if (tw.layer === 1) {
        wg.fillStyle = tw.on ? tw.onColor : tw.offColor
        wg.fillRect(midX + tw.x, cityY + parY * 0.26 + tw.y, tw.w, tw.h)
      }
    }

    wg.drawImage(nearCity, nearX, cityY + parY * 0.35)

    // Near-layer switching windows
    for (const tw of toggleWindows) {
      if (tw.layer === 2) {
        wg.fillStyle = tw.on ? tw.onColor : tw.offColor
        wg.fillRect(nearX + tw.x, cityY + parY * 0.35 + tw.y, tw.w, tw.h)
      }
    }

    // Blinking red aviation beacon on one near tower
    const bx = nearX + beaconTower.x
    const by = cityY + parY * 0.35 + beaconTower.y
    const blink = animate
      ? Math.pow(0.5 + 0.5 * Math.sin(winSimTime * 2.8), 3)
      : 0.85
    if (blink > 0.08) {
      const bg = wg.createRadialGradient(bx, by, 0, bx, by, 18)
      bg.addColorStop(0, `rgba(255, 50, 62, ${0.95 * blink})`)
      bg.addColorStop(0.3, `rgba(255, 36, 48, ${0.42 * blink})`)
      bg.addColorStop(1, 'rgba(255, 0, 20, 0)')
      wg.fillStyle = bg
      wg.beginPath()
      wg.arc(bx, by, 18, 0, Math.PI * 2)
      wg.fill()
      wg.fillStyle = `rgba(255, 195, 195, ${blink})`
      wg.beginPath()
      wg.arc(bx, by, 2.2, 0, Math.PI * 2)
      wg.fill()
    }

    wg.fillStyle = 'rgba(171,210,223,' + daylight * 0.32 + ')'
    wg.fillRect(0, 0, WIN_W, WIN_H)
    wg.fillStyle = 'rgba(33,47,85,' + rainLevel() * 0.16 + ')'
    wg.fillRect(0, 0, WIN_W, WIN_H)
    wg.save()
    wg.globalAlpha = rainLevel()
    // 7. Light rain on the glass (diagonal streaks + clinging beads)
    if (animate && rainLevel() > 0) {
      wg.lineWidth = 1.1
      for (const d of rain) {
        d.y += d.speed * dt
        d.x -= d.speed * 0.22 * dt
        if (d.y > WIN_H + 20) {
          d.y = -20 - winRand() * 60
          d.x = winRand() * (LAYER_W + 60)
        }
        if (d.x < -30) d.x += LAYER_W + 60
        const rx = d.x - PAD_X - parX
        wg.strokeStyle = `rgba(218, 232, 255, ${d.alpha})`
        wg.beginPath()
        wg.moveTo(rx, d.y)
        wg.lineTo(rx - d.len * 0.22, d.y + d.len)
        wg.stroke()
      }
      for (const p of drops) {
        p.y += p.speed * dt
        if (p.y > WIN_H + 6) {
          p.y = -6
          p.x = winRand() * LAYER_W
        }
        const dx = p.x - PAD_X - parX
        wg.fillStyle = `rgba(225, 236, 255, ${p.alpha})`
        wg.beginPath()
        wg.arc(dx, p.y, p.r, 0, Math.PI * 2)
        wg.fill()
      }
    }

    wg.restore()
    winTex.needsUpdate = true
  }
  function shouldAnimateWindow() {
    return (
      active &&
      !interactive &&
      !document.hidden &&
      !contextLost &&
      !reduced.matches
    )
  }
  function stopWindow() {
    clearTimeout(winTimer)
    winTimer = 0
  }
  function scheduleWindow() {
    stopWindow()
    if (!shouldAnimateWindow()) return
    winTimer = setTimeout(() => {
      winTimer = 0
      if (!shouldAnimateWindow()) return
      request()
      scheduleWindow()
    }, WIN_FRAME_MS)
  }
  // Draw an initial clean frame immediately (works for reduced motion too)
  winLastReal = performance.now()
  drawWindowScene(winLastReal, false)
  for (let x of [-1.9, 2, 6, 9.7]) box(x, 4.4, -3.7, 0.14, 7.5, 0.24, ink)
  for (let y of [0.8, 4.4, 8]) box(3.9, y, -3.7, 11.8, 0.14, 0.22, ink)
  for (let i = 0; i < 5; i++)
    box(3.9, 7.6 - i * 0.23, -3.48, 11.8, 0.12, 0.28, metal).rotation.x = 0.38
  box(-4.54, 4.7, -3.63, 3.3, 4.4, 0.13, ink)
  print(-4.54, 4.7, -3.54, 3.08, 4.18, (g, w, h) => {
    g.fillStyle = '#f6e6cb'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#d35342'
    g.beginPath()
    g.arc(380, 395, 284, 0, 7)
    g.fill()
    g.fillStyle = '#242537'
    for (let i = 0; i < 17; i++) {
      g.fillRect(68, 447 + i * 19, 632, 4 + i * 0.65)
    }
    g.font = 'bold 68px monospace'
    g.fillText('MANGALURU', 66, 882)
    g.font = '34px monospace'
    g.fillText('12°52′ N   74°50′ E', 66, 946)
  })
  // CRT housing and inset display
  tube(0, 0.16, -1, 1.42, 1.52, 0.31, metal)
  box(0, 0.38, -1, 3.8, 0.38, 2.5, ivory, 0.14)
  box(0, 2.49, -1.7, 4.52, 3.95, 2.4, 0xbdb5a8, 0.32)
  box(0, 2.49, -0.55, 4.86, 4.18, 1.03, ivory, 0.2)
  box(0, 2.68, -0.05, 4.38, 3.42, 0.14, 0x857e79, 0.17)
  box(0, 2.68, 0.02, 4.19, 3.26, 0.14, ink, 0.18)
  for (let i = 0; i < 18; i++)
    box(-1.96 + i * 0.077, 0.72, -0.016, 0.036, 0.24, 0.025, metal)
  for (let i = 0; i < 15; i++)
    box(2.268, 3.55, -1.15 - i * 0.095, 0.027, 0.8, 0.043, metal)
  box(1.92, 0.71, -0.01, 0.31, 0.25, 0.1, 0xaaa494, 0.04)
  box(1.55, 0.71, 0.006, 0.14, 0.06, 0.04, mat(0x89ff9e, true))
  print(0, 0.715, 0.007, 1.14, 0.29, (g, w, h) => {
    g.fillStyle = '#282836'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#fff4d1'
    g.font = 'bold 94px monospace'
    g.fillText('JDS / 01', 145, 126)
  })
  const keycaps = new Map()
  const codes = [
    'Escape Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal Backspace Delete',
    'Tab KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight Backslash Home',
    'CapsLock KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote Enter End PageUp',
    'ShiftLeft KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash ShiftRight ArrowUp Insert PageDown',
    'ControlLeft MetaLeft AltLeft Space - - - - - - AltRight ControlRight ArrowLeft ArrowDown ArrowRight',
  ].map((r) => r.split(' '))
  // Mechanical keyboard, pad, mouse and cable
  box(-0.16, 0.037, 2.26, 7.48, 0.055, 3.62, 0x353549, 0.026)
  box(-0.46, 0.16, 2.33, 4.84, 0.24, 1.78, ivory, 0.08)
  for (let row = 0; row < 5; row++)
    for (let j = 0; j < 15; j++) {
      if (row === 4 && j > 3 && j < 10) continue
      const wide = row === 4 && j === 3
      const cap = box(
        -2.59 + (j + (wide ? 3 : 0)) * 0.303,
        0.333,
        1.735 + row * 0.295,
        wide ? 2.08 : 0.273,
        0.16,
        0.256,
        !row && !j ? 0xeb7053 : j === 14 || j === 0 || row === 4 ? lav : ivory,
        0.036,
      )
      keycaps.set(codes[row][j], cap)
    }
  function cord(points) {
    mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v))),
        36,
        0.028,
        7,
        false,
      ),
      ink,
      0,
      0,
      0,
    )
  }
  cord([
    [2.69, 0.14, 2],
    [2.55, 0.11, 1],
    [3.1, 0.09, 0.1],
    [2, 0.08, -1],
  ])
  const mouse = mesh(new T.SphereGeometry(1, 28, 16), ivory, 2.7, 0.16, 2.38)
  mouse.scale.set(0.38, 0.23, 0.59)
  const stripe = box(2.7, 0.38, 2.23, 0.037, 0.04, 0.18, metal)
  // Articulated lamp
  const brass = 0xdaa15a
  tube(-4.3, 0.11, -0.83, 0.68, 0.72, 0.2, ink)
  rod([-4.3, 0.2, -0.83], [-5.21, 2.55, -0.8], 0.09, brass)
  rod([-5.21, 2.55, -0.8], [-3.86, 4.12, -0.55], 0.09, brass)
  for (const v of [
    [-5.21, 2.55, -0.8],
    [-3.86, 4.12, -0.55],
  ])
    mesh(new T.SphereGeometry(0.18, 18, 12), ink, ...v)
  const shade = tube(-3.74, 3.74, -0.5, 0.26, 0.73, 0.68, 0x274e50)
  shade.rotation.z = 0.31
  const bulb = tube(-3.63, 3.403, -0.5, 0.69, 0.69, 0.045, mat(0xffde94, true))
  bulb.rotation.z = 0.31
  const lamp = light(-3.5, 3, -0.1, 0xffae56, 26, 6)
  // Books and potted leaves
  for (let i = 0; i < 3; i++) {
    const color = [0x483357, 0x297a75, 0xc85a42][i]
    box(4.05, 0.16 + i * 0.31, -0.9, 2.15 - i * 0.12, 0.31, 1.71, color, 0.035)
    for (const x of [3.36, 4.74])
      box(x, 0.16 + i * 0.31, -0.034, 0.035, 0.27, 0.02, brass)
  }
  tube(4.1, 1.42, -0.88, 0.61, 0.44, 0.99, 0xe49967)
  tube(4.1, 1.86, -0.88, 0.66, 0.66, 0.22, 0xcf6e49)
  tube(4.1, 1.98, -0.88, 0.59, 0.59, 0.04, ink)
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4,
      b = 0.22 + random() * 0.95,
      l = 0.48 + random() * 0.67
    const v = new T.Vector3(
      Math.cos(a) * Math.sin(b),
      Math.cos(b),
      Math.sin(a) * Math.sin(b),
    )
    const leaf = mesh(
      new T.SphereGeometry(1, 8, 8),
      [0x367b61, 0x72aa63, 0x21564c][i % 3],
      4.1,
      1.9,
      -0.88,
    )
    leaf.position.addScaledVector(v, l * 0.89)
    leaf.scale.set(0.27, l, 0.13)
    leaf.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v)
  }
  tube(-3.7, 0.49, 1.39, 0.43, 0.38, 0.96, 0xf3c684)
  tube(-3.7, 0.98, 1.39, 0.37, 0.37, 0.01, 0x381f21)
  mesh(new T.TorusGeometry(0.27, 0.075, 8, 24), 0xf3c684, -4.1, 0.55, 1.39)

  // Belt-drive turntable. Local coordinates keep the arm pivot and disc independent.
  const deck = new T.Group()
  scene.add(deck)
  deck.position.set(4.79, 0, 1.24)
  deck.scale.setScalar(0.94)
  deck.rotation.y = -0.1
  const chrome = new T.MeshStandardMaterial({
    color: 0xe7dcd2,
    roughness: 0.32,
    metalness: 0.36,
  })
  const graphite = 0x262530
  function part(node, parent = deck) {
    parent.add(node)
    return node
  }
  for (const x of [-0.98, 0.98])
    for (const z of [-0.79, 0.79])
      part(tube(x, 0.07, z, 0.122, 0.108, 0.14, graphite))
  part(box(0, 0.227, 0, 2.38, 0.26, 2.03, 0x995133, 0.065))
  part(box(0, 0.362, 0, 2.34, 0.06, 1.99, 0xefd8ab, 0.03))
  part(box(0, 0.399, 0, 2.22, 0.018, 1.88, 0x36514f, 0.009))
  part(box(0, 0.216, 1.018, 0.72, 0.148, 0.012, graphite))
  part(
    print(0, 0.216, 1.026, 0.66, 0.126, (g, w, h) => {
      g.fillStyle = '#25252c'
      g.fillRect(0, 0, w, h)
      g.fillStyle = '#ffdfae'
      g.font = 'bold 100px monospace'
      g.textAlign = 'center'
      g.fillText('JD / 33⅓', w / 2, h * 0.76)
    }),
  )
  const platter = new T.Group()
  platter.position.set(-0.2, 0.41, 0)
  deck.add(platter)
  part(tube(0, 0.049, 0, 0.866, 0.86, 0.096, chrome), platter)
  part(tube(0, 0.107, 0, 0.865, 0.865, 0.026, graphite), platter)
  const vinyl = document.createElement('canvas')
  vinyl.width = vinyl.height = 512
  const vg = vinyl.getContext('2d')
  vg.translate(256, 256)
  vg.fillStyle = '#11101b'
  vg.fillRect(-256, -256, 512, 512)
  for (let r = 88; r < 254; r += 3) {
    vg.beginPath()
    vg.arc(0, 0, r, 0, Math.PI * 2)
    vg.strokeStyle = r % 15 === 1 ? '#595365' : '#343144'
    vg.stroke()
  }
  for (const a of [0.45, Math.PI + 0.45]) {
    for (let j = 0; j < 32; j++) {
      vg.beginPath()
      vg.moveTo(0, 0)
      vg.arc(0, 0, 256, a + j * 0.015, a + (j + 1) * 0.015)
      vg.fillStyle =
        'rgba(194,200,255,' + 0.27 * Math.sin((j * Math.PI) / 32) + ')'
      vg.fill()
    }
  }
  vg.beginPath()
  vg.arc(0, 0, 76, 0, Math.PI * 2)
  vg.fillStyle = '#f06b45'
  vg.fill()
  vg.fillStyle = '#ffe6ad'
  vg.fillRect(-62, -11, 124, 22)
  vg.font = 'bold 32px monospace'
  vg.textAlign = 'center'
  vg.fillText('JD', 0, -25)
  vg.font = 'bold 18px monospace'
  vg.fillText('SIDE A', 0, 42)
  const pressing = new T.CanvasTexture(vinyl)
  pressing.colorSpace = T.SRGBColorSpace
  pressing.anisotropy = 4
  const disc = part(
    mesh(
      new T.CircleGeometry(0.858, 80),
      new T.MeshStandardMaterial({ map: pressing, roughness: 0.45 }),
      0,
      0.123,
      0,
      false,
    ),
    platter,
  )
  disc.rotation.x = -Math.PI / 2
  part(tube(0, 0.151, 0, 0.032, 0.035, 0.055, chrome), platter)
  const arm = new T.Group()
  arm.position.set(0.899, 0.565, -0.6)
  deck.add(arm)
  part(tube(0.899, 0.496, -0.6, 0.137, 0.15, 0.166, graphite))
  part(tube(0, 0.026, 0, 0.098, 0.098, 0.112, chrome), arm)
  part(rod([0, 0.05, -0.18], [0, 0.05, 0.92], 0.032, chrome), arm)
  part(rod([0, 0.05, 0.92], [-0.116, 0.032, 1.108], 0.032, chrome), arm)
  const shoe = part(
    box(-0.12, 0.015, 1.11, 0.128, 0.092, 0.226, 0xe89a4f, 0.016),
    arm,
  )
  shoe.rotation.y = -0.46
  part(tube(-0.12, -0.03, 1.11, 0.016, 0.009, 0.058, graphite), arm)
  part(tube(0.91, 0.439, 0.74, 0.129, 0.142, 0.065, chrome))
  const led = part(
    tube(0.91, 0.479, 0.74, 0.083, 0.083, 0.018, mat(0xff8655, true)),
  )
  const deckParts = []
  deck.traverse((o) => {
    if (o.isMesh) deckParts.push(o)
  })
  const onDeck = (o) => deckParts.includes(o)
  const transport = (o) => o?.parent === platter || o === led
  let armPosition = 0,
    rpm = 0
  function deckFrame(dt) {
    const local = window.vinylTrack
    const playing = !!(local?.playing() || window.studioAudio?.playing())
    const goal = playing ? 1 : 0
    armPosition = reduced.matches
      ? goal
      : armPosition + T.MathUtils.clamp(goal - armPosition, -dt / 530, dt / 530)
    const ease = armPosition * armPosition * (3 - 2 * armPosition)
    const fraction = local?.progress() || 0
    arm.rotation.y = -ease * (0.38 + 0.27 * fraction)
    arm.position.y =
      0.561 + 0.095 * (1 - ease) + 0.05 * Math.sin(ease * Math.PI)
    led.material.color.set(playing ? 0x85ffbb : 0xff8655)
    rpm += ((goal * 100) / 3 - rpm) * (1 - Math.exp(-dt / 165))
    if (!reduced.matches) platter.rotation.y -= (rpm * dt * Math.PI) / 30000
    if (armPosition !== goal) request()
  }
  function toggleRecord() {
    const local = window.vinylTrack
    if (local?.playing()) {
      local.pause()
    } else if (local?.loaded() && !window.studioAudio?.playing()) local.resume()
    else window.studioAudio?.toggleMute()
    request()
  }
  window.addEventListener('studio-sound', request)

  // Wisps rise from the mug in local desk coordinates.
  const steam = Array.from({ length: 3 }, (_, i) => {
    const g = new T.BufferGeometry()
    g.setAttribute(
      'position',
      new T.BufferAttribute(new Float32Array(3 * 20), 3),
    )
    const line = new T.Line(
      g,
      new T.LineBasicMaterial({
        color: 0xfff6e3,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      }),
    )
    line.frustumCulled = false
    scene.add(line)
    return line
  })
  function steamFrame(t) {
    steam.forEach((line, i) => {
      line.visible = !reduced.matches
      const a = line.geometry.attributes.position
      for (let k = 0; k < 20; k++) {
        const r = k / 19
        a.setXYZ(
          k,
          -3.85 +
            0.15 * i +
            Math.sin(t * 0.0018 - 6 * r + i) * (0.04 + 0.09 * r),
          0.99 + r * (0.8 + 0.11 * i + 0.14 * Math.sin(t * 0.001 + i)),
          1.37 + Math.cos(t * 0.001 + r * 5 + i) * 0.055,
        )
      }
      a.needsUpdate = true
      line.material.opacity = 0.24 + 0.13 * Math.sin(t * 0.002 + i * 2)
    })
  }
  // Screen geometry constants (exact 4:3 CRT glass aperture)
  const SCREEN_W = 3.936,
    SCREEN_H = 2.952,
    SCREEN_Y = 2.68,
    SCREEN_Z = 0.102
  const screenCorners = [
    new T.Vector3(-SCREEN_W / 2, SCREEN_Y + SCREEN_H / 2, SCREEN_Z), // TL
    new T.Vector3(SCREEN_W / 2, SCREEN_Y + SCREEN_H / 2, SCREEN_Z), // TR
    new T.Vector3(-SCREEN_W / 2, SCREEN_Y - SCREEN_H / 2, SCREEN_Z), // BL
    new T.Vector3(SCREEN_W / 2, SCREEN_Y - SCREEN_H / 2, SCREEN_Z), // BR
  ]

  const desktop = document.querySelector('main'),
    bezel = document.querySelector('#case'),
    rim = document.querySelector('#rim')

  // Dark glass backing for live desktop mode; canvas welcome card is used ONLY on small/compact screens.
  const screenMat = new T.MeshBasicMaterial({ color: 0x0b0c12 })
  const screen = mesh(
    new T.PlaneGeometry(SCREEN_W, SCREEN_H),
    screenMat,
    0,
    SCREEN_Y,
    SCREEN_Z,
    false,
  )

  // Compact-screen fallback texture (only instantiated/drawn when compact === true)
  let compactCanvas = null,
    compactTex = null
  function drawCompactWelcome() {
    if (!compactCanvas) {
      compactCanvas = document.createElement('canvas')
      compactCanvas.width = 1024
      compactCanvas.height = 768
      compactTex = new T.CanvasTexture(compactCanvas)
      compactTex.colorSpace = T.SRGBColorSpace
      compactTex.anisotropy = 4
    }
    const g = compactCanvas.getContext('2d'),
      dark = document.body.classList.contains('dark')
    const bg = dark ? '#222530' : '#f5f5ee',
      fg = dark ? '#f5f5ee' : '#181925'
    const rect = (x, y, w, h, c) => {
      g.fillStyle = c
      g.fillRect(x, y, w, h)
    }
    const label = (str, x, y, size, color = fg) => {
      g.font = size + 'px Grid,monospace'
      g.fillStyle = color
      g.fillText(str, x, y)
    }
    const wall = desktop.querySelector('#desk').dataset.wall || 'teal'
    rect(
      0,
      0,
      1024,
      768,
      wall === 'teal'
        ? dark
          ? '#235154'
          : '#71b5b1'
        : wall === 'night'
          ? '#25253b'
          : dark
            ? '#484859'
            : '#a8a9b9',
    )
    rect(0, 0, 1024, 58, bg)
    rect(0, 57, 1024, 3, fg)
    label('JD    File    View    Window    Special', 25, 39, 27)
    label(document.querySelector('time').textContent, 827, 39, 25)
    rect(72, 152, 762, 490, '#232434')
    rect(62, 142, 762, 490, fg)
    rect(66, 146, 754, 482, bg)
    for (let i = 0; i < 6; i++) rect(79, 153 + i * 6, 730, 2, fg)
    rect(314, 148, 261, 37, bg)
    label('Welcome', 373, 179, 27)
    rect(62, 196, 762, 3, fg)
    label('Jeeshan D Silva', 118, 343, 67)
    label('Computer Science  /  MITE', 122, 413, 32)
    rect(122, 490, 392, 76, fg)
    label('Open portfolio  >', 150, 540, 32, bg)
    for (const [i, title] of ['Work', 'About', 'Resume'].entries()) {
      const y = 141 + i * 171
      rect(871, y, 45, 16, '#191826')
      rect(871, y + 11, 101, 71, '#191826')
      rect(875, y + 4, 37, 14, '#cacbff')
      rect(875, y + 15, 93, 63, '#cacbff')
      rect(876, y + 20, 90, 3, '#fafaff')
      rect(854, y + 91, 136, 34, bg)
      g.textAlign = 'center'
      label(title, 922, y + 117, 24)
      g.textAlign = 'start'
    }
    if (desktop.classList.contains('scan')) {
      for (let y = 0; y < 768; y += 4) rect(0, y, 1024, 1, '#03283422')
    }
    compactTex.needsUpdate = true
    screenMat.color.set(0xffffff)
    screenMat.map = compactTex
    screenMat.needsUpdate = true
  }
  function useLiveScreenBacking() {
    screenMat.map = null
    screenMat.color.set(0x0b0c12)
    screenMat.needsUpdate = true
  }

  const tools = document.createElement('div'),
    back = document.createElement('button'),
    hud = document.createElement('div'),
    veil = document.createElement('div')
  tools.id = 'roomTools'
  tools.innerHTML =
    '<button>Enter desktop</button><button>Lamp</button><button>Recruiter</button>'
  back.id = 'back'
  back.textContent = '‹ Room'
  hud.id = 'studioHud'
  hud.innerHTML =
    '<div class="hud-tag">Jeeshan D Silva</div>' +
    '<div class="hud-tag">CS Student · MITE</div>' +
    '<div class="hud-row">' +
    '<span class="hud-tag hud-clock"></span>' +
    '<button type="button" class="hud-btn hud-mute" title="Toggle music" aria-label="Toggle music">♪</button>' +
    '<button type="button" class="hud-btn hud-cam" title="Toggle overview camera" aria-label="Toggle overview camera">⊡</button>' +
    '</div>'
  veil.id = 'fadeScreen'

  const hudClock = hud.querySelector('.hud-clock')
  const hudMute = hud.querySelector('.hud-mute')
  const hudCam = hud.querySelector('.hud-cam')
  function tickHudClock() {
    hudClock.textContent = new Date().toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
    })
  }
  tickHudClock()
  setInterval(tickHudClock, 1000)
  window.addEventListener('studio-sound', syncHudAudio)
  function syncHudAudio() {
    const m = window.studioAudio?.isMuted?.()
    hudMute.textContent = m ? '✕' : '♪'
    hudMute.setAttribute('aria-pressed', String(!m))
  }
  hudMute.onclick = (e) => {
    e.stopPropagation()
    window.studioAudio?.toggleMute()
    syncHudAudio()
  }

  document.body.append(canvas, hud, tools, back, veil)
  document.body.classList.add('studio')

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const mix = T.MathUtils.lerp
  const ZOOM_IN_MS = 1000
  const ZOOM_OUT_MS = 1000
  const FLY_MS = 2200

  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true

  const isCompactViewport = () => innerWidth <= 760 || innerHeight <= 580
  let compact = isCompactViewport()
  let liveMode = false
  let deskW = 800,
    deskH = 600

  const startsBehindIntro = document.body.classList.contains('bios-active')
  let active = true, // true when 3D scene is mounted and rendered
    interactive = false, // true when zoomed in and <main> accepts input
    x = 0,
    y = 0,
    dx = 0,
    dy = 0,
    dolly = 0,
    dollyGoal = 0,
    overview = startsBehindIntro && !compact ? 1 : 0,
    overviewGoal = overview,
    flyFrom = overview,
    flyActive = false,
    flyStart = 0,
    progress = 0,
    goal = 0,
    zoom = false,
    previous = 0,
    musicRequested = false,
    recruit = false,
    frame = 0,
    drag = null,
    contextLost = false,
    lastQuad = [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
    ],
    projTmp = new T.Vector3()

  const controls = document.createElement('div')
  controls.id = 'skyTools'
  controls.innerHTML =
    '<button type="button" id="dayNight" aria-label="Daylight"><span>☀ Day</span><span>☾ Night</span></button><button id="weather" type="button"></button>'
  document.body.append(controls)
  const toggle = controls.firstElementChild,
    weatherButton = controls.lastElementChild
  let lampOn = !destination
  const skyLight = new T.Color(0xbce8ff),
    blue = new T.Color(0x797dff)
  function updateSky() {
    toggle.setAttribute('aria-pressed', String(!!destination))
    toggle.title = destination ? 'Switch to night' : 'Switch to day'
    weatherButton.textContent =
      weather === 'auto' ? 'Auto sky' : weather === 'rain' ? 'Rain' : 'Clear'
    weatherButton.title = 'Cycle weather: auto, clear, rain'
    document.body.classList.toggle('daylight', !!destination)
    document.body.classList.toggle('lamp-off', !lampOn)
    tools.children[1].setAttribute('aria-pressed', String(lampOn))
    skyDirty = true
    request()
  }
  toggle.onclick = () => {
    destination = 1 - destination
    lampOn = !destination
    save('sky', destination ? 'day' : 'night')
    updateSky()
  }
  weatherButton.onclick = () => {
    weather =
      weather === 'auto' ? 'clear' : weather === 'clear' ? 'rain' : 'auto'
    save('weather', weather)
    updateSky()
  }
  function lighting(dt) {
    const step = reduced.matches ? 1 : dt / 1650
    daylight += T.MathUtils.clamp(destination - daylight, -step, step)
    const d = daylight * daylight * (3 - 2 * daylight)
    const lampTarget = lampOn ? 26 : 0
    lamp.intensity += T.MathUtils.clamp(
      lampTarget - lamp.intensity,
      -step * 56,
      step * 56,
    )
    bulb.material.color
      .set(0x554c48)
      .lerp(new T.Color(0xffde94), lamp.intensity / 26)
    hemi.intensity = 0.78 + lamp.intensity * 0.018 + d * 1.12
    key.intensity = 1 + lamp.intensity * 0.032 + d * (1.85 - rainLevel() * 0.55)
    key.color.set(0xffdfb5).lerp(new T.Color(0xfff9e7), d)
    fillLight.color.copy(blue).lerp(skyLight, d)
    fillLight.intensity = 48 + d * 42
    return (
      Math.abs(destination - daylight) > 0.0001 ||
      Math.abs(lamp.intensity - lampTarget) > 0.001
    )
  }
  const releases = new Map()
  function depress(cap) {
    if (
      !cap ||
      !active ||
      interactive ||
      zoom ||
      document.body.classList.contains('bios-active')
    )
      return
    clearTimeout(releases.get(cap))
    cap.position.y = 0.257
    if (!cap.userData.normal) cap.userData.normal = cap.material
    if (!cap.userData.down) cap.userData.down = mat(0x8cd6bf)
    cap.material = cap.userData.down
    request()
    releases.set(
      cap,
      setTimeout(() => {
        cap.material = cap.userData.normal
        cap.position.y = 0.333
        request()
      }, 165),
    )
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (!e.repeat) depress(keycaps.get(e.code))
    },
    true,
  )
  const surfaceRay = new T.Raycaster()
  const caps = [...keycaps.values()]
  function hitDesk(e) {
    surfaceRay.setFromCamera(
      new T.Vector2(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      ),
      camera,
    )
    return surfaceRay.intersectObjects(
      [...caps, mouse, stripe, ...deckParts],
      false,
    )[0]?.object
  }
  function request() {
    if (!frame && active && !contextLost) frame = requestAnimationFrame(paint)
  }

  function computeDeskSize() {
    const w = Math.max(1, innerWidth),
      h = Math.max(1, innerHeight)
    // Fill ~80% of window height at exact scale 1 (4:3), clamped on tall desktop windows
    deskH = Math.max(320, Math.round(Math.min(h * 0.8, (w * 0.88 * 3) / 4)))
    deskW = Math.round((deskH * 4) / 3)
  }

  function applyInteractive(next) {
    if (interactive === next) return
    interactive = next
    desktop.inert = !next
    desktop.classList.toggle('interactive', next)
    if (next) {
      back.hidden = false
      tools.hidden = true
      hud.hidden = true
      tools.inert = true
      hud.inert = true
      if (
        recruit ||
        document.querySelector('#sleep').classList.contains('idle')
      )
        document.querySelector('#sleep').hidden = true
      if (musicRequested) window.show('Music')
      musicRequested = false
      if (recruit) window.show('Recruiter')
      recruit = false
      if (!desktop.contains(document.activeElement))
        back.focus({ preventScroll: true })
    } else {
      document.querySelector('#menu').hidden = true
      back.hidden = true
      tools.hidden = false
      hud.hidden = false
      tools.inert = false
      hud.inert = false
      syncHudAudio()
    }
  }

  function enterLiveMode() {
    if (liveMode) return
    liveMode = true
    compact = false
    document.body.classList.add('studio-live')
    bezel.inert = true
    useLiveScreenBacking()
    // Move <main> out of #case so the separate 2D grey frame never wraps or clips it
    if (desktop.parentElement !== document.body) {
      document.body.append(desktop)
    }
    desktop.classList.add('live-screen')
    canvas.hidden = false
    veil.style.opacity = 0
    active = true
    // Always start with desktop non-interactive until zoomed in
    interactive = false
    desktop.inert = true
    desktop.classList.remove('interactive')
    back.hidden = progress < 1
    tools.hidden = progress >= 1
    hud.hidden = progress >= 1
    tools.inert = progress >= 1
    hud.inert = progress >= 1
    resize()
    window.dispatchEvent(new Event('resize'))
  }

  function enterCompactMode() {
    if (!liveMode && compact === true && rim.contains(desktop)) {
      drawCompactWelcome()
      resize()
      return
    }
    liveMode = false
    compact = true
    document.body.classList.remove('studio-live')
    desktop.classList.remove('live-screen', 'interactive')
    desktop.style.width = ''
    desktop.style.height = ''
    desktop.style.transform = ''
    if (desktop.parentElement !== rim) rim.append(desktop)
    bezel.inert = progress < 1
    desktop.inert = progress < 1
    drawCompactWelcome()
    // Reset compact state cleanly based on progress
    if (progress >= 1 && goal === 1) {
      active = false
      canvas.hidden = tools.hidden = hud.hidden = true
      back.hidden = false
      desktop.inert = false
      bezel.inert = false
    } else {
      active = true
      canvas.hidden = tools.hidden = hud.hidden = false
      back.hidden = true
      tools.inert = hud.inert = false
    }
    veil.style.opacity = 0
    canvas.style.opacity = 1
    resize()
    window.dispatchEvent(new Event('resize'))
  }

  function projectScreen() {
    camera.updateMatrixWorld()
    for (let i = 0; i < 4; i++) {
      projTmp.copy(screenCorners[i]).project(camera)
      lastQuad[i].x = (projTmp.x * 0.5 + 0.5) * innerWidth
      lastQuad[i].y = (-projTmp.y * 0.5 + 0.5) * innerHeight
    }
    return lastQuad
  }

  function fitLiveDesktop() {
    const q = projectScreen()
    // At exact zoomed-in rest state, snap cleanly to scale-1 integer translate3d for razor-sharp text & 1:1 dragging
    if (
      progress === 1 &&
      goal === 1 &&
      !flyActive &&
      overview < 0.0005 &&
      Math.abs(dolly) < 0.0005
    ) {
      const tx = Math.round((innerWidth - deskW) / 2)
      const ty = Math.round((innerHeight - deskH) / 2)
      desktop.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)'
      return
    }
    const m = quadToMatrix3d(deskW, deskH, q[0], q[1], q[2], q[3])
    if (m) desktop.style.transform = m
  }

  function resize() {
    const w = Math.max(1, innerWidth),
      h = Math.max(1, innerHeight)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(
      Math.min(
        compact ? 1.2 : 1.45,
        devicePixelRatio,
        Math.sqrt(2200000 / (w * h)),
      ),
    )
    renderer.setSize(w, h)
    if (liveMode) {
      computeDeskSize()
      desktop.style.width = deskW + 'px'
      desktop.style.height = deskH + 'px'
    }
    request()
  }

  function paint(now) {
    frame = 0
    if (!active || contextLost) return
    const dt = Math.min(120, Math.max(0, now - previous))
    previous = now

    if (zoom) {
      if (reduced.matches) {
        progress = goal
        overview = 0
        overviewGoal = 0
        dolly = 0
        dollyGoal = 0
        flyActive = false
      } else {
        const dur = goal ? ZOOM_IN_MS : ZOOM_OUT_MS
        progress = T.MathUtils.clamp(
          progress + ((goal ? 1 : -1) * dt) / dur,
          0,
          1,
        )
        const settle = 1 - Math.exp(-dt / 140)
        overview = mix(overview, 0, settle)
        dolly = mix(dolly, 0, settle)
        if (Math.abs(overview) < 0.0005) overview = 0
        if (Math.abs(dolly) < 0.0005) dolly = 0
        overviewGoal = 0
        dollyGoal = 0
        flyActive = false
      }
    } else {
      const follow = 1 - Math.exp(-dt / 95)
      x = mix(x, dx, follow)
      y = mix(y, dy, follow)
      dolly = mix(dolly, dollyGoal, follow)
      if (flyActive) {
        const ft = T.MathUtils.clamp((now - flyStart) / FLY_MS, 0, 1)
        overview = mix(
          flyFrom,
          overviewGoal,
          T.MathUtils.smootherstep(ft, 0, 1),
        )
        if (ft >= 1) {
          overview = overviewGoal
          flyActive = false
        }
      } else {
        const camFollow = 1 - Math.exp(-dt / 260)
        overview = mix(overview, overviewGoal, camFollow)
      }
    }

    const k = T.MathUtils.smootherstep(progress, 0, 1)
    const baseFar = Math.max(11.3, 17.8 / camera.aspect) - SCREEN_Z + dolly
    const far = mix(baseFar, baseFar * 1.92, overview)

    const px = liveMode
      ? deskH / SCREEN_H
      : Math.max(innerHeight / SCREEN_H, innerWidth / SCREEN_W)
    const near =
      innerHeight / (2 * px * Math.tan(T.MathUtils.degToRad(camera.fov / 2)))
    const distance = 1 / mix(1 / far, 1 / near, k)

    // Align smoothly straight-on toward the center of the CRT screen
    const aim = T.MathUtils.smootherstep(progress, 0, 1)
    const ox = mix(2.2, 6.4, overview)
    const oy = mix(
      2.77 + 3.4 * T.MathUtils.clamp(1 - camera.aspect, 0, 1),
      6.2,
      overview,
    )
    camera.position.set(
      (ox + x) * (1 - aim),
      SCREEN_Y + mix(-0.64, 0, aim) + (oy + y) * (1 - aim),
      distance + SCREEN_Z,
    )
    camera.lookAt(0.4 * (1 - aim), SCREEN_Y + mix(-0.64, 0, aim), SCREEN_Z)

    const uiOpacity = 1 - T.MathUtils.smootherstep(progress, 0, 0.25)
    tools.style.opacity = uiOpacity
    hud.style.opacity = uiOpacity
    tools.style.pointerEvents = uiOpacity > 0.05 ? 'auto' : 'none'
    hud.style.pointerEvents = uiOpacity > 0.05 ? '' : 'none'

    const changing = lighting(dt)
    if (changing || skyDirty) {
      drawWindowScene(now, shouldAnimateWindow())
      skyDirty = changing
      if (changing) request()
    }
    steamFrame(now)
    deckFrame(dt)
    // Update animated window scene at ~24 fps (pauses when zoomed in, hidden, or reduced motion)
    if (shouldAnimateWindow() && now - winLastDraw >= WIN_FRAME_MS - 2) {
      drawWindowScene(now, true)
    }

    // Render 3D scene continuously every frame
    renderer.render(scene, camera)

    if (liveMode) {
      // Keep the real <main> desktop locked to the 3D screen's 4 corners every frame!
      canvas.style.opacity = 1
      veil.style.opacity = 0
      fitLiveDesktop()

      if (progress === 1 && goal === 1) {
        zoom = false
        applyInteractive(true)
        stopWindow()
      } else if (progress === 0 && goal === 0) {
        zoom = false
        applyInteractive(false)
        if (!winTimer) scheduleWindow()
      } else if (progress < 1 && interactive) {
        applyInteractive(false)
        if (!winTimer) scheduleWindow()
      }
      if (zoom || flyActive || Math.abs(overviewGoal - overview) > 0.002) {
        tools.hidden = false
        hud.hidden = false
      }
    } else {
      // Compact mobile/small-screen fallback (preserves original behavior)
      const fade = T.MathUtils.smoothstep(progress, 0.72, 0.99)
      veil.style.opacity = fade
      if (progress === 1 && goal === 1) {
        stopWindow()
        cancelAnimationFrame(frame)
        frame = 0
        active = false
        zoom = false
        desktop.inert = false
        bezel.inert = false
        canvas.hidden = tools.hidden = hud.hidden = true
        back.hidden = false
        window.dispatchEvent(new Event('resize'))
        if (
          recruit ||
          document.querySelector('#sleep').classList.contains('idle')
        )
          document.querySelector('#sleep').hidden = true
        if (musicRequested) window.show('Music')
        musicRequested = false
        if (recruit) window.show('Recruiter')
        recruit = false
        if (!reduced.matches)
          veil.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 210,
            easing: 'ease-out',
          })
        veil.style.opacity = 0
        return
      }
      if (progress === 0 && goal === 0 && zoom) {
        zoom = false
        tools.inert = hud.inert = false
        scheduleWindow()
      }
    }

    if (
      zoom ||
      flyActive ||
      Math.abs(overviewGoal - overview) > 0.002 ||
      Math.abs(dx - x) + Math.abs(dy - y) + Math.abs(dollyGoal - dolly) > 0.008
    ) {
      request()
    }
  }

  let hoverOnly = false
  let hoverTimer = 0
  function cancelHover() {
    clearTimeout(hoverTimer)
    hoverTimer = 0
  }

  function startZoom(targetGoal, opts = {}) {
    if (contextLost) return
    cancelHover()
    hoverOnly = targetGoal === 1 && opts.pin === false
    tip.hidden = true
    if (opts.recruiter) recruit = true
    if (goal === targetGoal && (zoom || progress === targetGoal)) return

    if (targetGoal === 1 && !interactive) {
      window.studioAudio?.sfx?.('zoom')
    }
    goal = targetGoal
    if (targetGoal === 0) {
      musicRequested = false
      recruit = false
      if (liveMode) applyInteractive(false)
    }

    if (!active && !liveMode) {
      // Compact mode returning from desktop to room
      back.hidden = true
      bezel.inert = true
      desktop.inert = true
      document.querySelector('#menu').hidden = true
      drawCompactWelcome()
      active = true
      canvas.hidden = tools.hidden = hud.hidden = false
      tools.inert = hud.inert = true
      syncHudAudio()
      resize()
    }

    zoom = true
    flyActive = false
    tools.hidden = false
    hud.hidden = false
    tools.inert = targetGoal === 1
    hud.inert = targetGoal === 1
    previous = performance.now()
    if (reduced.matches) {
      progress = targetGoal
      overview = 0
      overviewGoal = 0
      dolly = 0
      dollyGoal = 0
    }
    cancelAnimationFrame(frame)
    paint(previous)
    request()
  }

  function toggleLamp() {
    lampOn = !lampOn
    updateSky()
    window.studioAudio?.sfx?.('switch')
    request()
  }

  const ray = new T.Raycaster()
  function hitLamp(e) {
    ray.setFromCamera(
      new T.Vector2(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      ),
      camera,
    )
    return ray.intersectObjects([shade, bulb]).length > 0
  }
  function isOverMonitor(clientX, clientY, pad = 0) {
    if (!liveMode) return false
    if (progress === 1 && !zoom) {
      return (
        clientX >= (innerWidth - deskW) / 2 - pad &&
        clientX <= (innerWidth + deskW) / 2 + pad &&
        clientY >= (innerHeight - deskH) / 2 - pad &&
        clientY <= (innerHeight + deskH) / 2 + pad
      )
    }
    return pointInQuad(clientX, clientY, lastQuad, pad)
  }

  function openDeck() {
    if (!active || zoom || progress !== 0) return
    musicRequested = true
    startZoom(1, { pin: true })
  }
  const tip = document.createElement('div')
  tip.id = 'deckHint'
  tip.hidden = true
  document.body.append(tip)
  canvas.addEventListener('pointerleave', () => (tip.hidden = true))
  canvas.addEventListener('pointerdown', () => (tip.hidden = true))
  // Hover previews the desktop. Explicit entry stays focused until Room.
  function hoverAllowed() {
    return liveMode && active && !contextLost && !document.hidden &&
      !document.body.classList.contains('bios-active') && !drag
  }
  function trackMonitor(e) {
    if (!hoverAllowed() || e.pointerType !== 'mouse' || e.buttons ||
        e.target.closest?.('#roomTools,#studioHud,#back,#biosIntro,#skyTools')) {
      cancelHover()
      return
    }
    const { clientX: x, clientY: y } = e
    const over = isOverMonitor(x, y, hoverOnly ? 14 : 0)
    const enter = !zoom && progress === 0 && over && !flyActive
    if (!enter && !(hoverOnly && !over)) {
      cancelHover()
      return
    }
    if (hoverTimer) return
    hoverTimer = setTimeout(() => {
      hoverTimer = 0
      if (!hoverAllowed()) return
      if (enter) {
        if (!zoom && !flyActive && progress === 0 && isOverMonitor(x, y))
          startZoom(1, { pin: false })
      } else if (hoverOnly && !isOverMonitor(x, y, 14) &&
          !document.activeElement?.matches('input,textarea,select,[contenteditable]')) {
        startZoom(0)
      }
    }, enter ? 110 : 200)
  }
  window.addEventListener('pointermove', trackMonitor, true)
  window.addEventListener('pointerdown', (e) => {
    cancelHover()
    if (hoverOnly && zoom && isOverMonitor(e.clientX, e.clientY, 14))
      hoverOnly = false
  }, true)
  window.addEventListener('blur', cancelHover)
  document.documentElement.addEventListener('pointerleave', cancelHover)
  document.addEventListener('visibilitychange', cancelHover)

  canvas.addEventListener('pointermove', (e) => {
    if (!active || progress > 0 || drag || zoom || e.pointerType === 'touch')
      return
    const target = hitDesk(e)
    tip.hidden = !onDeck(target)
    if (!tip.hidden) {
      tip.textContent = transport(target)
        ? window.vinylTrack?.playing() || window.studioAudio?.playing()
          ? 'Pause record'
          : 'Play record'
        : 'Open Music'
      tip.style.left = Math.min(innerWidth - 155, e.clientX + 15) + 'px'
      tip.style.top = Math.max(4, e.clientY - 42) + 'px'
    }
    canvas.style.cursor =
      hitLamp(e) || target
        ? 'pointer'
        : isOverMonitor(e.clientX, e.clientY)
          ? 'zoom-in'
          : 'default'
    if (reduced.matches) return
    const nx = e.clientX / innerWidth - 0.5,
      ny = e.clientY / innerHeight - 0.5
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) {
      dx = nx * 0.55
      dy = -ny * 0.38
    }
    request()
  })
  canvas.onpointerdown = (e) => {
    if (zoom || e.button !== 0 || progress >= 1) return
    drag = [e.clientX, e.clientY, dx, dy]
    canvas.style.cursor = 'grabbing'
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!drag || zoom || reduced.matches || !active) return
    dx = T.MathUtils.clamp(drag[2] + (drag[0] - e.clientX) * 0.012, -5.5, 2.3)
    dy = T.MathUtils.clamp(drag[3] + (e.clientY - drag[1]) * 0.009, -1.5, 2)
    request()
  }
  canvas.onpointerup = (e) => {
    if (drag && Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 8) {
      const target = hitDesk(e)
      if (onDeck(target)) {
        if (transport(target)) toggleRecord()
        else openDeck()
      } else if (target === mouse || target === stripe)
        startZoom(1, { pin: true })
      else if (target) depress(target)
      else if (hitLamp(e)) toggleLamp()
      else if (!liveMode || isOverMonitor(e.clientX, e.clientY, 18)) {
        startZoom(1, { pin: true })
      }
    }
    drag = null
    if (!zoom && progress === 0) {
      canvas.style.cursor = hitLamp(e)
        ? 'pointer'
        : isOverMonitor(e.clientX, e.clientY)
          ? 'zoom-in'
          : 'default'
    }
  }
  canvas.onpointercancel = () => {
    drag = null
    if (!zoom && progress === 0) canvas.style.cursor = 'default'
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!active || zoom || progress >= 1 || reduced.matches) return
      e.preventDefault()
      dollyGoal = T.MathUtils.clamp(dollyGoal + e.deltaY * 0.004, -3.2, 2.4)
      request()
    },
    { passive: false },
  )

  hudCam.onclick = (e) => {
    e.stopPropagation()
    if (!active || zoom || progress >= 1) return
    overviewGoal = overviewGoal > 0.5 ? 0 : 1
    flyFrom = overview
    flyStart = performance.now()
    flyActive = true
    hudCam.setAttribute('aria-pressed', String(overviewGoal > 0.5))
    request()
  }

  window.addEventListener('studio-start', () => {
    syncHudAudio()
    if (!active || !liveMode) return
    if (reduced.matches) {
      overview = overviewGoal = 0
      flyActive = false
      request()
      return
    }
    overviewGoal = 0
    flyFrom = overview
    flyStart = performance.now()
    flyActive = true
    request()
  })

  tools.children[0].onclick = () => startZoom(1, { pin: true })
  tools.children[1].onclick = toggleLamp
  tools.children[2].onclick = () => startZoom(1, { recruiter: true, pin: true })
  back.onclick = () => startZoom(0, { pin: false })

  window.addEventListener('resize', () => {
    const nextCompact = isCompactViewport()
    if (nextCompact && liveMode) {
      enterCompactMode()
    } else if (!nextCompact && !liveMode) {
      enterLiveMode()
    } else if (active || liveMode) {
      resize()
    }
  })

  window.addEventListener(
    'keydown',
    (e) => {
      if (document.body.classList.contains('bios-active')) return
      if (
        active &&
        !zoom &&
        progress === 0 &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !e.repeat &&
        e.key.toLowerCase() === 'm'
      ) {
        e.preventDefault()
        e.stopPropagation()
        openDeck()
        return
      }
      if (liveMode) {
        if (e.key === 'Enter' && !interactive && e.target === document.body) {
          startZoom(1, { pin: true })
          return
        }
        if (e.key === 'Escape') {
          if (zoom) {
            e.preventDefault()
            e.stopPropagation()
            startZoom(goal ? 0 : 1, { pin: goal === 0 })
            return
          }
          if (!interactive) {
            e.preventDefault()
            e.stopPropagation()
            overviewGoal = 0
            dx = dy = dollyGoal = 0
            request()
            return
          }
        }
        if (!interactive && !['Tab', 'Enter', ' '].includes(e.key)) {
          e.stopPropagation()
        }
      } else if (active) {
        if (e.key === 'Enter' && e.target === document.body)
          startZoom(1, { pin: true })
        if (e.key === 'Escape') {
          if (zoom) {
            musicRequested = false
            goal = 1 - goal
            recruit = false
            previous = performance.now()
            request()
          } else {
            dx = dy = dollyGoal = 0
            request()
          }
        }
        if (!['Tab', 'Enter', ' '].includes(e.key)) e.stopPropagation()
      }
    },
    true,
  )

  canvas.onwebglcontextlost = () => {
    stopWindow()
    contextLost = true
    liveMode = false
    active = false
    controls.remove()
    document.body.classList.remove('studio', 'studio-live')
    desktop.classList.remove('live-screen', 'interactive')
    desktop.style.width = ''
    desktop.style.height = ''
    desktop.style.transform = ''
    if (desktop.parentElement !== rim) rim.append(desktop)
    desktop.inert = false
    bezel.inert = false
    bezel.hidden = false
    canvas.hidden = tools.hidden = hud.hidden = back.hidden = true
  }

  document.fonts.ready.then(() => {
    if (compact) drawCompactWelcome()
    request()
  })
  setInterval(() => {
    if (compact && active && !zoom) {
      drawCompactWelcome()
      request()
    }
  }, 60000)

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopWindow()
    else {
      winLastReal = performance.now()
      scheduleWindow()
    }
  })
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      stopWindow()
      drawWindowScene(performance.now(), false)
      request()
    } else {
      winLastReal = performance.now()
      scheduleWindow()
    }
  })

  updateSky()
  // Initial mount
  syncHudAudio()
  if (compact) {
    enterCompactMode()
  } else {
    enterLiveMode()
  }
  previous = performance.now()
  cancelAnimationFrame(frame)
  paint(previous)
  scheduleWindow()
}

if (!location.search.includes('desktop'))
  try {
    studio()
  } catch (err) {
    console.warn('3D unavailable. Opening the desktop.', err)
    const d = document.querySelector('main')
    if (d) {
      document.querySelector('#rim').append(d)
      d.classList.remove('live-screen', 'interactive')
      d.style.width = ''
      d.style.height = ''
      d.style.transform = ''
      d.inert = false
    }
    document.querySelector('#case').hidden = false
    document.querySelector('#case').inert = false
    document.body.classList.remove('studio', 'studio-live')
    document
      .querySelectorAll(
        '#scene,#fadeScreen,#roomTools,#studioHud,#back,#skyTools',
      )
      .forEach((e) => e.remove())
  }
