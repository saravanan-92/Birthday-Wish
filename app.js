/* 
  =========================================
  Central Application Coordinator & Engine
  =========================================
*/

const defaultConfig = {
  name: "Manikandan",
  greeting: "Wishing you endless happiness, success, love, and unforgettable memories! You light up every room you walk into.",
  quote: "“Count your life by smiles, not tears. Count your age by friends, not years.”",
  birthdate: "", // Set blank to unlock celebration instantly by default
  theme: "sunset",
  letterText: `<p>Dear Manikandan,</p>
<p>On this incredibly special day, I wanted to send you something truly unique and magical.</p>
<p>You are an extraordinary person who brings so much light, warmth, and genuine happiness into the lives of everyone around you. Thank you for being such an awesome friend, an inspiring listener, and someone I can always count on.</p>
<p>This little interactive celebration page is a small token of my appreciation for all the laughs, inside jokes, and unforgettable memories we've created together.</p>
<p>May this upcoming year bring you endless opportunities, beautiful surprises, radiant health, and absolute joy!</p>
<p>Blow out the candles, pop some balloons, and make a massive wish! You deserve the absolute best.</p>
<p>With love, warmth, and admiration,<br><strong>Your Best Friend ❤️</strong></p>`,
  musicUrl: "",
  memories: [
    {
      imgUrl: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=500",
      caption: "Cozy café evenings & deep talks ☕"
    },
    {
      imgUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=500",
      caption: "Coasting by the seaside sunset 🏖️"
    },
    {
      imgUrl: "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?q=80&w=500",
      caption: "Vibrant birthday bash! 🎈"
    },
    {
      imgUrl: "https://images.unsplash.com/photo-1490730141103-6cac27aaab94?q=80&w=500",
      caption: "Finding magic in roadtrip views ⛰️"
    }
  ]
};

class BirthdayApp {
  constructor() {
    this.config = defaultConfig;
    this.countdownTimer = null;
    this.canvas = document.getElementById('bg-canvas');
    this.ctx = null;
    this.particles = [];
    
    // Components
    this.customizer = null;
    this.game = null;
    
    // Gift Box State
    this.giftOpened = false;
    
    // Cake Candle Count
    this.candlesBlownCount = 0;
    this.totalCandles = 3;

    // Celebration loops state
    this.balloonIntervalStarted = false;
  }

  init() {
    // 1. Check URL parameters for customized Base64 string
    const urlParams = new URLSearchParams(window.location.search);
    const compressedParam = urlParams.get('c');
    
    if (compressedParam) {
      try {
        const decoded = this.decodeConfig(compressedParam);
        if (decoded) {
          this.config = decoded;
          console.log("Configuration loaded successfully from URL payload!");
        }
      } catch (err) {
        console.error("Failed to parse URL config, using local draft or default.", err);
      }
    } else {
      // Check local storage for drafts
      const draft = localStorage.getItem('birthday_draft_config');
      if (draft) {
        try {
          this.config = JSON.parse(draft);
          console.log("Draft loaded from browser localStorage.");
        } catch (e) {
          console.error(e);
        }
      }
    }

    // 2. Initialize background canvas particles
    this.initCanvasParticles();

    // 3. Load configurations in UI
    this.loadConfiguration(this.config);

    // 4. Initialize Customizer Editor module
    this.customizer = new PageCustomizer(this);
    this.customizer.init(this.config);

    // 5. Initialize Music Player
    this.initMusicPlayer();

    // 6. Bind interactive gift box opening
    this.bindGiftBoxEvents();

    // 7. Bind interactive 3D cake candles
    this.bindCakeCandleEvents();

    // 8. Initialize Balloon Mini-game (removed, mini-game card simplified out)
    this.game = null;

    // 9. Launch immediate subtle confetti blast on load
    setTimeout(() => {
      if (typeof confetti === 'function' && !this.isFutureDate(this.config.birthdate)) {
        confetti({
          particleCount: 100,
          spread: 120,
          origin: { y: 0.6 }
        });
      }
    }, 1500);
  }

  // Decodes Base64 configuration back into JSON safely
  decodeConfig(base64Str) {
    try {
      const decodedUtf8 = atob(base64Str);
      const jsonStr = decodeURIComponent(decodedUtf8);
      return JSON.parse(jsonStr);
    } catch (err) {
      return null;
    }
  }

  // Primary configuration loader
  loadConfiguration(config) {
    this.config = config;

    // 1. Apply variable theme to body element
    document.body.setAttribute('data-theme', config.theme || 'sunset');

    // 2. Load custom music source if available
    if (window.celebrationAudio) {
      window.celebrationAudio.setAudioSource(config.musicUrl);
    }

    // 3. Setup Countdown Timer or load full celebration dashboard
    if (this.isFutureDate(config.birthdate)) {
      this.initCountdown(config.birthdate);
    } else {
      // Hide countdown container, show celebration content
      clearInterval(this.countdownTimer);
      document.getElementById('countdown-wrapper').classList.add('hidden');
      document.getElementById('celebration-wrapper').classList.remove('hidden');
      
      // Update celebration details
      document.getElementById('main-profile-name').innerText = config.name;
      this.initTypingAnimation(config.greeting || "Wishing you the absolute best day!");
      document.getElementById('quote-display').innerText = config.quote || "";

      // Load Polaroid Gallery
      this.loadPolaroidGallery(config.memories || []);

      // Load Gift Letter parchment HTML content safely
      const letterBody = document.getElementById('gift-letter-body');
      if (letterBody) {
        letterBody.innerHTML = config.letterText || "Have the best birthday!";
      }

      // Reset gift state
      this.resetGiftBox();
      
      // Reset Cake candle blowing state
      this.resetCakeCandles();

      // Start dynamic interactive balloons and glitter fountains
      if (!this.balloonIntervalStarted) {
        this.balloonIntervalStarted = true;
        this.startBalloonSpawner();
        this.startGlitterBlaster();
      }
    }
  }

  // Checks if a date string represents a time in the future
  isFutureDate(dateStr) {
    if (!dateStr) return false;
    const target = new Date(dateStr);
    const now = new Date();
    return target.getTime() > now.getTime();
  }

  // =========================================
  // Countdown Logic
  // =========================================
  initCountdown(dateStr) {
    clearInterval(this.countdownTimer);
    
    // Hide celebration page dashboard
    document.getElementById('countdown-wrapper').classList.remove('hidden');
    document.getElementById('celebration-wrapper').classList.add('hidden');
    
    // Set customized target title
    document.getElementById('countdown-target-name').innerText = this.config.name;

    const targetDate = new Date(dateStr).getTime();

    const updateDisplay = () => {
      const now = new Date().getTime();
      const diff = targetDate - now;

      if (diff <= 0) {
        clearInterval(this.countdownTimer);
        this.loadConfiguration(this.config); // Re-run loader to unlock fully!
        return;
      }

      // Calculations
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      // Render with pad leading zero
      document.getElementById('timer-days').innerText = String(days).padStart(2, '0');
      document.getElementById('timer-hours').innerText = String(hours).padStart(2, '0');
      document.getElementById('timer-minutes').innerText = String(minutes).padStart(2, '0');
      document.getElementById('timer-seconds').innerText = String(seconds).padStart(2, '0');
    };

    updateDisplay();
    this.countdownTimer = setInterval(updateDisplay, 1000);
  }

  // =========================================
  // Typing Animation Coordinator
  // =========================================
  initTypingAnimation(text) {
    const el = document.getElementById('typing-greetings');
    if (!el) return;

    // Stop current runs
    el.innerHTML = "";
    
    const textNode = document.createElement('span');
    textNode.className = 'typing-text';
    el.appendChild(textNode);

    let charIdx = 0;
    
    const type = () => {
      if (charIdx < text.length) {
        textNode.textContent += text.charAt(charIdx);
        charIdx++;
        // Speed variation for natural typing effect
        const speed = text.charAt(charIdx) === ',' || text.charAt(charIdx) === '.' ? 400 : 50;
        setTimeout(type, speed);
      } else {
        // Complete! Wait, and launch light confetti starbursts
        textNode.style.borderRight = "none";
      }
    };
    
    type();
  }

  // =========================================
  // Custom Vinyl Music Player controls
  // =========================================
  initMusicPlayer() {
    const musicContainer = document.getElementById('music-player');
    if (!musicContainer) return;

    const playMusic = () => {
      if (window.celebrationAudio && !window.celebrationAudio.isPlaying()) {
        window.celebrationAudio.play((isPlaying) => {
          if (isPlaying) {
            musicContainer.classList.add('playing');
          } else {
            musicContainer.classList.remove('playing');
          }
        });
      }
    };

    // Click handler for manual toggle
    musicContainer.addEventListener('click', (e) => {
      e.stopPropagation(); // Prevent triggering the page interaction autoplay listener
      if (window.celebrationAudio) {
        window.celebrationAudio.togglePlayback((isPlaying) => {
          if (isPlaying) {
            musicContainer.classList.add('playing');
          } else {
            musicContainer.classList.remove('playing');
          }
        });
      }
    });

    // Defer autoplay slightly to allow canvas/assets to load smoothly
    setTimeout(() => {
      playMusic();
    }, 1000);

    // Fallback: If autoplay is blocked by browser security, play on first page interaction
    const triggerAutoplayOnInteraction = () => {
      playMusic();
      document.removeEventListener('click', triggerAutoplayOnInteraction);
      document.removeEventListener('touchstart', triggerAutoplayOnInteraction);
      document.removeEventListener('keydown', triggerAutoplayOnInteraction);
    };

    document.addEventListener('click', triggerAutoplayOnInteraction);
    document.addEventListener('touchstart', triggerAutoplayOnInteraction);
    document.addEventListener('keydown', triggerAutoplayOnInteraction);
  }

  // =========================================
  // Virtual Gift Box Interactive controls
  // =========================================
  bindGiftBoxEvents() {
    const giftContainer = document.getElementById('gift-container');
    const giftBox = document.getElementById('gift-box');
    const letterWrapper = document.getElementById('letter-wrapper');

    if (!giftContainer || !giftBox) return;

    giftContainer.addEventListener('click', () => {
      if (this.giftOpened) return; // Only trigger once

      this.giftOpened = true;
      
      // 1. Play Shaking animation
      giftBox.classList.add('shake');
      
      setTimeout(() => {
        // 2. Play Untying & opening
        giftBox.classList.remove('shake');
        giftBox.classList.add('open');

        // Play synthetic shimmering chime sound effect
        if (window.celebrationAudio) {
          window.celebrationAudio.playChimeSound();
        }

        // 3. Flash gold/sparkling confetti blast
        if (typeof confetti === 'function') {
          confetti({
            particleCount: 150,
            spread: 100,
            origin: { y: 0.75 },
            colors: ['#ffd43b', '#dfba53', '#ffffff', '#ff758f']
          });
        }

        // 4. Reveal Letter
        setTimeout(() => {
          letterWrapper.classList.add('show');
          // Scroll dynamically to revealed letter
          setTimeout(() => {
            letterWrapper.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 350);
        }, 600);

      }, 1000);
    });
  }

  resetGiftBox() {
    this.giftOpened = false;
    const giftBox = document.getElementById('gift-box');
    const letterWrapper = document.getElementById('letter-wrapper');
    if (giftBox) giftBox.className = 'gift-box';
    if (letterWrapper) letterWrapper.classList.remove('show');
  }

  // =========================================
  // 3D Cake Candle Blowing Mechanics
  // =========================================
  bindCakeCandleEvents() {
    const candles = document.querySelectorAll('.candle');
    candles.forEach((c) => {
      c.addEventListener('click', (e) => {
        e.stopPropagation();
        this.blowOutCandle(c);
      });
    });
  }

  blowOutCandle(candleNode) {
    if (candleNode.classList.contains('blown-out')) return;

    candleNode.classList.add('blown-out');
    this.candlesBlownCount++;

    // Play synthetic puff sound effect
    if (window.celebrationAudio) {
      window.celebrationAudio.playBlowOutSound();
    }

    // Spawn tiny HTML/DOM puff element
    const puff = document.createElement('div');
    puff.className = 'smoke-puff';
    candleNode.appendChild(puff);
    
    // Clean puff
    setTimeout(() => puff.remove(), 1000);

    // Check if ALL candles are extinguished!
    if (this.candlesBlownCount === this.totalCandles) {
      this.triggerSpotlightCelebration();
    }
  }

  resetCakeCandles() {
    this.candlesBlownCount = 0;
    const candles = document.querySelectorAll('.candle');
    candles.forEach(c => c.classList.remove('blown-out'));
    
    // Reset spotlight mode
    document.body.classList.remove('spotlight-active');
    
    const banner = document.getElementById('cake-celebration-banner');
    if (banner) banner.classList.add('hidden');
  }

  triggerSpotlightCelebration() {
    // 1. Activate Spotlight darkness class on body
    document.body.classList.add('spotlight-active');
    
    // 2. Play custom fanfares/cheering oscillator sound
    if (window.celebrationAudio) {
      window.celebrationAudio.playCheerSound();
    }

    // 3. Launch fireworks celebration loops
    this.launchFireworksLoop();

    // 4. Reveal celebration banner below cake
    setTimeout(() => {
      const banner = document.getElementById('cake-celebration-banner');
      if (banner) {
        banner.classList.remove('hidden');
        banner.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 1200);
  }

  launchFireworksLoop() {
    let duration = 4000;
    let end = Date.now() + duration;

    (function frame() {
      if (typeof confetti !== 'function') return;

      confetti({
        particleCount: 5,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.6 }
      });

      confetti({
        particleCount: 5,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.6 }
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      } else {
        // Return scene to original light after celebration
        document.body.classList.remove('spotlight-active');
      }
    })();
  }

  // =========================================
  // Polaroid scattered Board Gallery loading
  // =========================================
  loadPolaroidGallery(memories) {
    const container = document.getElementById('memories-board');
    if (!container) return;

    container.innerHTML = "";
    
    // Tilts list
    const rotations = [-5, 3, -2, 6, -4, 4];

    memories.forEach((mem, index) => {
      const p = document.createElement('div');
      p.className = 'polaroid';
      
      // Calculate random tilt rotation using index helper
      const rot = rotations[index % rotations.length];
      p.style.setProperty('--rot-deg', `${rot}deg`);

      p.innerHTML = `
        <div class="polaroid-img-wrapper">
          <img src="${mem.imgUrl}" alt="Memory photo" loading="lazy">
        </div>
        <div class="polaroid-caption">${mem.caption}</div>
      `;

      // Lightbox viewer binding
      p.addEventListener('click', () => {
        this.openLightbox(mem.imgUrl, mem.caption);
      });

      container.appendChild(p);
    });
  }

  openLightbox(url, caption) {
    const modal = document.getElementById('lightbox-modal');
    const modalImg = document.getElementById('lightbox-img');
    const modalCap = document.getElementById('lightbox-caption');

    if (!modal) return;

    modalImg.src = url;
    modalCap.innerText = caption;

    modal.classList.add('active');

    // Close binding
    const closeLightbox = () => {
      modal.classList.remove('active');
      modal.removeEventListener('click', closeLightbox);
    };
    
    modal.addEventListener('click', closeLightbox);
  }

  // =========================================
  // HTML5 Twinkling Canvas Particle Overlay
  // =========================================
  initCanvasParticles() {
    this.ctx = this.canvas.getContext('2d');
    this.resizeCanvas();
    
    window.addEventListener('resize', () => this.resizeCanvas());

    // Populate particles
    const particleCount = 40;
    this.particles = [];
    for (let i = 0; i < particleCount; i++) {
      this.particles.push(this.createParticle());
    }

    // Mouse movement repulsion
    let mouse = { x: -1000, y: -1000 };
    window.addEventListener('mousemove', (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    });

    window.addEventListener('mouseleave', () => {
      mouse.x = -1000;
      mouse.y = -1000;
    });

    // Run animation tick
    const tick = () => {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

      this.particles.forEach(p => {
        // Sway drift
        p.y -= p.speed;
        p.x += Math.sin(p.y * 0.01) * 0.2;

        // Twinkle fading opacity
        p.opacity += p.twinkleSpeed;
        if (p.opacity > 0.8 || p.opacity < 0.1) {
          p.twinkleSpeed = -p.twinkleSpeed;
        }

        // Mouse repelling
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        if (dist < 100) {
          const force = (100 - dist) / 100;
          p.x += (dx / dist) * force * 5;
          p.y += (dy / dist) * force * 5;
        }

        // Reset if floats offscreen
        if (p.y < -20) {
          Object.assign(p, this.createParticle());
          p.y = this.canvas.height + 10;
        }

        // Draw particle based on active themes!
        this.ctx.fillStyle = this.getThemeParticleColor();
        this.ctx.globalAlpha = Math.max(0, Math.min(1, p.opacity));
        this.ctx.beginPath();
        
        if (p.shape === 'star') {
          // Draw standard twinkling 4-point star sparkles
          this.drawSparkle(p.x, p.y, p.size * 2, p.size * 0.5);
        } else {
          // Draw soft circular light bubble
          this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          this.ctx.fill();
        }
      });

      requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }

  resizeCanvas() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  createParticle() {
    return {
      x: Math.random() * this.canvas.width,
      y: Math.random() * this.canvas.height,
      size: Math.random() * 3 + 1.2,
      speed: Math.random() * 0.4 + 0.15,
      opacity: Math.random() * 0.6 + 0.1,
      twinkleSpeed: (Math.random() * 0.01 + 0.005) * (Math.random() > 0.5 ? 1 : -1),
      shape: Math.random() > 0.55 ? 'star' : 'bubble'
    };
  }

  getThemeParticleColor() {
    const theme = document.body.getAttribute('data-theme') || 'sunset';
    switch (theme) {
      case 'gold': return '#dfba53'; // Gold twinkle
      case 'twinkles': return '#e0f2fe'; // Cool star white
      case 'neon': return '#39ff14'; // Cyber green
      case 'emerald': return '#95d5b2'; // Mint fireflies
      default: return '#ffffff';
    }
  }

  drawSparkle(cx, cy, spikes, innerRadius) {
    let rot = Math.PI / 2 * 3;
    let x = cx;
    let y = cy;
    const step = Math.PI / 4;

    this.ctx.beginPath();
    this.ctx.moveTo(cx, cy - spikes);

    for (let i = 0; i < 4; i++) {
      x = cx + Math.cos(rot) * spikes;
      y = cy + Math.sin(rot) * spikes;
      this.ctx.lineTo(x, y);
      rot += step;

      x = cx + Math.cos(rot) * innerRadius;
      y = cy + Math.sin(rot) * innerRadius;
      this.ctx.lineTo(x, y);
      rot += step;
    }

    this.ctx.lineTo(cx, cy - spikes);
    this.ctx.closePath();
    this.ctx.fill();
  }

  startBalloonSpawner() {
    // Spawn a balloon every 2.5 to 4.5 seconds
    const spawn = () => {
      if (!this.isFutureDate(this.config.birthdate)) {
        this.spawnInteractiveBalloon();
      }
      setTimeout(spawn, Math.random() * 2000 + 2500);
    };
    spawn();
  }

  spawnInteractiveBalloon() {
    const balloon = document.createElement('div');
    const colors = [
      'rgba(255, 77, 109, 0.65)',  // Hot Pink
      'rgba(77, 171, 247, 0.65)',  // Sky Blue
      'rgba(218, 119, 242, 0.65)', // Purple
      'rgba(105, 219, 124, 0.65)', // Light Green
      'rgba(255, 212, 59, 0.65)',  // Yellow
      'rgba(253, 126, 20, 0.65)'   // Orange
    ];
    const chosenColor = colors[Math.floor(Math.random() * colors.length)];
    
    balloon.className = 'interactive-balloon';
    balloon.style.left = `${Math.random() * 85 + 7}%`;
    balloon.style.backgroundColor = chosenColor;
    balloon.style.setProperty('--balloon-color', chosenColor);
    
    // Scale and animation duration
    const scale = Math.random() * 0.4 + 0.8;
    balloon.style.transform = `scale(${scale})`;
    
    const duration = Math.random() * 8 + 12; // 12-20 seconds to float up
    balloon.style.animationDuration = `${duration}s`;
    
    // String attached to balloon
    const string = document.createElement('div');
    string.className = 'balloon-string';
    balloon.appendChild(string);
    
    // Pop on click or tap
    balloon.addEventListener('click', (e) => {
      e.stopPropagation();
      this.popBalloon(balloon, chosenColor);
    });

    balloon.addEventListener('touchstart', (e) => {
      e.stopPropagation();
      this.popBalloon(balloon, chosenColor);
    }, { passive: true });

    document.body.appendChild(balloon);
  }

  popBalloon(balloonNode, color) {
    if (balloonNode.classList.contains('popping')) return;
    balloonNode.classList.add('popping');

    // Play popping sound
    if (window.celebrationAudio) {
      window.celebrationAudio.playPopSound();
    }
    
    // Create local confetti blast at balloon coordinate
    const rect = balloonNode.getBoundingClientRect();
    if (typeof confetti === 'function') {
      confetti({
        particleCount: 25,
        spread: 50,
        origin: { 
          x: (rect.left + rect.width / 2) / window.innerWidth,
          y: (rect.top + rect.height / 2) / window.innerHeight
        },
        colors: [color, '#ffffff', '#ffd43b']
      });
    }
    
    // Quick scale shrink and remove
    balloonNode.style.transform = 'scale(0)';
    balloonNode.style.opacity = '0';
    setTimeout(() => balloonNode.remove(), 150);
  }

  startGlitterBlaster() {
    const blast = () => {
      if (!this.isFutureDate(this.config.birthdate) && typeof confetti === 'function') {
        // Left corner blast
        confetti({
          particleCount: 45,
          angle: 60,
          spread: 75,
          origin: { x: 0, y: 0.9 },
          colors: ['#ffd43b', '#dfba53', '#ffffff', '#ff758f', '#a18cd1', '#48cae4'],
          ticks: 180,
          gravity: 0.85,
          scalar: 1.15
        });
        
        // Right corner blast
        setTimeout(() => {
          confetti({
            particleCount: 45,
            angle: 120,
            spread: 75,
            origin: { x: 1, y: 0.9 },
            colors: ['#ffd43b', '#dfba53', '#ffffff', '#ff758f', '#a18cd1', '#48cae4'],
            ticks: 180,
            gravity: 0.85,
            scalar: 1.15
          });
        }, 250);
      }
      // Blast every 8 seconds
      setTimeout(blast, 8000);
    };
    // Initial delay so it doesn't clash with load confetti
    setTimeout(blast, 2500);
  }
}

// Initializer
window.addEventListener('DOMContentLoaded', () => {
  const app = new BirthdayApp();
  window.birthdayApplication = app;
  app.init();
});
