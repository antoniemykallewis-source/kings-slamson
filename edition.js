(() => {
  'use strict'
  const $ = id => document.getElementById(id)
  const spreads = [...document.querySelectorAll('.spread')]
  const read = matchMedia('(max-aspect-ratio: 10/11), (max-width: 760px) and (orientation: portrait)')
  const two = n => String(n).padStart(2, '0')
  const fromHash = () => Math.max(0, spreads.findIndex(el => '#' + el.id === location.hash))
  let current = fromHash()
  const menu = $('index')
  const viewer = $('viewer')
  const dialogOpen = () => menu.open || viewer.open
  const titles = spreads.map((page, n) => {
    const b = document.createElement('button')
    const num = document.createElement('span')
    num.textContent = two(n+1)
    b.append(num, page.dataset.title)
    b.addEventListener('click', () => { menu.close(); go(n) })
    $('titles').append(b)
    return b
  })
  function select(n) {
    current = n
    spreads.forEach((el, i) => {
      el.classList.toggle('shown', i === n)
      titles[i].setAttribute('aria-current', String(i === n))
    })
    $('position').textContent = two(n + 1) + ' / ' + two(spreads.length)
    $('meter').firstElementChild.style.width = 100*(n+1)/spreads.length + '%'
    $('prev').disabled = n === 0 && (!read.matches || scrollY < 10)
    $('next').textContent = n === spreads.length-1 ? 'Cover' : 'Next'
    if (location.hash !== '#' + spreads[n].id) {
      try { history.replaceState(null, '', '#' + spreads[n].id) } catch {}
    }
  }
  function go(n) {
    n = Math.max(0, Math.min(n, spreads.length-1))
    select(n)
    if (read.matches) spreads[n].scrollIntoView({block:'start', behavior:'instant'})
  }
  function size() {
    const scale = Math.min(innerWidth/1600, (innerHeight-$('bar').offsetHeight)/900)
    document.documentElement.style.setProperty('--scale', String(scale))
  }
  const next = () => go((current+1) % spreads.length)
  const prev = () => go(current-1)
  $('next').onclick = next
  $('prev').onclick = prev
  $('toc').onclick = () => { menu.showModal(); titles[current].focus() }
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close())
  for (let dialog of [viewer,menu]) {
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return
      const r = dialog.getBoundingClientRect()
      if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) dialog.close()
    })
  }
  document.querySelectorAll('.zoom').forEach(img => {
    img.tabIndex = 0
    img.setAttribute('role','button')
    img.setAttribute('aria-haspopup','dialog')
    img.setAttribute('aria-label','Enlarge image. ' + img.alt)
    img.onclick = () => {
      const photo = new Image()
      photo.alt = img.alt
      photo.src = img.src
      photo.onclick = () => viewer.close()
      $('label').textContent = img.dataset.caption || img.closest('figure')?.querySelector('figcaption')?.textContent || img.alt
      $('media').replaceChildren(photo)
      viewer.showModal()
    }
    img.onkeydown = e => {
      if (['Enter',' '].includes(e.key)) { e.preventDefault(); img.click() }
    }
  })
  if (!document.fullscreenEnabled) $('expand').hidden = true
  $('expand').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch { $('expand').hidden = true }
  }
  document.addEventListener('fullscreenchange', () => {
    $('expand').textContent = document.fullscreenElement ? 'Exit full' : 'Fullscreen'
    size()
  })
  addEventListener('keydown', e => {
    if (dialogOpen() || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return
    const action = {ArrowRight:next, ArrowLeft:prev, Home:()=>go(0), End:()=>go(spreads.length-1)}
    if (!read.matches) Object.assign(action, {PageDown:next, PageUp:prev, ArrowDown:next, ArrowUp:prev})
    if (!e.target.closest('button,a,img') && !read.matches) action[' '] = next
    if (action[e.key]) { e.preventDefault(); action[e.key]() }
  })
  let last=0, delta=0, lockedUntil=0
  addEventListener('wheel', e => {
    if (read.matches || dialogOpen() || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return
    const t = performance.now()
    const fresh = t-last > 160
    last = t
    if (fresh) delta = 0
    if (t < lockedUntil) return
    delta += e.deltaY * (e.deltaMode === 1 ? 16 : 1)
    if (Math.abs(delta) < 52) return
    go(current + Math.sign(delta))
    delta=0
    lockedUntil=t+680
  }, {passive:true})
  let start
  addEventListener('touchstart', e => {start = e.touches.length === 1 ? e.touches[0] : null}, {passive:true})
  addEventListener('touchend', e => {
    if (dialogOpen() || !start || window.visualViewport?.scale > 1.01) return
    const x=start.clientX-e.changedTouches[0].clientX, y=start.clientY-e.changedTouches[0].clientY
    if (Math.abs(x)>65 && Math.abs(x)>2*Math.abs(y)) go(current+Math.sign(x))
    else if (!read.matches && Math.abs(y)>65 && 2*Math.abs(x)<Math.abs(y)) go(current+Math.sign(y))
    start=null
  }, {passive:true})
  let waiting=false
  addEventListener('scroll', () => {
    if (!read.matches || waiting || dialogOpen()) return
    waiting=true
    requestAnimationFrame(() => {
      let i=0
      while(i+1<spreads.length && spreads[i+1].getBoundingClientRect().top < innerHeight*.32) i++
      if (scrollY + innerHeight >= document.documentElement.scrollHeight - 5) i=spreads.length-1
      if (i!==current || i===0) select(i)
      waiting=false
    })
  }, {passive:true})
  read.addEventListener('change',()=>{ size(); go(current) })
  addEventListener('hashchange',()=>go(fromHash()))
  addEventListener('resize',size)
  document.documentElement.classList.add('enhanced')
  size()
  go(current)
  if (read.matches) addEventListener('load',()=>{if (fromHash() === current) go(current)},{once:true})
})()
