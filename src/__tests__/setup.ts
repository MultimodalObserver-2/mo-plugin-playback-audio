import { vi } from 'vitest'
import i18n from 'i18next'

i18n.init({ lng: 'en', resources: {} })

Object.defineProperty(window, 'core', {
  value: { fs: { readFileSync: vi.fn().mockResolvedValue('') } },
  writable: true,
})

global.requestAnimationFrame = vi.fn().mockReturnValue(1)
global.cancelAnimationFrame = vi.fn()

Object.defineProperty(global, 'performance', {
  value: { now: vi.fn().mockReturnValue(0) },
  writable: true,
})

HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
  fillRect: vi.fn(), fillStyle: '',
  beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(),
  strokeStyle: '', lineWidth: 1,
}) as any

Object.defineProperty(URL, 'createObjectURL', {
  value: vi.fn().mockReturnValue('blob:mock'),
  writable: true,
})

Object.defineProperty(URL, 'revokeObjectURL', {
  value: vi.fn(),
  writable: true,
})

Object.defineProperty(window, 'AudioContext', {
  value: vi.fn().mockImplementation(() => ({
    decodeAudioData: vi.fn().mockResolvedValue({
      duration: 5.0,
      getChannelData: vi.fn().mockReturnValue(new Float32Array(1000)),
    }),
  })),
  writable: true,
})

Object.defineProperty(window, 'Audio', {
  value: vi.fn().mockImplementation(() => ({
    play: vi.fn().mockResolvedValue(undefined),
    pause: vi.fn(),
    currentTime: 0,
    volume: 1,
    onended: null,
    src: '',
  })),
  writable: true,
})

global.atob = vi.fn().mockReturnValue('')
