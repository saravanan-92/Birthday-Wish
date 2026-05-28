/* 
  =========================================
  Premium Web Audio Synth & Audio Engine
  =========================================
*/

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.synthPlaying = false;
    this.synthIntervals = [];
    this.activeNodes = [];
    
    // External audio elements
    this.externalAudio = null;
    this.useExternal = false;
    this.externalSrc = "https://archive.org/download/HappyBirthdayToYou_201804/Happy%20Birthday%20To%20You.mp3"; // Default high-quality online track
  }

  init() {
    if (this.ctx) return;
    
    // Initialize Web Audio Context
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      this.ctx = new AudioContextClass();
    }
    
    // Create HTML Audio element for custom uploads or file-based playback
    this.externalAudio = new Audio();
    this.externalAudio.loop = true;
    this.externalAudio.src = this.externalSrc;
    
    // Listen for load errors
    this.externalAudio.addEventListener('error', () => {
      console.warn("External audio source failed to load. Gracefully falling back to procedurally synthesized Music Box.");
      this.useExternal = false;
    });
    
    // Test if external audio can play
    this.externalAudio.addEventListener('canplaythrough', () => {
      // If the file successfully loads, we default to using it!
      this.useExternal = true;
    });
  }

  setAudioSource(url) {
    this.init();
    if (!url) {
      this.externalAudio.src = "https://archive.org/download/HappyBirthdayToYou_201804/Happy%20Birthday%20To%20You.mp3";
      this.externalAudio.load();
      return;
    }
    this.externalAudio.src = url;
    this.externalAudio.load();
    this.useExternal = true;
  }

  togglePlayback(onPlayStateChange) {
    this.init();
    
    // Resume audio context if suspended (browser security)
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    if (this.isPlaying()) {
      this.stop();
      if (onPlayStateChange) onPlayStateChange(false);
      return false;
    } else {
      this.play(onPlayStateChange);
      return true;
    }
  }

  isPlaying() {
    if (this.useExternal && this.externalAudio) {
      return !this.externalAudio.paused;
    }
    return this.synthPlaying && this.ctx && this.ctx.state === 'running';
  }

  play(onPlayStateChange) {
    this.init();
    
    // Resume audio context if suspended (browser security)
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    if (this.isPlaying()) return;

    if (this.useExternal) {
      this.externalAudio.play()
        .then(() => {
          if (onPlayStateChange) onPlayStateChange(true);
        })
        .catch(err => {
          console.warn("External autoplay blocked or failed, falling back to synth music box temporarily.", err);
          if (err.name !== 'NotAllowedError') {
            this.useExternal = false;
          }
          this.playSynthMelody(onPlayStateChange);
        });
    } else {
      this.playSynthMelody(onPlayStateChange);
    }
  }

  stop() {
    if (this.externalAudio) {
      this.externalAudio.pause();
    }
    this.stopSynthMelody();
  }

  // =========================================
  // Web Audio Procedural Synthesizers
  // =========================================

  // A sweet celesta / music-box synthesizer voice
  playMusicBoxNote(freq, startTime, duration) {
    if (!this.ctx) return;
    
    // Create nodes
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    const delay = this.ctx.createDelay();
    const delayGain = this.ctx.createGain();

    // Configuration
    osc.type = 'triangle'; // Sweet, hollow music box bell tone
    osc.frequency.setValueAtTime(freq, startTime);
    
    // Soft tone shaping (overtones)
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(freq * 2, startTime); // One octave above for metallic chime
    
    // Envelope: sharp attack, long exponential decay
    gainNode.gain.setValueAtTime(0, startTime);
    gainNode.gain.linearRampToValueAtTime(0.25, startTime + 0.015);
    gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    subGain.gain.setValueAtTime(0, startTime);
    subGain.gain.linearRampToValueAtTime(0.08, startTime + 0.01);
    subGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration * 0.4); // Overtones decay faster
    
    // Delay / Echo effect
    delay.delayTime.setValueAtTime(0.35, startTime);
    delayGain.gain.setValueAtTime(0.18, startTime);

    // Connect
    osc.connect(gainNode);
    subOsc.connect(subGain);
    
    gainNode.connect(this.ctx.destination);
    subGain.connect(this.ctx.destination);

    // Delay loop
    gainNode.connect(delay);
    delay.connect(delayGain);
    delayGain.connect(this.ctx.destination);
    delayGain.connect(delay); // feedback loop

    // Start & Stop
    osc.start(startTime);
    osc.stop(startTime + duration + 0.1);
    subOsc.start(startTime);
    subOsc.stop(startTime + duration + 0.1);

    this.activeNodes.push(osc, subOsc, gainNode, subGain, delay, delayGain);
  }

  // Synthesize balloon pop sound (Pitch sweep downward + Noise burst)
  playPopSound() {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const time = this.ctx.currentTime;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, time);
    osc.frequency.exponentialRampToValueAtTime(40, time + 0.08); // pitch slide down

    gain.gain.setValueAtTime(0.25, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(time);
    osc.stop(time + 0.1);

    // Create a tiny splash of white noise for the rubber "pop"
    const bufferSize = this.ctx.sampleRate * 0.04; // 40ms of noise
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.15, time);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

    // Highpass filter for crisp pop
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1000;

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.ctx.destination);

    noise.start(time);
    noise.stop(time + 0.05);
  }

  // Synthesize candle blow sound (White noise with soft lowpass sweep)
  playBlowOutSound() {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    const time = this.ctx.currentTime;
    const duration = 0.4;
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    // Wind noise
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, time);
    filter.frequency.exponentialRampToValueAtTime(100, time + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.3, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    noise.start(time);
    noise.stop(time + duration);
  }

  // Shimmering magic chime sound (when gift box opens)
  playChimeSound() {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    const time = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98]; // C5, E5, G5, C6, E6, G6
    
    notes.forEach((freq, idx) => {
      const delay = idx * 0.08;
      this.playMusicBoxNote(freq, time + delay, 1.2);
    });
  }

  // Celebratory sweep
  playCheerSound() {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    const time = this.ctx.currentTime;
    // Major triad arpeggio sweep
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C4 up to C6
    notes.forEach((freq, index) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time + index * 0.05);
      
      gain.gain.setValueAtTime(0, time + index * 0.05);
      gain.gain.linearRampToValueAtTime(0.15, time + index * 0.05 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, time + index * 0.05 + 0.6);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(time + index * 0.05);
      osc.stop(time + index * 0.05 + 0.7);
    });
  }

  // =========================================
  // Happy Birthday Chiptune Melody Engine
  // =========================================
  playSynthMelody(onPlayStateChange) {
    this.stopSynthMelody();
    this.synthPlaying = true;
    if (onPlayStateChange) onPlayStateChange(true);

    const startSynth = () => {
      if (!this.synthPlaying) return;

      // Notes mapping (frequencies)
      const C4 = 261.63, D4 = 293.66, E4 = 329.63, F4 = 349.23, G4 = 392.00, A4 = 440.00, Bb4 = 466.16, B4 = 493.88,
            C5 = 523.25, D5 = 587.33, E5 = 659.25, F5 = 698.46, G5 = 783.99, A5 = 880.00;

      // Happy Birthday notes and beats
      // 3/4 Time signature: [Note, beats]
      const melody = [
        [G4, 0.75], [G4, 0.25], [A4, 1], [G4, 1], [C5, 1], [B4, 2],
        [G4, 0.75], [G4, 0.25], [A4, 1], [G4, 1], [D5, 1], [C5, 2],
        [G4, 0.75], [G4, 0.25], [G5, 1], [E5, 1], [C5, 1], [B4, 1], [A4, 1],
        [F5, 0.75], [F5, 0.25], [E5, 1], [C5, 1], [D5, 1], [C5, 2.5]
      ];

      const tempo = 135; // beats per minute
      const beatDuration = 60 / tempo; // duration of 1 beat in seconds
      const loopDuration = melody.reduce((acc, curr) => acc + curr[1], 0) * beatDuration + 1.0; // Total song length plus buffer

      const playSong = () => {
        if (!this.synthPlaying) return;
        let currentMelodyTime = this.ctx.currentTime + 0.1;
        
        melody.forEach((item) => {
          const note = item[0];
          const beats = item[1];
          const noteDuration = beats * beatDuration;

          // Play the chime note
          this.playMusicBoxNote(note, currentMelodyTime, noteDuration * 0.95);
          
          // Add a gentle supporting bass octave note on key beats
          if (beats >= 1 && Math.random() > 0.4) {
            this.playMusicBoxNote(note / 2, currentMelodyTime, noteDuration * 0.8);
          }

          currentMelodyTime += noteDuration;
        });
      };

      // First trigger
      playSong();

      // Setup loop interval
      const intervalId = setInterval(() => {
        if (this.synthPlaying) {
          playSong();
        }
      }, loopDuration * 1000);

      this.synthIntervals.push(intervalId);
    };

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        startSynth();
      }).catch(err => {
        console.warn("Failed to resume AudioContext inside playSynthMelody:", err);
      });
    } else {
      startSynth();
    }
  }

  stopSynthMelody() {
    this.synthPlaying = false;
    
    // Clear all scheduled intervals
    this.synthIntervals.forEach(id => clearInterval(id));
    this.synthIntervals = [];

    // Stop active audio nodes safely
    this.activeNodes.forEach(node => {
      try {
        node.disconnect();
      } catch (e) {}
    });
    this.activeNodes = [];
  }
}

// Instantiate global audio object
const audio = new AudioEngine();
window.celebrationAudio = audio;
