import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, fireEvent, act, waitFor } from '@testing-library/react'
import React from 'react'
import AudioPlayback from '../main'
import { AudioPreview } from '../components/AudioPreview'
import { AudioView } from '../components/AudioView'
import properties from '../properties'

function mockControls() {
  return {
    onPlay: vi.fn().mockReturnValue(() => {}),
    onPause: vi.fn().mockReturnValue(() => {}),
    onSeek: vi.fn().mockReturnValue(() => {}),
    onSync: vi.fn().mockReturnValue(() => {}),
  }
}

function mockContext(filePath = '/test/audio.wav') {
  return { 
    filePath, 
    captureStartTimestamp: 0, 
    pluginId: 'test',
    fileCaptureStartTimestamp: 0,
    pauseIntervals: []
  }
}

describe('AudioPlayback', () => {
  let plugin: AudioPlayback

  beforeEach(() => {
    plugin = new AudioPlayback()
  })

  it('extends PlaybackPlugin', () => {
    expect(plugin).toBeDefined()
  })

  it('validExtensions audio formats', () => {
    const exts = plugin.validExtensions()
    expect(exts).toContain('wav')
    expect(exts).toContain('mp3')
    expect(exts).toContain('ogg')
  })

  it('validateCaptureDescriptor null false', () => {
    expect(plugin.validateCaptureDescriptor(null)).toBe(false)
  })

  it('validateCaptureDescriptor type audio true', () => {
    expect(plugin.validateCaptureDescriptor({ type: 'audio' })).toBe(true)
  })

  it('validateCaptureDescriptor format wav true', () => {
    expect(plugin.validateCaptureDescriptor({ format: 'wav' })).toBe(true)
  })

  it('validateCaptureDescriptor non-audio type false', () => {
    const result = plugin.validateCaptureDescriptor({ type: 'video', creators: ['camera'] })
    expect(result).toBe(false)
  })

  it('validateCaptureDescriptor creator audio true', () => {
    const result = plugin.validateCaptureDescriptor({ creators: ['audio_recorder'] })
    expect(result).toBe(true)
  })

  it('validateCaptureDescriptor unrelated descriptor false', () => {
    const result = plugin.validateCaptureDescriptor({ type: 'biosignal' })
    expect(result).toBe(false)
  })

  it('getView JSX', () => {
    const el = plugin.getView({ controls: mockControls(), context: mockContext(), settings: {} })
    expect(el).not.toBeNull()
  })

  it('getPreview JSX', () => {
    const el = plugin.getPreview()
    expect(el).not.toBeNull()
  })
})

describe('properties', () => {
  it('properties object', () => {
    expect(properties).toBeDefined()
    expect(typeof properties).toBe('object')
  })
})

describe('AudioPreview', () => {
  it('renders', () => {
    render(<AudioPreview />)
  })

  it('renders container', () => {
    const { container } = render(<AudioPreview />)
    expect(container.firstChild).not.toBeNull()
  })

  it('renders div', () => {
    const { container } = render(<AudioPreview />)
    expect(container.querySelector('div')).not.toBeNull()
  })
})

describe('AudioView', () => {
  function renderView(filePath = '/test/audio.wav') {
    const controls = mockControls()
    const context = mockContext(filePath)
    return {
      ...render(<AudioView controls={controls} context={context} settings={{}} />),
      controls,
    }
  }

  it('renders', () => {
    renderView()
  })

  it('renders output', () => {
    const { container } = renderView()
    expect(container.firstChild).not.toBeNull()
  })

  it('registers play', () => {
    const { controls } = renderView()
    expect(controls.onPlay).toHaveBeenCalled()
  })

  it('registers pause', () => {
    const { controls } = renderView()
    expect(controls.onPause).toHaveBeenCalled()
  })

  it('registers seek', () => {
    const { controls } = renderView()
    expect(controls.onSeek).toHaveBeenCalled()
  })

  it('registers sync', () => {
    const { controls } = renderView()
    expect(controls.onSync).toHaveBeenCalled()
  })

  it('unsubscribes unmount', () => {
    const unsubPlay = vi.fn()
    const unsubPause = vi.fn()
    const unsubSeek = vi.fn()
    const unsubSync = vi.fn()
    const controls = {
      onPlay: vi.fn().mockReturnValue(unsubPlay),
      onPause: vi.fn().mockReturnValue(unsubPause),
      onSeek: vi.fn().mockReturnValue(unsubSeek),
      onSync: vi.fn().mockReturnValue(unsubSync),
    }
    const { unmount } = render(
      <AudioView controls={controls} context={mockContext()} settings={{}} />
    )
    unmount()
    expect(unsubPlay).toHaveBeenCalled()
    expect(unsubPause).toHaveBeenCalled()
  })

  it('renders canvas loaded', async () => {
    const { container } = renderView()
    await waitFor(() => {
      expect(container.querySelector('canvas')).not.toBeNull()
    }, { timeout: 3000 })
  })

  it('shows AMPLITUD', async () => {
    const { container } = renderView()
    await waitFor(() => {
      expect(container.textContent).toContain('AMPLITUD')
    }, { timeout: 3000 })
  })

  it('shows TIEMPO', async () => {
    const { container } = renderView()
    await waitFor(() => {
      expect(container.textContent).toContain('TIEMPO')
    }, { timeout: 3000 })
  })

  it('renders zoom buttons', async () => {
    const { container } = renderView()
    await waitFor(() => {
      expect(container.querySelectorAll('button').length).toBeGreaterThan(0)
    }, { timeout: 3000 })
  })

  it('fires zoom buttons', async () => {
    const { container } = renderView()
    await waitFor(() => {
      expect(container.querySelectorAll('button').length).toBeGreaterThan(0)
    }, { timeout: 3000 })
    container.querySelectorAll('button').forEach(btn => { fireEvent.click(btn) })
  })

  it('hides controls', async () => {
    const controls = mockControls()
    const { container } = render(
      <AudioView controls={controls} context={mockContext()} settings={{ showControls: false }} />
    )
    await waitFor(() => {
      expect(container.querySelector('canvas')).not.toBeNull()
    }, { timeout: 3000 })
    expect(container.querySelectorAll('button').length).toBe(0)
  })

  it('handles load failure', async () => {
    ;(window.core.fs.readFileSync as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('file not found')
    )
    const controls = mockControls()
    const { container } = render(
      <AudioView controls={controls} context={mockContext()} settings={{}} />
    )
    await waitFor(() => {
      expect(container.textContent?.length).toBeGreaterThan(0)
    }, { timeout: 3000 })
  })
})