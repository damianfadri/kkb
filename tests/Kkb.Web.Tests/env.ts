class AnimationEventPolyfill extends Event {
  animationName: string
  elapsedTime: number
  pseudoElement: string

  constructor(
    type: string,
    init: AnimationEventInit = {},
  ) {
    super(type, init)
    this.animationName = init.animationName ?? ''
    this.elapsedTime = init.elapsedTime ?? 0
    this.pseudoElement = init.pseudoElement ?? ''
  }
}

if (!('AnimationEvent' in window)) {
  Object.defineProperty(window, 'AnimationEvent', {
    writable: true,
    configurable: true,
    value: AnimationEventPolyfill,
  })
}
