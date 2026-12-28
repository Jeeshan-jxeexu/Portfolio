// The room and the regular desktop share these applications.
pages.Projects = pages.Projects.replace(
  'Work in progress.',
  'Work in progress.<p>' + action('Retrieval demo') + '</p>',
)
const originalAsk = apps.Ask
apps.Ask = (a) => {
  originalAsk(a)
  const prompts = document.createElement('div')
  for (const label of [
    'What did you build?',
    'Where do you study?',
    'Which languages do you use?',
    'How can I reach you?',
  ]) {
    const b = document.createElement('button')
    b.className = 'action'
    b.textContent = label
    b.onclick = () => {
      a.querySelector('input').value = label
      a.querySelector('form').requestSubmit()
    }
    prompts.append(b)
  }
  a.append(prompts)
}
apps['Retrieval demo'] = (a) => {
  a.innerHTML =
    '<h2>Find a passage</h2><p>Try the retrieval step of JeeRAG with sample notes. This browser demo counts matching words. The full project uses embeddings.</p><label>Sample document · one page per line<textarea></textarea></label><form><input aria-label="Question" required value="Which database stores the embeddings?"><button class="action">Search pages</button></form><output aria-live="polite"></output>'
  const notes = a.querySelector('textarea'),
    form = a.querySelector('form')
  notes.value = [
    'FastAPI accepts a PDF and splits the text into overlapping chunks.',
    'ChromaDB is the vector database that stores the embeddings.',
    'Ollama runs Llama 3.2 locally to generate answers with page references.',
  ].join('\n')
  form.onsubmit = (e) => {
    e.preventDefault()
    const terms = (s) =>
      new Set(
        (s.toLowerCase().match(/[a-z0-9]+/g) || []).filter(
          (w) =>
            w.length > 1 &&
            ![
              'which',
              'the',
              'an',
              'what',
              'in',
              'and',
              'is',
              'how',
              'does',
              'to',
              'with',
              'for',
            ].includes(w),
        ),
      )
    const q = terms(form.querySelector('input').value)
    const rows = notes.value
      .split('\n')
      .map((line, i) => ({
        line,
        i,
        words: [...terms(line)].filter((w) => q.has(w)),
      }))
      .sort((a, b) => b.words.length - a.words.length)
    const row = rows[0]
    a.querySelector('output').innerText = row.words.length
      ? 'Page ' +
        (row.i + 1) +
        ' · ' +
        row.words.length +
        ' matching words\n' +
        row.line
      : 'No matching words. Try PDF, embeddings or Ollama.'
  }
  form.requestSubmit()
}

// Small music dock and frequency meter for local files.
apps.Music = (a) => {
  a.innerHTML =
    '<div class="cassette"><b>JD / STEREO</b><div><i></i><i></i></div></div><canvas class="spectrum" width="320" height="48"></canvas><output>Choose or drop audio files here.</output><audio controls></audio><div class="transport"><button>Prev</button><button>Play</button><button>Next</button><button>Shuffle</button><button>Repeat</button></div><label>Volume<input type="range" min="0" max="100"></label><label>Add tracks<input type="file" multiple accept="audio/*"></label><div class="songs"></div>'
  const player = a.querySelector('audio'),
    tape = a.querySelector('.cassette'),
    screen = a.querySelector('canvas'),
    ctx = screen.getContext('2d'),
    out = a.querySelector('output')
  const [prev, play, next, shuffle, repeat] = a.querySelectorAll('button')
  const picker = a.querySelector('[type=file]'),
    vol = a.querySelector('[type=range]'),
    list = a.querySelector('.songs')
  let files = [],
    index = -1,
    link,
    random = false,
    again = false,
    mixer,
    analyser,
    data,
    frame
  const dock = document.createElement('div')
  dock.id = 'nowPlaying'
  dock.innerHTML =
    '<button title="Pause track">Ⅱ</button><button data-go="Music"></button><button title="Next track">▶▶</button>'
  main.append(dock)
  const [pauseMini, songMini, nextMini] = dock.children
  function displayDock() {
    dock.hidden = !a.parentElement.hidden || player.paused
  }
  new MutationObserver(displayDock).observe(a.parentElement, {
    attributes: true,
    attributeFilter: ['hidden'],
  })
  displayDock()
  function draw() {
    ctx.clearRect(0, 0, 320, 48)
    analyser?.getByteFrequencyData(data)
    for (let i = 0; i < 40; i++) {
      let height =
        data && !player.paused ? 2 + data[Math.floor(i * 1.7)] / 6 : 2
      ctx.fillStyle = i % 4 === 0 ? '#bcb5ff' : '#8dd7c7'
      ctx.fillRect(i * 8, 48 - height, 6, height)
    }
    if (
      !player.paused &&
      !a.parentElement.hidden &&
      !main.inert &&
      !document.hidden &&
      !matchMedia('(prefers-reduced-motion:reduce)').matches
    )
      frame = requestAnimationFrame(draw)
  }
  function meter() {
    cancelAnimationFrame(frame)
    draw()
  }
  new MutationObserver(meter).observe(a.parentElement, {
    attributes: true,
    attributeFilter: ['hidden'],
  })
  new MutationObserver(meter).observe(main, {
    attributes: true,
    attributeFilter: ['inert'],
  })
  document.addEventListener('visibilitychange', meter)
  function listen() {
    try {
      if (!mixer && window.AudioContext) {
        mixer = new AudioContext()
        analyser = mixer.createAnalyser()
        analyser.fftSize = 256
        data = new Uint8Array(analyser.frequencyBinCount)
        mixer
          .createMediaElementSource(player)
          .connect(analyser)
          .connect(mixer.destination)
      }
      mixer?.resume()
    } catch {}
    player
      .play()
      .catch(
        () =>
          (out.textContent = 'This file could not play. Try another track.'),
      )
  }
  function load(i) {
    if (!files.length) return picker.click()
    index = (i + files.length) % files.length
    if (link) URL.revokeObjectURL(link)
    player.src = link = URL.createObjectURL(files[index])
    out.textContent = songMini.textContent = files[index].name
    ;[...list.children].forEach((b, j) =>
      b.setAttribute('aria-pressed', String(j === index)),
    )
    listen()
  }
  function add(items) {
    const fresh = Array.from(items).filter(
      (f) =>
        f.type.startsWith('audio/') ||
        /\.(mp3|wav|m4a|ogg|flac)$/i.test(f.name),
    )
    if (!fresh.length) return
    const start = files.length
    files.push(...fresh)
    fresh.forEach((f, j) => {
      const b = document.createElement('button')
      b.textContent = f.name
      b.onclick = () => load(j + start)
      list.append(b)
    })
    if (start === 0) load(0)
  }
  picker.onchange = () => {
    add(picker.files)
    picker.value = ''
  }
  a.ondragover = (e) => {
    e.preventDefault()
    a.classList.add('drop')
  }
  a.ondragleave = () => a.classList.remove('drop')
  a.ondrop = (e) => {
    e.preventDefault()
    a.classList.remove('drop')
    add(e.dataTransfer.files)
  }
  vol.value = read('volume') || 65
  vol.oninput = () => {
    player.volume = vol.value / 100
    save('volume', vol.value)
  }
  vol.oninput()
  player.onvolumechange = () => {
    vol.value = player.volume * 100
    save('volume', vol.value)
  }
  play.onclick = pauseMini.onclick = () =>
    index < 0 ? load(0) : player.paused ? listen() : player.pause()
  next.onclick = nextMini.onclick = () =>
    load(
      index +
        1 +
        (random
          ? Math.floor(Math.random() * Math.max(1, files.length - 1))
          : 0),
    )
  prev.onclick = () => load(index - 1)
  shuffle.onclick = () =>
    shuffle.setAttribute('aria-pressed', String((random = !random)))
  repeat.onclick = () =>
    repeat.setAttribute('aria-pressed', String((again = !again)))
  player.onended = () => (again ? load(index) : next.onclick())
  player.ontimeupdate = () =>
    tape.style.setProperty(
      '--progress',
      ((player.currentTime / player.duration) * 100 || 0) + '%',
    )
  let restoreAmbient = false
  window.vinylTrack = {
    loaded: () => index >= 0 && !player.error,
    playing: () => !player.paused && !player.ended && player.readyState >= 2,
    progress: () => player.currentTime / player.duration || 0,
    pause() {
      restoreAmbient = !window.studioAudio?.isMuted()
      window.studioAudio?.setMuted(true, false)
      player.pause()
    },
    resume: listen,
  }
  for (const name of ['playing', 'waiting', 'error', 'seeked'])
    player.addEventListener(name, () =>
      window.dispatchEvent(new Event('studio-sound')),
    )
  player.onplay = player.onpause = () => {
    const p = !player.paused
    window.studioAudio?.duck(p)
    if (p && restoreAmbient) {
      window.studioAudio?.setMuted(false, false)
      restoreAmbient = false
    }
    tape.classList.toggle('playing', p)
    pet.classList.toggle('dance', p)
    play.textContent = p ? 'Pause' : 'Play'
    displayDock()
    meter()
  }
  meter()
}

const oldPet = pet.onclick
let visits = 0
pet.onclick = () => {
  visits++
  if (visits % 3 === 1) hint('Purr… Click me again for a snack.')
  else if (visits % 3 === 2) hint('Pixel ate a fish. ♥')
  else oldPet()
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches)
    pet.animate(
      [{ translate: '0 0' }, { translate: '0 -14px' }, { translate: '0 0' }],
      { duration: 340 },
    )
}
main.addEventListener('pointermove', (e) => {
  if (
    e.pointerType !== 'mouse' ||
    e.buttons ||
    main.inert ||
    pet.hidden ||
    matchMedia('(prefers-reduced-motion:reduce)').matches
  )
    return
  const p = pet.getBoundingClientRect(),
    x = e.clientX - p.x
  if (Math.abs(e.clientY - p.y) < 72 && Math.abs(x) > 70 && Math.abs(x) < 190)
    pet.style.left =
      Math.max(
        0,
        Math.min(
          main.clientWidth - 50,
          e.clientX - main.getBoundingClientRect().x - 55,
        ),
      ) + 'px'
})

// Keep the lighting control available on the standalone and compact desktops.
window.addEventListener('DOMContentLoaded', () => {
  const btn = document.createElement('button')
  btn.id = 'desktopSky'
  document.querySelector('time').after(btn)
  function sync() {
    const day = read('sky') === 'day'
    btn.title = day ? 'Switch to night' : 'Switch to day'
    btn.setAttribute('aria-label', btn.title)
    btn.textContent = day ? '☀' : '☾'
    document.body.classList.toggle('daylight', day)
  }
  btn.onclick = (e) => {
    e.stopPropagation()
    const room = document.querySelector('#dayNight')
    if (room) room.click()
    else save('sky', read('sky') === 'day' ? 'night' : 'day')
    sync()
  }
  document.querySelector('#dayNight')?.addEventListener('click', sync)
  sync()
})
