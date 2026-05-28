/* 
  =========================================
  Premium visual Editor & Base64 Customizer
  =========================================
*/

class PageCustomizer {
  constructor(appRef) {
    this.app = appRef; // Reference to main app coordinator
    this.panel = document.getElementById('customizer-panel');
    this.toggleBtn = document.getElementById('customizer-toggle');
    this.closeBtn = document.getElementById('customizer-close');
    this.form = document.getElementById('customizer-form');
    this.shareBtn = document.getElementById('customizer-share');
    this.applyBtn = document.getElementById('customizer-apply');
    
    // Dynamic List Elements
    this.polaroidsListContainer = document.getElementById('customizer-polaroids-list');
    this.addPolaroidBtn = document.getElementById('customizer-add-polaroid');

    // State
    this.currentConfig = null;
  }

  init(defaultConfig) {
    this.currentConfig = defaultConfig;
    
    // Setup event listeners
    if (this.toggleBtn) {
      this.toggleBtn.addEventListener('click', () => this.openPanel());
    }
    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.closePanel());
    }
    
    // Close panel if clicked outside
    document.addEventListener('click', (e) => {
      if (this.panel && this.panel.classList.contains('active')) {
        if (!this.panel.contains(e.target) && (!this.toggleBtn || !this.toggleBtn.contains(e.target))) {
          this.closePanel();
        }
      }
    });

    // Handle form apply changes
    if (this.applyBtn) {
      this.applyBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.applyChanges();
        this.showToast("Changes Applied Successfully! ✨");
      });
    }

    // Handle link generation & copy
    if (this.shareBtn) {
      this.shareBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.generateAndCopyLink();
      });
    }

    // Polaroid list controls
    if (this.addPolaroidBtn) {
      this.addPolaroidBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.addPolaroidField("", "");
      });
    }

    // Theme selector options clicking
    const themeOpts = document.querySelectorAll('.theme-opt');
    themeOpts.forEach(opt => {
      opt.addEventListener('click', () => {
        themeOpts.forEach(o => o.classList.remove('active'));
        opt.classList.add('active');
      });
    });

    // Populat fields from config
    this.fillFormFields(this.currentConfig);
  }

  openPanel() {
    if (this.panel) this.panel.classList.add('active');
  }

  closePanel() {
    if (this.panel) this.panel.classList.remove('active');
  }

  // Populate HTML form controls based on config object
  fillFormFields(config) {
    if (!this.form) return;

    // Direct text fields with safety checks
    const nameEl = document.getElementById('edit-name');
    if (nameEl) nameEl.value = config.name || "";
    
    const greetingEl = document.getElementById('edit-greeting');
    if (greetingEl) greetingEl.value = config.greeting || "";
    
    const quoteEl = document.getElementById('edit-quote');
    if (quoteEl) quoteEl.value = config.quote || "";
    
    const birthdateEl = document.getElementById('edit-birthdate');
    if (birthdateEl) birthdateEl.value = config.birthdate || "";
    
    const letterEl = document.getElementById('edit-letter');
    if (letterEl) letterEl.value = config.letterText || "";
    
    const musicEl = document.getElementById('edit-music');
    if (musicEl) musicEl.value = config.musicUrl || "";

    // Set Theme Select Active Circle
    const themes = document.querySelectorAll('.theme-opt');
    themes.forEach(t => {
      if (t.getAttribute('data-val') === config.theme) {
        t.classList.add('active');
      } else {
        t.classList.remove('active');
      }
    });

    // Populate Polaroids List safely
    if (this.polaroidsListContainer) {
      this.polaroidsListContainer.innerHTML = "";
      if (config.memories && config.memories.length > 0) {
        config.memories.forEach(mem => {
          this.addPolaroidField(mem.imgUrl, mem.caption);
        });
      } else {
        // Fallback placeholder field
        this.addPolaroidField("", "");
      }
    }
  }

  // Dynamically appends an editable memory item row to customizer panel
  addPolaroidField(url = "", caption = "") {
    if (!this.polaroidsListContainer) return;

    const row = document.createElement('div');
    row.className = 'p-3 bg-white/5 border border-white/10 rounded-xl mb-3 relative group';
    row.innerHTML = `
      <button class="absolute top-2 right-2 text-white/40 hover:text-red-400 remove-pol-btn transition-colors" title="Delete memory">
        <i class="fas fa-trash-alt text-sm"></i>
      </button>
      <div class="mb-2">
        <label class="block text-[10px] text-white/50 uppercase font-semibold mb-1">Image URL</label>
        <input type="text" class="pol-img-input form-control text-xs py-1.5" placeholder="Unsplash/Direct image link" value="${url}">
      </div>
      <div>
        <label class="block text-[10px] text-white/50 uppercase font-semibold mb-1">Caption</label>
        <input type="text" class="pol-cap-input form-control text-xs py-1.5" placeholder="Memory description" value="${caption}">
      </div>
    `;

    // Hook up delete button
    row.querySelector('.remove-pol-btn').addEventListener('click', (e) => {
      e.preventDefault();
      row.style.transform = 'scale(0.9)';
      row.style.opacity = '0';
      setTimeout(() => {
        row.remove();
        // If empty, add a clean blank row
        if (this.polaroidsListContainer.children.length === 0) {
          this.addPolaroidField("", "");
        }
      }, 250);
    });

    this.polaroidsListContainer.appendChild(row);
  }

  // Scrap form values and compile into an updated config object
  applyChanges() {
    const selectedThemeOpt = document.querySelector('.theme-opt.active');
    const themeVal = selectedThemeOpt ? selectedThemeOpt.getAttribute('data-val') : 'sunset';

    // Compile Polaroids Array safely
    const memories = [];
    if (this.polaroidsListContainer) {
      const rows = this.polaroidsListContainer.querySelectorAll('.group');
      rows.forEach(r => {
        const img = r.querySelector('.pol-img-input').value.trim();
        const cap = r.querySelector('.pol-cap-input').value.trim();
        
        // Only record valid memories
        if (img || cap) {
          memories.push({
            imgUrl: img || "https://images.unsplash.com/photo-1513151233558-d860c5398176?q=80&w=500", // backup color festive
            caption: cap || "Lovely Memory"
          });
        }
      });
    }

    const nameEl = document.getElementById('edit-name');
    const greetingEl = document.getElementById('edit-greeting');
    const quoteEl = document.getElementById('edit-quote');
    const birthdateEl = document.getElementById('edit-birthdate');
    const letterEl = document.getElementById('edit-letter');
    const musicEl = document.getElementById('edit-music');

    const newConfig = {
      name: nameEl ? nameEl.value.trim() || "Birthday Star" : "Birthday Star",
      greeting: greetingEl ? greetingEl.value.trim() : "",
      quote: quoteEl ? quoteEl.value.trim() : "",
      birthdate: birthdateEl ? birthdateEl.value : "",
      theme: themeVal,
      letterText: letterEl ? letterEl.value : (this.currentConfig ? this.currentConfig.letterText : ""),
      musicUrl: musicEl ? musicEl.value.trim() : "",
      memories: memories.length > 0 ? memories : (this.currentConfig ? this.currentConfig.memories : [])
    };

    this.currentConfig = newConfig;

    // Apply config changes in application
    this.app.loadConfiguration(newConfig);

    // Save as local draft
    localStorage.setItem('birthday_draft_config', JSON.stringify(newConfig));
  }

  // Unicode safe Base64 encoder for query parameters
  encodeConfig(configObj) {
    try {
      const jsonStr = JSON.stringify(configObj);
      const utf8Str = encodeURIComponent(jsonStr);
      const base64 = btoa(utf8Str);
      return base64;
    } catch (err) {
      console.error("Encoding error:", err);
      return null;
    }
  }

  // Unicode safe Base64 decoder
  decodeConfig(base64Str) {
    try {
      const decodedUtf8 = atob(base64Str);
      const jsonStr = decodeURIComponent(decodedUtf8);
      return JSON.parse(jsonStr);
    } catch (err) {
      console.error("Decoding error:", err);
      return null;
    }
  }

  generateAndCopyLink() {
    // Force compile latest config from inputs
    this.applyChanges();

    const base64Payload = this.encodeConfig(this.currentConfig);
    if (!base64Payload) {
      this.showToast("Failed to compile configurations. ❌");
      return;
    }

    // Construct URL with query parameters
    const originUrl = window.location.origin + window.location.pathname;
    const shareableUrl = `${originUrl}?c=${base64Payload}`;

    // Copy to clipboard
    navigator.clipboard.writeText(shareableUrl)
      .then(() => {
        this.showToast("Copied to clipboard! 📋 Send it to them! 💖");
      })
      .catch(err => {
        console.error("Clipboard copy failed:", err);
        // Fallback display in console/prompt
        prompt("Copy this shareable link manually:", shareableUrl);
      });
  }

  showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'fixed bottom-24 left-1/2 -translate-x-1/2 bg-slate-900 border border-white/20 text-white py-3 px-6 rounded-2xl shadow-2xl z-[110] flex items-center gap-2 pointer-events-none transition-all duration-300 transform translate-y-5 opacity-0 font-semibold text-sm text-center';
    toast.innerHTML = `<i class="fas fa-magic text-yellow-400"></i> ${message}`;
    
    document.body.appendChild(toast);
    
    // Fade in
    setTimeout(() => {
      toast.classList.remove('translate-y-5', 'opacity-0');
    }, 100);

    // Fade out and remove
    setTimeout(() => {
      toast.classList.add('translate-y-5', 'opacity-0');
      setTimeout(() => toast.remove(), 300);
    }, 2800);
  }
}

window.PageCustomizer = PageCustomizer;
