// Retro BIOS/POST intro sequence & procedural Web Audio ambient music
;(() => {
  if (location.search.includes('desktop')) return

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')

  function readPref(k) {
    try {
      return localStorage.getItem('jd.' + k) || ''
    } catch {
      return ''
    }
  }
  function savePref(k, v) {
    try {
      localStorage.setItem('jd.' + k, v)
    } catch {}
  }

  // --- Procedural Web Audio Engine (works 100% offline, zero external files) ---
  let ctx = null,
    masterGain = null,
    musicLoop = null,
    muted = readPref('bgm') === 'off',
    pausedBySystem = false,
    ducked = false,
    musicStarted = false,
    lpNode = null,
    bar = 0

  const beatMs = 460
  const barMs = beatMs * 8
  const chords = [
    [174.61, 220.0, 261.63, 329.63],
    [164.81, 196.0, 246.94, 293.66],
    [146.83, 174.61, 220.0, 261.63],
    [130.81, 164.81, 196.0, 246.94],
  ]
  const melody = [
    [523.25, 0, 440.0, 392.0, 0, 329.63, 392.0, 0],
    [493.88, 0, 392.0, 293.66, 0, 329.63, 392.0, 0],
    [440.0, 0, 349.23, 261.63, 0, 293.66, 329.63, 0],
    [392.0, 0, 329.63, 261.63, 0, 246.94, 261.63, 0],
  ]

  // The room sets main.inert while the desktop is out of focus.
  const display = document.querySelector('main')
  const roomGain = 0.34
  const desktopGain = roomGain * 0.25
  new MutationObserver(() => applyGain(0.32)).observe(display, {
    attributes: true,
    attributeFilter: ['inert'],
  })
  function targetGain() {
    if (muted || pausedBySystem || ducked || document.hidden) return 0
    return display.inert ? roomGain : desktopGain
  }

  function applyGain(smoothing = 0.08) {
    window.dispatchEvent(new Event('studio-sound'))
    if (!masterGain || !ctx) return
    masterGain.gain.cancelScheduledValues(ctx.currentTime)
    masterGain.gain.setTargetAtTime(targetGain(), ctx.currentTime, smoothing)
  }

  function ensureAudio() {
    if (ctx) {
      if (ctx.state === 'suspended' && !document.hidden)
        ctx.resume().catch(() => {})
      return ctx
    }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
    ctx.addEventListener('statechange', () =>
      window.dispatchEvent(new Event('studio-sound')),
    )
    masterGain = ctx.createGain()
    masterGain.gain.value = targetGain()
    masterGain.connect(ctx.destination)
    return ctx
  }

  function playBootChime() {
    const c = ensureAudio()
    if (!c || muted) return
    const t = c.currentTime + 0.01
    // Punchy retro "jump in" sound: quick tactile press + rising synth sweep + bright chime
    // 1. Tactile click/thump
    const click = c.createOscillator()
    const clickG = c.createGain()
    click.type = 'triangle'
    click.frequency.setValueAtTime(160, t)
    click.frequency.exponentialRampToValueAtTime(55, t + 0.07)
    clickG.gain.setValueAtTime(0.22, t)
    clickG.gain.exponentialRampToValueAtTime(0.0001, t + 0.08)
    click.connect(clickG).connect(masterGain)
    click.start(t)
    click.stop(t + 0.09)

    // 2. Rising "jump-in" sweep
    const sweep = c.createOscillator()
    const sweepG = c.createGain()
    sweep.type = 'sine'
    sweep.frequency.setValueAtTime(196, t + 0.02)
    sweep.frequency.exponentialRampToValueAtTime(587.33, t + 0.24)
    sweepG.gain.setValueAtTime(0.0001, t + 0.02)
    sweepG.gain.linearRampToValueAtTime(0.14, t + 0.06)
    sweepG.gain.exponentialRampToValueAtTime(0.0001, t + 0.34)
    sweep.connect(sweepG).connect(masterGain)
    sweep.start(t + 0.02)
    sweep.stop(t + 0.36)

    // 3. Soft shimmering landing chord
    const freqs = [392.0, 493.88, 587.33, 783.99]
    freqs.forEach((f, i) => {
      const osc = c.createOscillator()
      const g = c.createGain()
      osc.type = 'triangle'
      const st = t + 0.14 + i * 0.045
      osc.frequency.setValueAtTime(f, st)
      g.gain.setValueAtTime(0.0001, st)
      g.gain.exponentialRampToValueAtTime(0.075, st + 0.025)
      g.gain.exponentialRampToValueAtTime(0.0001, st + 0.72)
      osc.connect(g).connect(masterGain)
      osc.start(st)
      osc.stop(st + 0.76)
    })
  }

  function scheduleBar() {
    if (
      !ctx ||
      ctx.state !== 'running' ||
      document.hidden ||
      pausedBySystem ||
      muted ||
      ducked
    )
      return
    const nowT = ctx.currentTime + 0.05
    const chord = chords[bar % chords.length]
    const line = melody[bar % melody.length]

    chord.forEach((f, idx) => {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle'
      osc.frequency.setValueAtTime(f, nowT)
      osc.detune.value = (idx - 1.5) * 4
      const dur = barMs / 1000
      g.gain.setValueAtTime(0.0001, nowT)
      g.gain.linearRampToValueAtTime(0.055, nowT + 0.65)
      g.gain.linearRampToValueAtTime(0.04, nowT + dur - 0.8)
      g.gain.exponentialRampToValueAtTime(0.0001, nowT + dur + 0.2)
      osc.connect(g).connect(lpNode)
      osc.start(nowT)
      osc.stop(nowT + dur + 0.25)
    })

    line.forEach((f, step) => {
      if (!f) return
      const st = nowT + step * (beatMs / 1000)
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f, st)
      g.gain.setValueAtTime(0.0001, st)
      g.gain.exponentialRampToValueAtTime(0.065, st + 0.025)
      g.gain.exponentialRampToValueAtTime(0.0001, st + 1.1)
      osc.connect(g).connect(lpNode)
      osc.start(st)
      osc.stop(st + 1.15)
    })

    bar++
  }

  function startLoop() {
    if (
      musicLoop ||
      !musicStarted ||
      document.hidden ||
      pausedBySystem ||
      muted ||
      ducked
    )
      return
    scheduleBar()
    musicLoop = setInterval(scheduleBar, barMs)
  }

  function stopLoop() {
    if (!musicLoop) return
    clearInterval(musicLoop)
    musicLoop = null
  }

  function startMusic() {
    if (musicStarted) {
      applyGain()
      startLoop()
      return
    }
    const c = ensureAudio()
    if (!c) return
    musicStarted = true

    lpNode = c.createBiquadFilter()
    lpNode.type = 'lowpass'
    lpNode.frequency.value = 980
    lpNode.Q.value = 0.7
    lpNode.connect(masterGain)

    const delay = c.createDelay(1.0)
    delay.delayTime.value = 0.38
    const fb = c.createGain()
    fb.gain.value = 0.28
    const wet = c.createGain()
    wet.gain.value = 0.22
    lpNode.connect(delay)
    delay.connect(fb).connect(delay)
    delay.connect(wet).connect(masterGain)

    applyGain()
    startLoop()
  }

  function setMuted(next, remember = true) {
    muted = Boolean(next)
    if (remember) savePref('bgm', muted ? 'off' : 'on')
    applyGain()
    if (muted) stopLoop()
    else if (musicStarted && !pausedBySystem && !ducked && !document.hidden) {
      ensureAudio()
      startLoop()
    }
    syncSoundButtons()
  }

  function toggleMute() {
    if (!musicStarted) {
      setMuted(false)
      startMusic()
    } else {
      setMuted(!muted)
    }
  }

  // Expose lightweight controls for app.js (Music app) and extras.js (Power sleep)
  window.studioAudio = {
    toggleMute,
    playing: () => musicStarted && targetGain() > 0 && ctx?.state === 'running',
    pause() {
      pausedBySystem = true
      stopLoop()
      applyGain()
    },
    resume() {
      pausedBySystem = false
      if (musicStarted && !muted && !ducked && !document.hidden) {
        ensureAudio()
        applyGain()
        startLoop()
      }
    },
    duck(active) {
      ducked = Boolean(active)
      if (ducked) stopLoop()
      applyGain()
      if (
        !ducked &&
        musicStarted &&
        !muted &&
        !pausedBySystem &&
        !document.hidden
      ) {
        ensureAudio()
        startLoop()
      }
    },
    setMuted,
    isMuted: () => muted,
    sfx(kind) {
      if (muted || pausedBySystem || document.hidden) return
      const c = ensureAudio()
      if (!c) return
      const t = c.currentTime
      const osc = c.createOscillator()
      const g = c.createGain()
      if (kind === 'switch') {
        osc.type = 'square'
        osc.frequency.setValueAtTime(520, t)
        osc.frequency.exponentialRampToValueAtTime(190, t + 0.045)
        g.gain.setValueAtTime(0.06, t)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055)
        osc.connect(g).connect(masterGain)
        osc.start(t)
        osc.stop(t + 0.06)
      } else if (kind === 'zoom') {
        osc.type = 'sine'
        osc.frequency.setValueAtTime(196, t)
        osc.frequency.exponentialRampToValueAtTime(392, t + 0.24)
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(0.055, t + 0.05)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34)
        osc.connect(g).connect(masterGain)
        osc.start(t)
        osc.stop(t + 0.36)
      }
    },
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopLoop()
      applyGain()
      if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {})
    } else if (musicStarted && !muted && !pausedBySystem && !ducked) {
      ensureAudio()
      applyGain()
      startLoop()
    }
  })

  // --- Sound toggle buttons (in 3D room bar & 2D desktop nav) ---
  const roomSoundBtn = document.createElement('button')
  roomSoundBtn.id = 'roomSoundBtn'
  roomSoundBtn.type = 'button'
  roomSoundBtn.setAttribute('aria-label', 'Toggle background music')
  roomSoundBtn.onclick = (e) => {
    e.stopPropagation()
    toggleMute()
  }

  const navSoundBtn = document.createElement('button')
  navSoundBtn.id = 'navSoundBtn'
  navSoundBtn.type = 'button'
  navSoundBtn.title = 'Toggle background music'
  navSoundBtn.setAttribute('aria-label', 'Toggle background music')
  navSoundBtn.onclick = (e) => {
    e.stopPropagation()
    toggleMute()
  }

  function syncSoundButtons() {
    window.dispatchEvent(new Event('studio-sound'))
    const label = muted ? '♪ Off' : '♪ On'
    roomSoundBtn.textContent = label
    roomSoundBtn.setAttribute('aria-pressed', String(!muted))
    navSoundBtn.textContent = muted ? '♪×' : '♪'
    navSoundBtn.setAttribute('aria-pressed', String(!muted))
  }
  syncSoundButtons()

  function attachSoundButtons() {
    const roomTools = document.querySelector('#roomTools')
    if (roomTools && !roomSoundBtn.isConnected) roomTools.append(roomSoundBtn)
    const nav = document.querySelector('nav')
    const themeBtn = nav?.querySelector('[data-go="Theme"]')
    if (nav && themeBtn && !navSoundBtn.isConnected) {
      nav.insertBefore(navSoundBtn, themeBtn)
    }
  }
  attachSoundButtons()
  // room.js runs after intro.js and appends #roomTools dynamically.
  // Stop watching once attached or after 5s (e.g. if WebGL falls back to 2D).
  const toolsWatcher = new MutationObserver(() => {
    attachSoundButtons()
    if (roomSoundBtn.isConnected && navSoundBtn.isConnected) {
      toolsWatcher.disconnect()
    }
  })
  toolsWatcher.observe(document.body, { childList: true })
  setTimeout(() => toolsWatcher.disconnect(), 5000)

  // --- Two-Stage Intro: 1) BIOS Resource Loader -> 2) Minimal START Box ---
  const today = new Date().toLocaleDateString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric',
  })

  const intro = document.createElement('div')
  intro.id = 'biosIntro'
  intro.setAttribute('role', 'dialog')
  intro.setAttribute('aria-modal', 'true')
  intro.setAttribute('aria-label', 'Jeeshan D Silva Portfolio Showcase')

  intro.innerHTML =
    '<div class="bios-post" id="biosPost">' +
    '<div class="bios-header-grid">' +
    '<div>D Silva,<br>Jeeshan Inc.</div>' +
    '<div>Released: ' +
    today +
    '<br>JDSBIOS (C)2026 Jeeshan D Silva Inc.,</div>' +
    '</div>' +
    '<p class="bios-gap">JDS S13 2024-2026 Special UC131S</p>' +
    '<p class="bios-tight">JDS Showcase(tm) XX 113<br>Checking RAM : <span id="biosRam">0</span> OK</p>' +
    '<p class="bios-gap">LOADING RESOURCES (<span id="biosCount">0/9</span>)</p>' +
    '<div class="bios-res" id="biosRes"></div>' +
    '<div class="bios-cursor bios-post-cursor" aria-hidden="true">_</div>' +
    '<div class="bios-post-foot">' +
    'Press <strong>ESC</strong> to skip the memory test<br>' +
    today +
    '</div>' +
    '</div>' +
    '<div class="bios-box" id="biosBox" hidden>' +
    '<div class="bios-lines">' +
    '<div>Jeeshan D Silva Portfolio Showcase 2026</div>' +
    '<div>Click start to begin <span class="bios-cursor" aria-hidden="true">_</span></div>' +
    '</div>' +
    '<div class="bios-btn-wrap">' +
    '<button type="button" id="biosStart">START</button>' +
    '</div>' +
    '</div>'

  const skip = document.createElement('button')
  skip.id = 'skipIntro'
  skip.textContent = 'Skip intro'
  skip.onclick = () => {
    showStartBox()
    enterStudio(!muted)
  }
  intro.append(skip)
  document.body.append(intro)
  document.body.classList.add('bios-active')

  const postEl = intro.querySelector('#biosPost')
  const ramEl = intro.querySelector('#biosRam')
  const countEl = intro.querySelector('#biosCount')
  const resEl = intro.querySelector('#biosRes')
  const boxEl = intro.querySelector('#biosBox')
  const startBtn = intro.querySelector('#biosStart')

  const resources = [
    'app.js',
    'extras.js',
    'arcade.js',
    'signal.js',
    'grid.ttf',
    'evening.webp',
    'night.webp',
    'room.js',
    'startup',
  ]

  let phase = 'post', // 'post' | 'start' | 'done'
    resTimer = 0,
    ramTimer = 0,
    dismissed = false

  function showStartBox() {
    if (phase !== 'post') return
    phase = 'start'
    clearInterval(ramTimer)
    clearTimeout(resTimer)
    skip.hidden = true
    postEl.hidden = true
    boxEl.hidden = false
    startBtn.focus({ preventScroll: true })
  }

  function runPost() {
    if (reduced.matches) {
      showStartBox()
      return
    }
    let ram = 0
    ramTimer = setInterval(() => {
      ram = Math.min(14000, ram + 1400)
      ramEl.textContent = String(ram)
      if (ram >= 14000) clearInterval(ramTimer)
    }, 35)

    let i = 0
    function nextRes() {
      if (phase !== 'post') return
      if (i >= resources.length) {
        resTimer = setTimeout(showStartBox, 320)
        return
      }
      const name = resources[i++]
      const pct = Math.round((i / resources.length) * 100)
      countEl.textContent = i + '/' + resources.length
      const row = document.createElement('div')
      row.className = 'bios-res-row'
      row.innerHTML =
        '<span>Loaded ' + name + '</span><span>... ' + pct + '%</span>'
      resEl.append(row)
      resTimer = setTimeout(nextRes, 130 + Math.random() * 80)
    }
    resTimer = setTimeout(nextRes, 220)
  }

  function enterStudio(withMusic) {
    if (dismissed || phase !== 'start') return
    dismissed = true
    phase = 'done'
    setMuted(!withMusic)
    if (withMusic) {
      playBootChime()
      setTimeout(startMusic, 480)
    }
    document.body.classList.remove('bios-active')
    intro.classList.add('bios-exit')
    window.dispatchEvent(
      new CustomEvent('studio-start', { detail: { withMusic } }),
    )
    setTimeout(
      () => {
        intro.remove()
        const firstTool = document.querySelector('#roomTools button')
        if (firstTool && !firstTool.closest('[hidden]')) {
          firstTool.focus({ preventScroll: true })
        }
      },
      reduced.matches ? 0 : 480,
    )
  }

  startBtn.onclick = () => enterStudio(!muted)

  window.addEventListener(
    'keydown',
    (e) => {
      if (dismissed) return
      if (phase === 'post' && e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        showStartBox()
        return
      }
      if (phase === 'start' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault()
        e.stopPropagation()
        enterStudio(!muted)
        return
      }
      e.stopPropagation()
    },
    true,
  )

  runPost()
})()
