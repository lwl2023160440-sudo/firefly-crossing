// audio.js — all sound is synthesised with WebAudio; no audio files.
// A pickup is a bright two-note ding, a hit is a low thud, a new wave is
// a rising arpeggio, and a dash is a soft whoosh of filtered noise.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensureContext() {
    if (!context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      context = new AudioContextClass();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone({ frequency, frequencyEnd, duration, type, volume, delay = 0 }) {
    if (muted) return;
    const audioContext = ensureContext();
    if (!audioContext) return;
    const start = audioContext.currentTime + delay;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (frequencyEnd) oscillator.frequency.exponentialRampToValueAtTime(frequencyEnd, start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  function noise({ duration, volume, frequency, delay = 0 }) {
    if (muted) return;
    const audioContext = ensureContext();
    if (!audioContext) return;
    const start = audioContext.currentTime + delay;
    const length = Math.max(1, Math.floor(audioContext.sampleRate * duration));
    const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    const filter = audioContext.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(audioContext.destination);
    source.start(start);
  }

  return {
    // Unlock the audio context on the first user gesture.
    unlock() {
      ensureContext();
    },
    get isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    // Bright ding, higher when the combo multiplier is higher.
    pickup(comboTier = 1) {
      const base = 660 + comboTier * 110;
      tone({ frequency: base, duration: 0.12, type: 'sine', volume: 0.16 });
      tone({ frequency: base * 1.5, duration: 0.18, type: 'sine', volume: 0.12, delay: 0.05 });
    },
    goldenPickup() {
      tone({ frequency: 880, duration: 0.12, type: 'triangle', volume: 0.18 });
      tone({ frequency: 1174, duration: 0.14, type: 'triangle', volume: 0.16, delay: 0.06 });
      tone({ frequency: 1760, duration: 0.22, type: 'sine', volume: 0.12, delay: 0.12 });
    },
    // Low thud for taking a hit.
    hurt() {
      tone({ frequency: 160, frequencyEnd: 55, duration: 0.35, type: 'sawtooth', volume: 0.22 });
      noise({ duration: 0.2, volume: 0.12, frequency: 300 });
    },
    // Rising arpeggio when the wave goes up.
    waveUp() {
      [523, 659, 784, 1046].forEach((frequency, i) => {
        tone({ frequency, duration: 0.16, type: 'triangle', volume: 0.14, delay: i * 0.07 });
      });
    },
    // Soft whoosh for a dash.
    dash() {
      noise({ duration: 0.18, volume: 0.1, frequency: 1400 });
    },
    // A short descending phrase for game over.
    gameOver() {
      [392, 330, 262, 196].forEach((frequency, i) => {
        tone({ frequency, duration: 0.28, type: 'triangle', volume: 0.14, delay: i * 0.14 });
      });
    },
    // Sparkle at the start of a meteor shower.
    meteor() {
      [1046, 1318, 1568, 2093].forEach((frequency, i) => {
        tone({ frequency, duration: 0.2, type: 'sine', volume: 0.1, delay: i * 0.05 });
      });
    },
  };
}
