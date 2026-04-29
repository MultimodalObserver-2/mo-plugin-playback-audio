# Audio Playback Plugin

A Playback plugin for [**Multimodal Observer**](https://github.com/MultimodalObserver-2/mo), designed to visualize and replay audio recordings as a scrollable waveform, synchronized with the session timeline.

---

## ✨ Features

- **Waveform visualization** rendered on a canvas that scales with the audio duration
- **Synchronized playback** that follows the session timeline with a moving cursor
- **Amplitude and time zoom controls** to inspect the waveform in detail
- **Configurable colors** for the waveform and background
- **Preview** showing a waveform icon to identify the plugin in the interface

---

## Supported Formats

- `.wav`
- `.mp3`
- `.ogg`

The plugin accepts any audio file compatible with the Web Audio API, as well as capture descriptors with `type: "audio"`, `format: "wav"`, or a creator name containing `"audio"`.

> Refer to the [Audio Capture Plugin](https://github.com/MultimodalObserver-2/mo-plugin-capture-audio).

---

## ⚙️ Configuration Options

| Property | Description | Default |
|----------|-------------|---------|
| `showControls` | Show amplitude and time zoom buttons | `true` |
| `waveformColor` | Color of the waveform line | `rgb(0, 255, 0)` |
| `backgroundColor` | Background color of the waveform area | `#000000` |

---

## 📦 Installation

1. Download the latest plugin release from [here](https://github.com/MultimodalObserver-2/mo-plugin-playback-audio/releases/latest).
2. Extract the downloaded `.zip` file.
3. Register the plugin using the plugin interface within Multimodal Observer.
