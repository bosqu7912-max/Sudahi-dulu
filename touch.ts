import type { Input } from './input'

type TouchAction = 'interact' | 'sprint'

/** Mobile controls with pointer-cancellation and lifecycle-safe listener cleanup. */
export class TouchControls {
  private stickId: number | null = null
  private lookId: number | null = null
  private origin = { x: 0, y: 0 }
  private last = { x: 0, y: 0 }
  private readonly stick: HTMLElement
  private readonly knob: HTMLElement
  private readonly canvas: HTMLCanvasElement
  private readonly listeners: Array<() => void> = []
  private readonly buttonPointers = new Map<TouchAction, Set<number>>()
  private disposed = false

  constructor(
    root: HTMLElement,
    private readonly input: Input,
    private readonly active: () => boolean,
    private readonly interact: () => void,
  ) {
    const layer = root.querySelector<HTMLElement>('.mobile-controls')
    const stick = layer?.querySelector<HTMLElement>('.touch-stick')
    const knob = stick?.querySelector<HTMLElement>('i')
    const canvas = document.querySelector<HTMLCanvasElement>('#game')
    if (!layer || !stick || !knob || !canvas) throw new Error('Mobile touch controls markup is incomplete')
    this.stick = stick
    this.knob = knob
    this.canvas = canvas

    const listen = <T extends Event>(target: EventTarget, type: string, fn: (event: T) => void, options?: AddEventListenerOptions) => {
      target.addEventListener(type, fn as EventListener, options)
      this.listeners.push(() => target.removeEventListener(type, fn as EventListener, options))
    }
    const enable = () => document.body.classList.add('has-touch')
    if (matchMedia('(pointer: coarse)').matches) enable()
    listen<PointerEvent>(window, 'pointerdown', event => { if (event.pointerType === 'touch') enable() }, { capture: true })
    listen<PointerEvent>(canvas, 'pointerdown', event => this.onCanvasDown(event))
    listen<PointerEvent>(window, 'pointermove', event => this.onPointerMove(event))
    listen<PointerEvent>(window, 'pointerup', event => this.endPointer(event.pointerId))
    listen<PointerEvent>(window, 'pointercancel', event => this.endPointer(event.pointerId))
    listen<PointerEvent>(window, 'lostpointercapture', event => this.endPointer(event.pointerId))
    listen<WindowEventMap['blur']>(window, 'blur', () => this.resetTouchState())
    listen<DocumentEventMap['visibilitychange']>(document, 'visibilitychange', () => { if (document.hidden) this.resetTouchState() })

    for (const button of layer.querySelectorAll<HTMLElement>('[data-touch]')) {
      const action = button.dataset.touch as TouchAction
      if (action !== 'interact' && action !== 'sprint') continue
      const pointers = new Set<number>()
      this.buttonPointers.set(action, pointers)
      listen<PointerEvent>(button, 'pointerdown', event => {
        if (this.disposed || event.pointerType !== 'touch' || !this.active()) return
        event.preventDefault()
        pointers.add(event.pointerId)
        try { button.setPointerCapture(event.pointerId) } catch { /* Global pointerup/cancel remains the fallback. */ }
        button.classList.add('is-down')
        this.input.setTouchButton(action, true)
        if (action === 'interact') this.interact()
      })
      const release = (event: PointerEvent) => {
        if (!pointers.delete(event.pointerId)) return
        if (pointers.size === 0) {
          button.classList.remove('is-down')
          this.input.setTouchButton(action, false)
        }
      }
      listen<PointerEvent>(button, 'pointerup', release)
      listen<PointerEvent>(button, 'pointercancel', release)
      listen<PointerEvent>(button, 'lostpointercapture', release)
    }
  }

  private onCanvasDown(event: PointerEvent) {
    if (this.disposed || event.pointerType !== 'touch' || !this.active()) return
    if (event.clientX < window.innerWidth * 0.48 && this.stickId === null) {
      this.stickId = event.pointerId
      this.origin = { x: event.clientX, y: event.clientY }
      this.stick.style.left = `${event.clientX}px`
      this.stick.style.top = `${event.clientY}px`
      this.stick.classList.add('is-active')
    } else if (this.lookId === null) {
      this.lookId = event.pointerId
      this.last = { x: event.clientX, y: event.clientY }
    }
  }

  private onPointerMove(event: PointerEvent) {
    if (this.disposed) return
    if (!this.active()) { this.resetTouchState(); return }
    if (event.pointerId === this.stickId) {
      const radius = 54
      let dx = event.clientX - this.origin.x
      let dy = event.clientY - this.origin.y
      const length = Math.hypot(dx, dy)
      if (length > radius) { dx = dx / length * radius; dy = dy / length * radius }
      this.knob.style.transform = `translate(${dx}px,${dy}px)`
      this.input.setTouchMove(dx / radius, -dy / radius)
    } else if (event.pointerId === this.lookId) {
      this.input.addTouchLook(event.clientX - this.last.x, event.clientY - this.last.y)
      this.last = { x: event.clientX, y: event.clientY }
    }
  }

  private endPointer(pointerId: number) {
    if (pointerId === this.stickId) {
      this.stickId = null
      this.knob.style.transform = ''
      this.stick.classList.remove('is-active')
      this.input.setTouchMove(0, 0)
    }
    if (pointerId === this.lookId) this.lookId = null
    for (const [action, pointers] of this.buttonPointers) {
      if (pointers.delete(pointerId) && pointers.size === 0) {
        this.input.setTouchButton(action, false)
        document.querySelector<HTMLElement>(`[data-touch="${action}"]`)?.classList.remove('is-down')
      }
    }
  }

  private resetTouchState() {
    this.stickId = null
    this.lookId = null
    this.knob.style.transform = ''
    this.stick.classList.remove('is-active')
    this.input.setTouchMove(0, 0)
    for (const [action, pointers] of this.buttonPointers) {
      pointers.clear()
      this.input.setTouchButton(action, false)
      document.querySelector<HTMLElement>(`[data-touch="${action}"]`)?.classList.remove('is-down')
    }
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.resetTouchState()
    for (const remove of this.listeners) remove()
    this.listeners.length = 0
  }
}
