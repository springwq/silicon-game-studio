// Read relative movement once per browser event, independent of the Unity frame rate.
// HTML controls and Unity's menus keep their normal pointer events.
function bindMouse(canvas, pad, pause) {
  let playing = false, drag = false, locking = false, wasLocked = false
  const fire = 1, scope = 64
  const locked = ()=>document.pointerLockElement === canvas
  const wantsLock = ()=>playing && !drag && document.hasFocus() && matchMedia('(any-pointer: fine)').matches

  function clear() {
    pad.dx = pad.dy = pad.mouse = 0
    pad.taps &= ~fire
  }
  function capture() {
    if (!wantsLock() || locked() || locking || !canvas.requestPointerLock) return
    if (navigator.userActivation && !navigator.userActivation.isActive) return
    locking = true
    try {
      // Browsers may deny pointer lock in embeds or return void instead of a promise.
      const request = canvas.requestPointerLock()
      request?.catch(()=>{ locking = false })
    } catch { locking = false }
  }
  document.addEventListener('pointerlockerror',()=>{ locking = false })
  document.addEventListener('pointerlockchange',()=>{
    locking = false
    const lost = wasLocked && !locked()
    wasLocked = locked()
    if (wasLocked && (!playing || drag)) document.exitPointerLock()
    if (lost && playing && !drag) {
      clear()
      pause()
    }
  })
  window.addEventListener('blur',clear)
  window.addEventListener('mouseup',event=>{
    if (event.button===0) pad.mouse &= ~fire
    if (event.button===2) pad.mouse &= ~scope
  },true)
  canvas.addEventListener('mousedown',event=>{
    if (!playing || event.sourceCapabilities?.firesTouchEvents) return
    capture()
    if (event.button===2) pad.mouse |= scope
    if (event.button===0) {
      pad.mouse |= fire
      pad.taps |= fire  // Keep clicks shorter than one frame.
    }
  },true)
  canvas.addEventListener('mousemove',event=>{
    if (!playing || !document.hasFocus() || event.sourceCapabilities?.firesTouchEvents) return
    if (drag && !pad.mouse) return
    // Browser deltas are CSS pixels, independent of canvas resolution.
    pad.dx += event.movementX * .1
    pad.dy += event.movementY * .1
  },true)
  canvas.addEventListener('mouseleave',()=>{ if (!locked()) clear() })
  return (active,dragMode)=>{
    if (playing===active && drag===dragMode) return
    playing = active
    drag = dragMode
    clear()
    canvas.classList.toggle('aiming',playing && !drag)
    if (!playing || drag) {
      if (locked()) document.exitPointerLock()
    } else {
      // Launch briefly enters Playing before showing the pilot picker.
      queueMicrotask(capture)
    }
  }
}
