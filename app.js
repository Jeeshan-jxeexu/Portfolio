const pages = {
  Welcome:
    '<h2>Jeeshan D Silva</h2>Computer science student at MITE, Mangaluru. I build AI tools and web apps.<p>I like building tools that run locally. Explore my projects or get in touch.</p>',
  Projects:
    '<h2>JeeRAG</h2>PDF question answering with page references. I built a React interface and a FastAPI backend that retrieves text with ChromaDB and runs Llama 3.2 locally through Ollama. Work in progress.<hr><h2>My DSA Journey</h2>My Java practice in data structures and algorithms. <a target="_blank" rel="noopener noreferrer" href="https://github.com/Jeeshan-jxeexu/My-DSA-Journey">Browse solutions</a>',
  Contact:
    '<a href="mailto:dsjeeshan@gmail.com">dsjeeshan@gmail.com</a> · <a target="_blank" rel="noopener noreferrer" href="https://github.com/Jeeshan-jxeexu">GitHub</a> · <a target="_blank" rel="noopener noreferrer" href="https://www.linkedin.com/in/jeeshan-d-silva-46b47a381">LinkedIn</a>',
  Skills:
    'Python, Java, JavaScript and C.<p>React, FastAPI, LangChain, ChromaDB and Ollama.</p>Git, Fedora and Pop!_OS.',
  Education:
    'Mangalore Institute of Technology and Engineering<br>B.E. in Computer Science and Engineering<br>2024–2028 · CGPA 9.0/10',
  Experience:
    'LetsUpgrade campus ambassador · December 2025 to February 2026.<p>I promoted workshops and certification courses among students in Mangaluru.</p>',
  Events:
    'Forge Quest · October 2025<br>Hack-A-Day · November 2025<br>BugHunt · April 2026',
  Certificates:
    'Python and full-stack web development · Udemy<p>Prompt Engineering Basics · IBM</p>Data analytics and statistical analysis with R · Infosys Springboard',
}
const $ = (s) => document.querySelector(s),
  desk = $('#desk'),
  menu = $('#menu')
const folders = [
  'Projects',
  'Skills',
  'Education',
  'Experience',
  'Certificates',
  'Events',
  'Music',
  'Games',
  'Notes',
]
const cache = {}
function save(k, v) {
  cache[k] = v
  try {
    localStorage.setItem('jd.' + k, v)
  } catch {
    if (typeof hint === 'function')
      hint('Storage unavailable. Changes last only until reload.')
  }
}
function read(k) {
  if (Object.hasOwn(cache, k)) return cache[k]
  try {
    return localStorage.getItem('jd.' + k) || ''
  } catch {
    return ''
  }
}
function saved(k, fallback) {
  try {
    const value = JSON.parse(read(k))
    if (
      value &&
      typeof value === 'object' &&
      Array.isArray(value) === Array.isArray(fallback)
    )
      return value
  } catch {}
  return fallback
}
function point(v) {
  return Array.isArray(v) && v.length === 2 && v.every(Number.isFinite)
}
document.body.classList.toggle('dark', read('theme') === 'dark')
function icon(name) {
  const shapes = {
    Music:
      '<path fill="#ccccff" d="M9 6L27 2V24H25V9L11 12V27H9Z"/><ellipse fill="#c7cbff" cx="6" cy="26" rx="5" ry="4"/><ellipse fill="#c7cbff" cx="22" cy="23" rx="5" ry="4"/>',
    Games:
      '<path fill="#c6c6ff" d="M1 26V13L6 8H26L31 13V26H26L21 21H11L6 26Z"/><path stroke-width="3" d="M6 15h8M10 11v8M21 16h2M25 13h2"/>',
    Notes:
      '<path fill="#ffffcc" d="M3 3H28V22L21 29H3Z"/><path d="M21 29V22H28M7 10H23M7 14H20M7 18H18"/>',
    Portfolio:
      '<path fill="white" d="M1 11h30v10H1Z"/><path d="M5 17h2m3-3h17"/>',
    Welcome:
      '<path fill="white" d="M6 1h14l6 6v23H6Z"/><path d="M20 1v6h6M10 12h12m-12 4h12m-12 4h9"/>',
    Resume:
      '<path fill="#ccd" d="M3 2h23l3 3v24H3Z"/><path fill="white" d="M7 2h16v10H7Zm0 15h18v12H7Z"/><path d="M18 4h3v6h-3ZM10 21h12m-12 4h12"/>',
    Contact:
      '<path fill="white" d="M1 6h30v20H1Z"/><path fill="#bbc0ff" d="m1 6 15 12L31 6Z"/>',
    Theme:
      '<circle cx="16" cy="16" r="14" fill="white"/><path fill="#222" d="M16 2a14 14 0 0 0 0 28Z"/>',
    Trash:
      '<path fill="#ccc" d="M7 6h18l-2 24H9Z"/><path fill="white" d="M5 4h22v3H5ZM12 2h8v2h-8Z"/><path d="M12 9v19m4-19v19m4-19v19"/>',
  }
  return (
    '<svg viewBox="0 0 32 32" aria-hidden="true" stroke="black" fill="none">' +
    (shapes[name] ||
      '<path fill="#d0d2ff" d="M1 8l4-4h8l4 4h14v20H1Z"/><path stroke="white" d="M2 10h28M2 12h28M2 14h28M2 16h28M2 18h28M2 20h28M2 22h28M2 24h28M2 26h28"/>') +
    '</svg>'
  )
}
const tile = (n) =>
  '<button class="tile" data-go="' +
  n +
  '">' +
  icon(n) +
  '<span>' +
  n +
  '</span></button>'
const action = (n) =>
  '<button class="action" data-go="' + n + '">' + n + '</button>'
$('aside').innerHTML = [
  'Portfolio',
  'Welcome',
  'Contact',
  'Resume',
  'Theme',
  'Trash',
]
  .map(tile)
  .join('')
pages.Welcome += ['Projects', 'Resume', 'Contact'].map(action).join('')
pages.Help =
  'Click a folder to open it. Drag a title bar to move it. Use − to hide, □ to enlarge and Window to restore. Escape closes the front window. Home returns to the portfolio. Music plays files you choose on your device.'
pages.Resume =
  '<a class="action" target="_blank" href="resume.pdf">Open PDF</a> <a class="action" href="resume.pdf" download>Download PDF</a>'
const windows = new Map()
let order = 0
function front(w) {
  if (+w.style.zIndex !== order || !order) w.style.zIndex = ++order
}
function topWindow() {
  return [...desk.querySelectorAll('section:not([hidden])')]
    .sort((a, b) => a.style.zIndex - b.style.zIndex)
    .pop()
}
function move(w, x, y) {
  w.style.left =
    Math.max(0, Math.min(x, desk.clientWidth - w.offsetWidth)) + 'px'
  w.style.top =
    Math.max(0, Math.min(y, desk.clientHeight - w.offsetHeight)) + 'px'
}
function hide(w, close) {
  if (!w) return
  w.hidden = true
  if (close && w.querySelector('audio')) w.querySelector('audio').pause()
}
function show(n) {
  menu.hidden = true
  menu.style.top = ''
  if (system(n)) return
  const current = topWindow()
  if (n === 'Theme') {
    save('theme', document.body.classList.toggle('dark') ? 'dark' : 'light')
    return
  }
  if (n === 'Home') {
    windows.forEach((w) => hide(w))
    windows.get('Portfolio')?.observer?.disconnect()
    windows.get('Portfolio')?.remove()
    windows.delete('Portfolio')
    n = 'Portfolio'
  }
  if (n === 'Close') return hide(current, true)
  if (n === 'Minimize') return hide(current)
  if (n === 'Zoom') {
    current?.classList.toggle('big')
    return
  }
  if (n === 'List' || n === 'Icons') {
    show('Portfolio')
    $('.folders').classList.toggle('list', n === 'List')
    return
  }
  if (windows.has(n)) {
    const w = windows.get(n)
    w.hidden = false
    front(w)
    if (!w.classList.contains('big')) move(w, w.offsetLeft, w.offsetTop)
    return
  }
  const w = document.createElement('section')
  windows.set(n, w)
  w.setAttribute('aria-label', n)
  w.setAttribute('role', 'region')
  w.innerHTML =
    '<header><button title="Close">×</button><b>' +
    n +
    '</b><button title="Minimize">−</button><button title="Zoom">□</button></header><article></article>'
  desk.append(w)
  front(w)
  const a = w.querySelector('article')
  if (n === 'Portfolio') {
    a.insertAdjacentHTML(
      'beforebegin',
      '<small>9 items <span>Jeeshan D Silva</span><span>Portfolio</span></small>',
    )
    a.className = 'folders'
    a.innerHTML = folders.map(tile).join('')
  } else if (apps[n]) apps[n](a)
  else if (pages[n]) a.innerHTML = pages[n]
  const home = n === 'Portfolio'
  move(
    w,
    home ? desk.clientWidth * 0.036 : (desk.clientWidth - w.offsetWidth) / 2,
    home ? desk.clientHeight * 0.06 : desk.clientHeight * 0.19,
  )
  const pos = saved('pos' + n, [])
  if (point(pos) && innerWidth > 650) move(w, ...pos)
  w.onpointerdown = () => front(w)
  w.onfocusin = () => front(w)
  const h = w.querySelector('header')
  h.ondblclick = (e) => {
    if (!e.target.closest('button')) show('Zoom')
  }
  h.querySelectorAll('button').forEach((b) =>
    b.setAttribute('aria-label', b.title + ' ' + n),
  )
  h.onclick = (e) => {
    if (e.target.title) show(e.target.title)
  }
  h.onpointerdown = (e) => {
    if (e.target.closest('button') || w.classList.contains('big')) return
    const dx = e.clientX - w.offsetLeft,
      dy = e.clientY - w.offsetTop
    h.setPointerCapture(e.pointerId)
    h.onpointermove = (p) => move(w, p.clientX - dx, p.clientY - dy)
    h.onlostpointercapture = () => {
      h.onpointermove = null
      save('pos' + n, JSON.stringify([w.offsetLeft, w.offsetTop]))
    }
  }
  w.observer = new ResizeObserver(() => {
    if (!w.hidden && !w.classList.contains('big'))
      move(w, w.offsetLeft, w.offsetTop)
  })
  w.observer.observe(w)
}
document.onclick = (e) => {
  const btn = e.target.closest('button')
  const closing = !menu.hidden && btn && btn === menu.anchor
  menu.hidden = true
  menu.anchor = null
  if (closing) return
  if (!btn) return
  if (btn.dataset.go) return show(btn.dataset.go)
  if (!btn.closest('nav')) return
  const commands = {
    File: [
      'Ask',
      'Recruiter',
      'Portfolio',
      'Search',
      'Terminal',
      'Welcome',
      'Resume',
      'Contact',
      'Close',
    ],
    View: ['Preferences', 'Fullscreen', 'Icons', 'List', 'Theme', 'Zoom'],
    Window: [...windows.keys(), 'Minimize', 'Home'],
    Special: [
      'Terminal',
      'Music',
      'Games',
      'Notes',
      'Gallery',
      'Guestbook',
      'Search',
      'Preferences',
      'Trash',
      'Help',
      'Power',
    ],
  }
  menu.innerHTML = commands[btn.textContent]
    .map((n) => '<button data-go="' + n + '">' + n + '</button>')
    .join('')
  menu.anchor = btn
  menu.hidden = false
  menu.style.top = ''
  menu.style.left =
    Math.min(btn.offsetLeft, desk.clientWidth - menu.offsetWidth) + 'px'
}
document.onkeydown = (e) => {
  if (e.key === 'Escape') {
    if (menu.hidden) show('Close')
    else menu.hidden = true
  }
}
window.onresize = () =>
  windows.forEach((w) => {
    if (!w.hidden && !w.classList.contains('big'))
      move(w, w.offsetLeft, w.offsetTop)
  })
const apps = {
  Music(a) {
    a.innerHTML =
      '<label>Choose local audio files<input type="file" accept="audio/*" multiple></label><output></output><audio controls></audio><button class="action">Previous</button><button class="action">Next</button>'
    const audio = a.querySelector('audio'),
      input = a.querySelector('input'),
      buttons = a.querySelectorAll('button')
    let i = 0,
      url
    function play(index) {
      const files = input.files
      if (!files.length) return input.click()
      i = (index + files.length) % files.length
      if (url) URL.revokeObjectURL(url)
      audio.src = url = URL.createObjectURL(files[i])
      a.querySelector('output').textContent = files[i].name
      audio
        .play()
        .catch(
          () =>
            (a.querySelector('output').textContent =
              'Press play or choose another audio file.'),
        )
    }
    const playlist = document.createElement('div')
    a.append(playlist)
    input.onchange = () => {
      playlist.replaceChildren()
      Array.from(input.files).forEach((f, j) => {
        const b = document.createElement('button')
        b.className = 'action'
        b.textContent = j + 1 + '. ' + f.name
        b.onclick = () => play(j)
        playlist.append(b)
      })
      if (input.files.length) play(0)
      else {
        audio.pause()
        audio.removeAttribute('src')
        audio.load()
        if (url) URL.revokeObjectURL(url)
        a.querySelector('output').textContent = ''
      }
    }
    const cassette = document.createElement('div')
    cassette.className = 'cassette'
    cassette.innerHTML =
      '<b>JD &nbsp; / &nbsp; STEREO</b><div><i></i><i></i></div>'
    a.prepend(cassette)
    audio.onplay = () => {
      cassette.classList.add('playing')
      window.studioAudio?.duck(true)
    }
    audio.onpause = () => {
      cassette.classList.remove('playing')
      window.studioAudio?.duck(false)
    }
    audio.onended = () => {
      cassette.classList.remove('playing')
      window.studioAudio?.duck(false)
      play(i + 1)
    }
    audio.ontimeupdate = () =>
      cassette.style.setProperty(
        '--progress',
        ((audio.currentTime / audio.duration) * 100 || 0) + '%',
      )
    buttons[0].onclick = () => play(i - 1)
    buttons[1].onclick = () => play(i + 1)
  },
  Notes(a) {
    a.innerHTML =
      '<label>Local scratchpad<textarea></textarea></label><button class="action">Move to Trash</button>'
    const t = a.querySelector('textarea')
    t.value = read('note')
    t.oninput = () => save('note', t.value)
    a.querySelector('button').onclick = () => {
      if (!t.value) return
      save(
        'trash',
        JSON.stringify([
          ...saved('trash', []).filter((v) => typeof v === 'string'),
          t.value,
        ]),
      )
      save('note', (t.value = ''))
      show('Trash')
      apps.Trash(windows.get('Trash').querySelector('article'))
    }
  },
  Trash(a) {
    const notes = saved('trash', []).filter((v) => typeof v === 'string')
    a.textContent = notes.length ? 'Deleted notes' : 'Trash is empty.'
    notes.forEach((text, i) => {
      const p = document.createElement('p')
      p.textContent = text
      a.append(p)
      for (const label of ['Restore', 'Delete forever']) {
        const b = document.createElement('button')
        b.textContent = label
        b.className = 'action'
        a.append(b)
        b.onclick = () => {
          if (label === 'Restore') {
            save('note', [read('note'), text].filter(Boolean).join('\n'))
            show('Notes')
            windows.get('Notes').querySelector('textarea').value = read('note')
          } else if (b.dataset.confirm !== 'yes') {
            b.dataset.confirm = 'yes'
            b.textContent = 'Click again to delete'
            return
          }
          notes.splice(i, 1)
          save('trash', JSON.stringify(notes))
          apps.Trash(a)
        }
      }
    })
  },
  Games(a) {
    a.innerHTML =
      '<button class="action">Memory</button><button class="action">Tic-tac-toe</button><p></p><div class="game"></div><hr><div id="arcade"></div>'
    const board = a.querySelector('.game'),
      status = a.querySelector('p')
    const [memory, tic] = a.querySelectorAll('button')
    function start(pair) {
      board.innerHTML = ''
      board.style.gridTemplateColumns = 'repeat(' + (pair ? 4 : 3) + ',1fr)'
      status.textContent = pair
        ? 'Find the six pairs.'
        : 'Two players. X starts.'
      let first,
        locked = false,
        count = 0
      const deck = Array.from('ABCDEFABCDEF')
      for (let j = deck.length - 1; j > 0; j--) {
        const i = Math.floor(Math.random() * (j + 1))
        ;[deck[j], deck[i]] = [deck[i], deck[j]]
      }
      for (let i = 0; i < (pair ? 12 : 9); i++) {
        const b = document.createElement('button')
        board.append(b)
        b.textContent = pair ? '?' : ''
        b.setAttribute('aria-label', 'Square ' + (i + 1))
        b.onclick = () => {
          if (locked || b.disabled) return
          b.disabled = true
          if (pair) {
            b.textContent = deck[i]
            if (!first) {
              first = b
              return
            }
            const other = first
            first = null
            if (other.textContent === b.textContent) {
              if (++count === 6) status.textContent = 'All pairs found!'
            } else {
              locked = true
              setTimeout(() => {
                for (const x of [other, b]) {
                  x.textContent = '?'
                  x.disabled = false
                }
                locked = false
              }, 650)
            }
          } else {
            const mark = (b.textContent = count++ % 2 ? 'O' : 'X')
            locked = [
              '012',
              '345',
              '678',
              '036',
              '147',
              '258',
              '048',
              '246',
            ].some((line) =>
              [...line].every((j) => board.children[j].textContent === mark),
            )
            status.textContent = locked
              ? mark + ' wins!'
              : count === 9
                ? 'Draw'
                : (count % 2 ? 'O' : 'X') + ' to play'
          }
        }
      }
    }
    memory.onclick = () => start(true)
    tic.onclick = () => start(false)
    start(true)
    arcade(a.querySelector('#arcade'))
  },
}
