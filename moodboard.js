(() => {
  'use strict'
  const $ = id => document.getElementById(id)
  const all = slamsonCollection
  const items = new Map(all.map(item => [item.id, item]))
  const types = all.filter(r => r.group === 'type')
  const board = $('moodboard'), stage = $('board-art'), dialog = $('reference')
  const tabs = [...board.querySelectorAll('[data-board]')]
  const key = 'slamson.picks.1'
  const list = str => [...new Set((str || '').split('.').filter(id => items.has(id)))]
  const shared = list(new URLSearchParams(location.search).get('picks'))
  let saved = []
  try { saved = list(localStorage.getItem(key)) } catch {}
  let filter = shared.length ? 'shared' : 'mix'
  let mix = 0, current = 0, playlist = [], headline = '', changed = false
  const pad = n => String(n).padStart(2, '0')
  const shuffle = [
    ['gran', 'iv', 'tom', 'milk', 'sprite', 'gap'],
    ['fubu', 'marb', 'apple', 'wu', 'penny', 'imac'],
    ['hare', 'cross', 'tribe', 'nin', 'mc', 'pepsi'],
    ['kani', 'out', 'voltron', 'ck', 'vw', 'mike']
  ].map(([a,d,e,f,h,i],n) => {
    const [c,g,j,k] = types.slice(n*4,n*4+4).map(t => t.id)
    return [a,c,d,e,f,g,h,i,j,k]
  })
  const sequences = {mix:shuffle.flat(), shared}
  for (const t of ['hoops', 'hiphop', 'pop', 'type']) {
    sequences[t] = all.filter(r => r.group === t).map(r => r.id)
  }
  const mixed = () => filter === 'mix'
  const picks = () => filter === 'saved' || filter === 'shared'
  const textTool = document.createElement('canvas').getContext('2d')
  const loading = new Set()
  const ready = new Set()
  const fit = el => {
    const font = 'b'+el.dataset.face
    const sample = el.firstElementChild
    if (!el.clientWidth || !el.clientHeight) return
    if (document.fonts && !ready.has(font) && !loading.has(font)) {
      loading.add(font)
      document.fonts.load('80px '+font).then(() => {
        ready.add(font)
        document.querySelectorAll('[data-face="'+el.dataset.face+'"]').forEach(fit)
      }).catch(() => {})
    }
    textTool.font = '100px '+font
    const m = textTool.measureText(sample.textContent)
    const width = Math.max(m.width,(m.actualBoundingBoxLeft||0)+(m.actualBoundingBoxRight||0),1)
    const height = Math.max(65,(m.actualBoundingBoxAscent||0)+(m.actualBoundingBoxDescent||0))
    sample.style.fontSize = Math.min(100*el.clientWidth*.86/width,100*el.clientHeight*(el.closest('[data-filter=type]') ? .60 : .68)/height)+'px'
    sample.style.transform = 'translateY('+(((m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2-34)/100)+'em)'
  }
  const fitAll = () => document.querySelectorAll('[data-face]').forEach(fit)
  const resize = new ResizeObserver(entries => entries.forEach(entry => fit(entry.target)))
  const specimen = item => {
    const el = document.createElement('span')
    el.className = 'specimen'
    el.dataset.face = item.id
    el.style.cssText = 'background:'+item.bg+';color:'+item.fg+';font-family:b'+item.id+',sans-serif'
    const word = document.createElement('span')
    word.textContent = headline.trim() || item.sample
    el.append(word)
    resize.observe(el)
    return el
  }
  // Warm the other spreads only when the reader reaches the last part of the deck.
  let nearBoard = location.hash === '#moodboard'
  const prefetch = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return
    prefetch.disconnect()
    nearBoard = true
    for (const item of all) {
      if (!item.art) continue
      const preload = new Image()
      preload.fetchPriority = 'low'
      preload.src = 'assets/board/'+item.id+'.jpg'
    }
  },{rootMargin:'600px'})
  prefetch.observe(board)
  const picture = (item,full) => {
    const img = new Image()
    img.alt = item.alt
    img.decoding = 'async'
    img.loading = full || nearBoard ? 'eager' : 'lazy'
    img.draggable = false
    img.src = 'assets/board/'+item.id+'.jpg'
    return img
  }
  const label = item => item.brand ? item.brand+' · '+item.title : item.title
  const note = text => {
    const n = document.createElement('span')
    n.className = 'reference-label'
    n.textContent = text
    return n
  }
  const tile = (id,index) => {
    const item = items.get(id), isType = item.group === 'type'
    const btn = document.createElement('button')
    btn.className = 'ref-tile '+(isType?'typographic':'photographic')
    btn.dataset.item = id
    btn.setAttribute('aria-label','View '+label(item))
    btn.setAttribute('aria-haspopup','dialog')
    if (isType) btn.style.color = item.fg
    btn.append(isType ? specimen(item) : picture(item,false))
    btn.append(note(isType ? item.title : item.brand+' · '+item.year))
    if (mixed()) btn.style.gridArea = 'acdefghijk'[index]
    btn.addEventListener('click',() => openItem(id))
    return btn
  }
  function applySaved() {
    $('n-saved').textContent = saved.length
    stage.querySelectorAll('[data-item]').forEach(btn => {
      btn.classList.toggle('in-picks', saved.includes(btn.dataset.item))
    })
    const on = saved.includes(playlist[current])
    $('save-ref').setAttribute('aria-pressed',String(on))
    $('save-ref').textContent = on ? 'Saved ✓' : '+ Save'
    $('save-ref').title = on ? 'Remove from saved' : 'Save this reference'
  }
  function draw() {
    const list = mixed() ? shuffle[mix] : filter === 'saved' ? saved : sequences[filter]
    board.dataset.filter = filter
    tabs.forEach(btn => btn.setAttribute('aria-pressed',String(btn.dataset.board === filter)))
    $('mix-controls').hidden = !mixed()
    $('mix-no').textContent = pad(mix+1)+' / '+pad(shuffle.length)
    $('flip').hidden = mixed() || !list.length
    $('try-type').hidden = filter !== 'type'
    $('picks-options').hidden = !picks() || !list.length
    $('share-board').textContent = 'Copy link'
    $('pick-link').hidden = true
    $('saved-note').textContent = filter === 'shared' ? 'Shared selection' : 'Saved on this browser'
    $('board-hint').textContent = filter === 'type' ? '16 typefaces to try on the rookie issue.' :
      mixed() ? 'Open a reference for the story. Swipe to flip.' : 'Open a reference to see the full piece.'
    stage.className = mixed() ? 'collage'+(mix%2?' reverse':'') : 'gallery'
    stage.querySelectorAll('[data-face]').forEach(el => resize.unobserve(el))
    stage.replaceChildren(...list.map(tile))
    if (!list.length) {
      const empty = document.createElement('p')
      empty.textContent = 'Open any reference and hit Save to keep it here.'
      const back = document.createElement('button')
      back.className = 'board-action'
      back.textContent = 'Browse the mix'
      back.onclick = () => change('mix')
      stage.append(empty,back)
      $('board-hint').textContent = 'Selections stay in this browser.'
    }
    applySaved()
  }
  function change(group) {
    filter = group
    draw()
    board.scrollIntoView({block:'start'})
  }
  document.querySelector('nav a[href="#moodboard"]').addEventListener('click',()=>board.scrollIntoView({block:'start'}))
  const flipMix = dir => {
    mix = (mix+dir+shuffle.length)%shuffle.length
    draw()
    if (board.getBoundingClientRect().top > 10) board.scrollIntoView({block:'start'})
  }
  function updateHeadline(value) {
    headline = value
    $('try-text').value = $('ref-input').value = value
    document.querySelectorAll('[data-face]').forEach(el => {
      el.firstElementChild.textContent = value.trim() || items.get(el.dataset.face).sample
    })
    fitAll()
  }
  function read() {
    const item = items.get(playlist[current]), type = item.group === 'type'
    const pic = $('ref-image')
    const prev = pic.querySelector('[data-face]')
    if (prev) resize.unobserve(prev)
    dialog.classList.toggle('type-view',type)
    pic.replaceChildren(type ? specimen(item) : picture(item,true))
    $('ref-no').textContent = pad(current+1)+' / '+pad(playlist.length)
    $('prev-ref').disabled = $('next-ref').disabled = playlist.length < 2
    $('ref-title').textContent = item.title
    $('ref-meta').textContent = type ? 'Type sample' : item.brand+'  •  '+item.year
    $('ref-story').textContent = item.story || ''
    $('ref-story').hidden = type
    $('ref-test').hidden = !type
    $('ref-input').placeholder = item.sample || ''
    $('ref-idea').textContent = item.idea
    $('ref-src').textContent = type ? 'Get the font' : 'Read the story'
    $('ref-src').href = item.link
    applySaved()
    dialog.scrollTop = 0
    if (type) requestAnimationFrame(fitAll)
  }
  function openItem(id) {
    document.dispatchEvent(new Event('reference-open'))
    playlist = [...(filter === 'saved' ? saved : sequences[filter])]
    if (!playlist.length) return
    current = Math.max(0,playlist.indexOf(id))
    changed = false
    read()
    dialog.showModal()
  }
  function step(dir) {
    current = (current+dir+playlist.length)%playlist.length
    read()
  }
  function close() {dialog.close()}
  dialog.addEventListener('close',() => {
    const old = mix
    if (mixed()) mix = Math.floor(current/shuffle[0].length)
    if ((changed && filter==='saved') || old !== mix) draw()
    const btn = stage.querySelector('[data-item="'+playlist[current]+'"]')
    if (btn) {
      btn.focus({preventScroll:true})
      const r = btn.getBoundingClientRect()
      if (r.bottom < 0 || r.top > innerHeight-60) btn.scrollIntoView({block:'center'})
    }
  })
  $('save-ref').onclick = () => {
    const id = playlist[current]
    saved = saved.includes(id) ? saved.filter(other => other!==id) : [...saved,id]
    changed = true
    try { localStorage.setItem(key,saved.join('.')) } catch {
      $('saved-note').textContent = 'Session only'
    }
    applySaved()
  }
  $('share-board').onclick = async () => {
    const url = new URL(location.href)
    url.search = ''
    url.searchParams.set('picks',(filter==='shared'?shared:saved).join('.'))
    url.hash = 'moodboard'
    const input = $('pick-link')
    input.value = url.href
    input.hidden = false
    try {
      await navigator.clipboard.writeText(url.href)
      $('share-board').textContent = 'Copied'
    } catch {
      input.select()
    }
  }
  if (shared.length) {
    const tab = document.createElement('button')
    tab.textContent = 'Shared'
    tab.dataset.board = 'shared'
    tabs[0].parentNode.append(tab)
    tabs.push(tab)
  }
  tabs.forEach(el => el.onclick = () => change(el.dataset.board))
  $('flip').onclick = () => openItem()
  $('prev-mix').onclick = () => flipMix(-1)
  $('next-mix').onclick = () => flipMix(1)
  $('prev-ref').onclick = () => step(-1)
  $('next-ref').onclick = () => step(1)
  dialog.querySelector('.ref-close').onclick = close
  dialog.onclick = e => {if (e.target===dialog) close()}
  $('try-text').oninput = $('ref-input').oninput = e => updateHeadline(e.target.value)
  $('reset-type').onclick = () => updateHeadline('')
  addEventListener('keydown',e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input') || e.defaultPrevented) return
    if (e.key!=='ArrowLeft' && e.key!=='ArrowRight') return
    const dir = e.key==='ArrowLeft' ? -1 : 1
    if (dialog.open) {e.preventDefault(); step(dir)}
    else if (board.getBoundingClientRect().top < innerHeight*.44 && !$('lightbox').open) {
      e.preventDefault()
      if (mixed()) flipMix(dir)
      else if (stage.querySelector('button[data-item]')) openItem(dir===1 ? undefined : stage.lastElementChild.dataset.item)
    }
  },true)
  function swipe(el,move) {
    let start = null
    el.addEventListener('touchstart',e => {
      start = e.touches.length===1 && !e.target.closest('input') ? e.touches[0] : null
    },{passive:true})
    el.addEventListener('touchend',e => {
      if (!start || e.touches.length) return
      const end = e.changedTouches[0]
      const dx = start.clientX-end.clientX, dy = start.clientY-end.clientY
      start = null
      if (Math.abs(dx) > Math.max(42,Math.abs(dy)*1.5)) {
        if (e.cancelable) e.preventDefault()
        move(dx>0?1:-1)
      }
    },{passive:false})
  }
  swipe(dialog,step)
  swipe(stage,dir => {
    if (mixed()) flipMix(dir)
    else {
      const i = tabs.findIndex(btn => btn.dataset.board===filter)
      change(tabs[(i+dir+tabs.length)%tabs.length].dataset.board)
    }
  })
  draw()
})()
