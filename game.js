/* 
  =========================================
  Interactive Balloon Pop Mini-Game Engine
  =========================================
*/

class BalloonGame {
  constructor(containerId, scoreboardId) {
    this.container = document.getElementById(containerId);
    this.scoreboard = document.getElementById(scoreboardId);
    this.score = 0;
    this.active = false;
    this.spawnTimer = null;
    this.balloons = [];
    this.colors = [
      '#ff4d6d', '#ff758f', '#4dabf7', '#3b5bdb', '#ffd43b', 
      '#f59f00', '#69db7c', '#2b8a3e', '#da77f2', '#9c36b5'
    ];
  }

  init() {
    if (!this.container) return;
    this.container.addEventListener('click', (e) => {
      // Hide the initial instruction screen on first click
      const instr = this.container.querySelector('.game-instructions');
      if (instr && instr.style.opacity !== '0') {
        instr.style.opacity = '0';
        setTimeout(() => instr.remove(), 500);
        this.start();
      }
    });
  }

  start() {
    if (this.active) return;
    this.active = true;
    this.score = 0;
    this.updateScoreboard();
    
    // Clear any leftover balloons
    this.reset();

    // Start spawning loop
    this.spawnTimer = setInterval(() => {
      if (this.active) {
        this.spawnBalloon();
      }
    }, 900);
  }

  stop() {
    this.active = false;
    clearInterval(this.spawnTimer);
    this.spawnTimer = null;
    this.reset();
  }

  reset() {
    // Remove all balloon elements from DOM
    this.balloons.forEach(b => {
      if (b.element) b.element.remove();
    });
    this.balloons = [];
  }

  spawnBalloon() {
    if (!this.container || !this.active) return;

    const balloonEl = document.createElement('div');
    balloonEl.className = 'game-balloon-node';
    
    // Choose random traits
    const color = this.colors[Math.floor(Math.random() * this.colors.length)];
    const size = Math.floor(Math.random() * 20) + 50; // 50px to 70px
    const startX = Math.random() * (this.container.clientWidth - size - 10) + 5;
    const speed = Math.random() * 2 + 1.8; // Floating speed
    const swingRange = Math.random() * 2 + 1; // Left-to-right sway amount
    const swingSpeed = Math.random() * 0.05 + 0.02; // Sway frequency

    // Apply basic styles
    balloonEl.style.width = `${size}px`;
    balloonEl.style.height = `${size * 1.3}px`;
    balloonEl.style.backgroundColor = color;
    balloonEl.style.color = color; // For border-bottom tri pseudo-element matching
    balloonEl.style.left = `${startX}px`;
    balloonEl.style.bottom = `-100px`;
    
    // Apply styling overrides for shiny highlighting
    balloonEl.style.boxShadow = `inset -6px -10px 15px rgba(0,0,0,0.2), 0 10px 20px rgba(0,0,0,0.1), inset 6px 6px 15px rgba(255,255,255,0.45)`;

    // Click handler to pop
    balloonEl.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      this.popBalloon(balloonEl, color, startX, e);
    });

    balloonEl.addEventListener('touchstart', (e) => {
      e.stopPropagation();
      e.preventDefault();
      this.popBalloon(balloonEl, color, startX, e.touches[0]);
    });

    this.container.appendChild(balloonEl);

    // Save balloon object
    this.balloons.push({
      element: balloonEl,
      y: -100,
      x: startX,
      speed: speed,
      swingRange: swingRange,
      swingSpeed: swingSpeed,
      swingTime: Math.random() * 100,
      size: size
    });
  }

  popBalloon(element, color, x, event) {
    if (!this.active) return;
    
    // Synthesize pop sound from Web Audio API
    if (window.celebrationAudio) {
      window.celebrationAudio.playPopSound();
    }

    // Get pop location (relative to container)
    const rect = this.container.getBoundingClientRect();
    let clickX, clickY;
    
    if (event) {
      clickX = event.clientX - rect.left;
      clickY = event.clientY - rect.top;
    } else {
      // Fallback
      clickX = parseFloat(element.style.left) + element.clientWidth / 2;
      clickY = this.container.clientHeight - parseFloat(element.style.bottom) - element.clientHeight / 2;
    }

    // Create popped visual particle explosion
    this.createPopParticles(clickX, clickY, color);

    // Update score
    this.score++;
    this.updateScoreboard();

    // Remove from array and DOM
    const index = this.balloons.findIndex(b => b.element === element);
    if (index > -1) {
      this.balloons.splice(index, 1);
    }
    
    // Pop animation
    element.style.transform = 'scale(1.3)';
    element.style.opacity = '0';
    setTimeout(() => {
      element.remove();
    }, 100);

    // Check achievement trigger
    if (this.score === 10) {
      this.triggerVictoryConfetti();
    }
  }

  updateScoreboard() {
    if (this.scoreboard) {
      this.scoreboard.innerHTML = `🎈 Pops: <span class="text-yellow-400 font-bold">${this.score}</span>`;
    }
  }

  createPopParticles(x, y, color) {
    const numParticles = 12;
    for (let i = 0; i < numParticles; i++) {
      const p = document.createElement('div');
      p.className = 'game-pop-particle';
      p.style.backgroundColor = color;
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      
      // Calculate a random explosion vector
      const angle = Math.random() * Math.PI * 2;
      const velocity = Math.random() * 80 + 40;
      const targetX = Math.cos(angle) * velocity;
      const targetY = Math.sin(angle) * velocity;

      p.style.setProperty('--x', `${targetX}px`);
      p.style.setProperty('--y', `${targetY}px`);

      this.container.appendChild(p);

      // Clean up particle
      setTimeout(() => {
        p.remove();
      }, 600);
    }
  }

  triggerVictoryConfetti() {
    // Launch standard canvas-confetti blast if available
    if (typeof confetti === 'function') {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.8 }
      });
    }
    
    // Play celebratory synthetic fanfare
    if (window.celebrationAudio) {
      window.celebrationAudio.playCheerSound();
    }

    // Display temporary success banner
    const banner = document.createElement('div');
    banner.className = 'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/80 border border-yellow-500/50 text-yellow-400 font-extrabold text-xl py-3 px-6 rounded-full shadow-2xl z-20 pointer-events-none animate-bounce text-center';
    banner.innerHTML = '🎉 Level Pop Master! 🎉';
    
    this.container.appendChild(banner);
    setTimeout(() => {
      banner.style.opacity = '0';
      banner.style.transition = 'opacity 0.5s';
      setTimeout(() => banner.remove(), 500);
    }, 2000);
  }

  // Physics animation tick: moves balloons up and applies sway
  tick() {
    if (!this.active || !this.container) return;

    const containerHeight = this.container.clientHeight;

    for (let i = this.balloons.length - 1; i >= 0; i--) {
      const b = this.balloons[i];
      
      // Move up
      b.y += b.speed;
      b.swingTime += b.swingSpeed;
      
      // Apply sway horizontal offset
      const sway = Math.sin(b.swingTime) * b.swingRange;
      const currentX = b.x + sway;

      // Update positions on element
      b.element.style.bottom = `${b.y}px`;
      b.element.style.transform = `translateX(${sway}px) rotate(${sway * 0.8}deg)`;

      // Check if escaped top
      if (b.y > containerHeight + 100) {
        b.element.remove();
        this.balloons.splice(i, 1);
      }
    }
  }
}

// Instantiate game and start animation loop
const initBalloonGame = (containerId, scoreboardId) => {
  const game = new BalloonGame(containerId, scoreboardId);
  game.init();

  // Run game loop
  function loop() {
    if (game.active) {
      game.tick();
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  return game;
};

window.initBalloonGame = initBalloonGame;
