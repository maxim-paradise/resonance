import { initLandscape } from './landscape.js'
import { copy } from './copy.js'

const $ = (selector) => document.querySelector(selector)
const repo = 'https://github.com/BohdanKrakoviatskyi/Resonance'
const downloads = {
  Windows: ['windows', 'v0.17.1/Resonance_0.17.1_x64-setup.exe'],
  // Apple Silicon and Intel Macs can report the same UA. Show the architecture before download.
  macOS: ['apple', null],
  Linux: ['linux', 'v0.17.1/Resonance_0.17.1_amd64.AppImage'],
  Android: ['get', 'mobile-v0.1.4/Resonance-Mobile-v0.1.4-arm64-v8a.apk'],
}

function platform(ua) {
  if (/android/i.test(ua)) return /armv7|i686|x86/i.test(ua) ? null : 'Android'
  if (/iphone|ipad|ipod|CrOS/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return
  if (/Windows/i.test(ua) && /Win64|WOW64|x64/i.test(ua)) return 'Windows'
  if (/Macintosh/.test(ua)) return 'macOS'
  if (/Linux/.test(ua) && /x86_64|amd64/i.test(ua)) return 'Linux'
}

const os = platform(navigator.userAgent)
const installer = $('#installer')
if (os) {
  if (downloads[os][1]) installer.href = repo + '/releases/download/' + downloads[os][1]
  installer.querySelector('use').setAttribute('href', '#' + downloads[os][0])
  const preferred = document.querySelector('[data-os="' + os + '"]')
  preferred?.classList.replace('g', 'p')
}

let lang = navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'en'
try {
  const saved = localStorage.getItem('rs-lang')
  if (saved === 'en' || saved === 'ru') lang = saved
} catch {
  /* Browser storage is optional. */
}
const t = (key) => copy[lang][key]
const reduced = new EventTarget()
const toggleMotion = $('.motion-button')
function setReduced(value) {
  reduced.matches = value
  document.documentElement.classList.toggle('still', value)
  toggleMotion.setAttribute('aria-pressed', !value)
  reduced.dispatchEvent(new Event('change'))
}
// Only a manual pause on this page can stop motion. Every visit starts animated.
setReduced(false)
toggleMotion.onclick = () => setReduced(!reduced.matches)

function translate() {
  document.documentElement.lang = lang
  document.title = t('title')
  $('meta[name=description]').content = t('description')
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t)
  for (const el of document.querySelectorAll('[data-label]')) el.ariaLabel = t(el.dataset.label)
  for (const el of document.querySelectorAll('[data-alt]')) el.alt = t(el.dataset.alt)
  for (const button of document.querySelectorAll('.lang')) button.textContent = lang === 'ru' ? 'EN' : 'RU'
  for (const img of document.querySelectorAll('[data-view]')) {
    img.src = import.meta.env.BASE_URL + 's_' + img.dataset.view + '_' + lang + '.webp'
  }
  for (const heading of document.querySelectorAll('.split')) {
    const title = heading.textContent
    heading.ariaLabel = title.replace('\n', ' ')
    heading.replaceChildren()
    let index = 0
    for (const line of title.split('\n')) {
      if (heading.childElementCount) heading.append(document.createElement('br'))
      for (const word of line.split(' ')) {
        const wordBox = document.createElement('span')
        wordBox.className = 'w'
        const text = document.createElement('span')
        text.textContent = word
        text.style.setProperty('--i', index++)
        wordBox.append(text)
        heading.append(wordBox, ' ')
      }
    }
  }
  if (os) installer.querySelector('span').textContent = t('downloadFor') + ' ' + os
  renderVerse()
}
for (const button of document.querySelectorAll('.lang')) {
  button.onclick = () => {
    lang = lang === 'ru' ? 'en' : 'ru'
    try {
      localStorage.setItem('rs-lang', lang)
    } catch {
      /* Private mode. */
    }
    translate()
  }
}

const menu = $('.menu')
const nav = $('#nav')
function openMenu(open) {
  nav.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', open)
  if (open) nav.querySelector('a').focus({ preventScroll: true })
}
menu.onclick = () => openMenu(!nav.classList.contains('open'))
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target)) openMenu(false)
})
document.addEventListener('focusin', (event) => {
  if (!nav.contains(event.target) && !menu.contains(event.target)) openMenu(false)
})
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    openMenu(false)
    menu.focus()
  }
})

const dialog = $('dialog')
for (const button of document.querySelectorAll('.shot')) {
  button.onclick = () => {
    const selected = button.querySelector('img:not([aria-hidden=true])')
    const preview = dialog.querySelector('img')
    preview.src = selected.src
    preview.alt = selected.alt
    dialog.showModal()
  }
}
dialog.onclick = (event) => {
  if (event.target === dialog || event.target.closest('button')) dialog.close()
}
const look = $('#look')
for (const button of document.querySelectorAll('[data-cover]')) {
  button.onclick = () => {
    const theme = button.dataset.cover
    look.dataset.theme = theme
    for (const option of look.querySelectorAll('[data-cover]')) {
      option.setAttribute('aria-pressed', option === button)
    }
    for (const view of look.querySelectorAll('[data-view]')) {
      view.setAttribute('aria-hidden', view.dataset.view !== theme)
    }
  }
}

const verse = $('#verse')
const toggleLyrics = $('.karaoke button')
let index = 0,
  words,
  timer,
  inView = false,
  paused = reduced.matches
function highlight(index) {
  const active = words[index]
  for (const word of words) {
    word.classList.toggle('highlight', word.parentElement === active.parentElement)
    word.classList.toggle('current', word === active)
  }
}
function karaoke() {
  $('.karaoke').classList.toggle('live', inView && !paused)
  toggleLyrics.ariaLabel = t(paused ? 'playLyrics' : 'pauseLyrics')
  toggleLyrics.title = toggleLyrics.ariaLabel
  toggleLyrics.setAttribute('aria-pressed', !paused)
  clearInterval(timer)
  if (!inView || paused || document.hidden) return
  timer = setInterval(() => {
    index = (index + 1) % words.length
    highlight(index)
  }, 620)
}
function renderVerse() {
  verse.replaceChildren()
  for (const line of t('verse')) {
    const row = document.createElement('div')
    for (const word of line.split(' ')) {
      const span = document.createElement('span')
      span.textContent = word
      row.append(span, ' ')
    }
    verse.append(row)
  }
  words = [...verse.querySelectorAll('span')]
  index = words.indexOf(verse.children[1].children[1])
  highlight(index)
  karaoke()
}
toggleLyrics.onclick = () => {
  paused = !paused
  karaoke()
}
new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting
  karaoke()
}).observe(verse)
document.addEventListener('visibilitychange', karaoke)
reduced.addEventListener('change', () => {
  paused = reduced.matches
  karaoke()
})

translate()
initLandscape(reduced)
