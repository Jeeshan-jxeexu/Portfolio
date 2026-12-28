// The filter is applied only during a short burst. No duplicate interactive DOM.
;(() => {
  const glass = document.querySelector('main')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const grain = document.createElement('canvas')
  grain.width = grain.height = 192
  const ctx = grain.getContext('2d')
  const pixels = ctx.createImageData(192, 192)
  for (let i=0; i<pixels.data.length; i+=4) {
    const value = Math.random() > .5 ? 255 : 0
    pixels.data.set([value,value,value,Math.random()*26],i)
  }
  ctx.putImageData(pixels,0,0)
  glass.style.setProperty('--grain', 'url(' + grain.toDataURL() + ')')

  // Neutral channels preserve the screen. Red offsets a handful of thin rows.
  const map = document.createElement('canvas')
  map.width=8; map.height=600
  const g=map.getContext('2d')
  g.fillStyle='rgb(128,128,128)'; g.fillRect(0,0,8,600)
  for(const [start,height,tone] of [[49,2,217],[92,6,78],[99,2,165],[154,1,5],[195,13,184],[208,3,15],[314,4,96],[435,1,4],[502,6,244],[514,2,82]]){
    g.fillStyle='rgb('+tone+',128,128)'
    g.fillRect(0,start,8,height)
  }
  document.body.insertAdjacentHTML('beforeend',
   '<svg width="0" height="0" aria-hidden="true" style="position:absolute;width:0;height:0;pointer-events:none"><defs>'+
   '<filter id="tracking" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">'+
   '<feImage href="'+map.toDataURL()+'" preserveAspectRatio="none" x="0" y="0" width="100%" height="100%" result="map"/>'+
   '<feDisplacementMap in="SourceGraphic" in2="map" scale="17" xChannelSelector="R" yChannelSelector="G"/></filter></defs></svg>')
  let timer, end
  function schedule(delay) {
    clearTimeout(timer)
    if (reduced.matches || glass.inert || document.hidden || !glass.classList.contains('signal')) return
    timer=setTimeout(() => {
      if (!glass.inert && !document.hidden && document.querySelector('#sleep').hidden &&
          !document.activeElement.matches('textarea,input,select,[contenteditable]') &&
          !glass.querySelector('button:active,header:active')) {
        glass.classList.add('tracking')
        clearTimeout(end)
        end=setTimeout(()=>glass.classList.remove('tracking'),145)
      }
      schedule(14500+Math.random()*12000)
    },delay)
  }
  let enabled
  function refresh(){
    const state=[glass.inert,glass.classList.contains('signal'),document.hidden,reduced.matches].join()
    if(enabled===state)return
    enabled=state
    glass.classList.remove('tracking')
    schedule(1100)
  }
  new MutationObserver(refresh).observe(glass,{attributes:true,attributeFilter:['inert','class']})
  document.addEventListener('visibilitychange',refresh)
  reduced.addEventListener('change',refresh)
  refresh()
})()

// Keep the pointer sprite inside the CRT, even during captured window drags.
;(() => {
  const display = document.querySelector('main')
  const pointer = document.createElement('img')
  pointer.src = 'cursor.svg'
  pointer.id = 'screen-pointer'
  pointer.alt = ''
  pointer.draggable = false
  display.append(pointer)
  if (matchMedia('(pointer:fine)').matches) display.classList.add('pixel-pointer')
  let lastPoint
  function point(e) {
    if (e.pointerType !== 'mouse' || display.inert) return
    lastPoint = { clientX:e.clientX, clientY:e.clientY, pointerType:'mouse' }
    const bounds = display.getBoundingClientRect()
    const x = Math.min(bounds.width - 18, Math.max(0,e.clientX - bounds.left - 1))
    const y = Math.min(bounds.height - 24, Math.max(0,e.clientY - bounds.top - 1))
    pointer.style.left = x+'px'
    pointer.style.top = y+'px'
    display.classList.add('pixel-pointer')
  }
  for (const event of ['pointerenter','pointermove','pointerdown']) display.addEventListener(event,point,true)
  function align() {
    if(lastPoint && !display.inert) point(lastPoint)
  }
  window.addEventListener('resize',align)
  new ResizeObserver(align).observe(display)
  new MutationObserver(align).observe(display,{attributes:true,attributeFilter:['inert']})
  display.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch')display.classList.remove('pixel-pointer')
  })
})()
