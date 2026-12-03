(function (global) {
  'use strict';

  const TerraceSluice = (global.TerraceSluice = global.TerraceSluice || {});

  const STATES = {
    MAIN_MENU: 'MAIN_MENU',
    LEVEL_SELECT: 'LEVEL_SELECT',
    LEVEL_INTRO: 'LEVEL_INTRO',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETED: 'LEVEL_COMPLETED',
    LEVEL_TRANSITION: 'LEVEL_TRANSITION',
    GAME_OVER: 'GAME_OVER',
    FINAL_VICTORY: 'FINAL_VICTORY'
  };

  class GameApp {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.renderer = new TerraceSluice.GameRenderer(this.canvas);
      this.engine = new TerraceSluice.GameEngine();
      this.sound = TerraceSluice.sound;
      this.saveData = TerraceSluice.StorageManager.load();

      this.sound.setMuted(this.saveData.muted);

      this.currentLevelIndex = 0;
      this.gameState = STATES.MAIN_MENU;
      this.keys = { left: false, right: false, jumpPressed: false };
      this.lastTime = performance.now();

      this.cacheElements();
      this.bindEvents();

      this.engine.loadLevel(TerraceSluice.LEVELS[0]);
      this.setState(STATES.MAIN_MENU);
      this.updateSoundButtons();

      requestAnimationFrame((ts) => this.loop(ts));
    }

    cacheElements() {
      this.el = {
        hudBar: document.getElementById('hud-bar'),
        controlsStrip: document.getElementById('controls-strip'),
        hudLevelName: document.getElementById('hud-level-name'),
        hudLives: document.getElementById('hud-lives'),
        hudSolenoidProgress: document.getElementById('hud-solenoid-progress'),
        hudProgressFill: document.getElementById('hud-progress-fill'),
        hudPulseZone: document.getElementById('hud-pulse-zone'),
        hudPulseNeedle: document.getElementById('hud-pulse-needle'),
        hudPulseStatus: document.getElementById('hud-pulse-status'),
        hudActivations: document.getElementById('hud-activations'),
        hudConveyors: document.getElementById('hud-conveyors'),
        hudWaterText: document.getElementById('hud-water-text'),
        hudWaterFill: document.getElementById('hud-water-fill'),

        screens: {
          MAIN_MENU: document.getElementById('screen-main-menu'),
          LEVEL_SELECT: document.getElementById('screen-level-select'),
          LEVEL_INTRO: document.getElementById('screen-level-intro'),
          PAUSED: document.getElementById('screen-pause'),
          LEVEL_COMPLETED: document.getElementById('screen-level-completed'),
          LEVEL_TRANSITION: document.getElementById('screen-transition'),
          GAME_OVER: document.getElementById('screen-game-over'),
          FINAL_VICTORY: document.getElementById('screen-final-victory')
        },

        btnStartGame: document.getElementById('btn-start-game'),
        btnContinueGame: document.getElementById('btn-continue-game'),
        continueLvlNum: document.getElementById('continue-lvl-num'),
        btnOpenLevelSelect: document.getElementById('btn-open-level-select'),
        btnToggleSoundMenu: document.getElementById('btn-toggle-sound-menu'),
        btnMuteHud: document.getElementById('btn-mute-hud'),
        btnRestartHud: document.getElementById('btn-restart-hud'),
        btnPauseHud: document.getElementById('btn-pause-hud'),

        levelSelectGrid: document.getElementById('level-select-grid'),
        btnResetProgress: document.getElementById('btn-reset-progress'),
        btnBackToMenu: document.getElementById('btn-back-to-menu'),

        introBadge: document.getElementById('intro-badge'),
        introTitle: document.getElementById('intro-title'),
        introDesc: document.getElementById('intro-desc'),
        introObjective: document.getElementById('intro-objective'),
        introMechanics: document.getElementById('intro-mechanics'),
        btnBeginLevel: document.getElementById('btn-begin-level'),
        btnIntroLevels: document.getElementById('btn-intro-levels'),

        pauseLevelLabel: document.getElementById('pause-level-label'),
        btnResume: document.getElementById('btn-resume'),
        btnRestartPause: document.getElementById('btn-restart-pause'),
        btnLevelsPause: document.getElementById('btn-levels-pause'),
        btnMenuPause: document.getElementById('btn-menu-pause'),

        completeTitle: document.getElementById('complete-title'),
        statTime: document.getElementById('stat-time'),
        statPulses: document.getElementById('stat-pulses'),
        statLives: document.getElementById('stat-lives'),
        btnNextLevel: document.getElementById('btn-next-level'),
        btnReplayLevel: document.getElementById('btn-replay-level'),
        btnCompleteLevels: document.getElementById('btn-complete-levels'),

        transitionTitle: document.getElementById('transition-title'),
        transitionBarFill: document.getElementById('transition-bar-fill'),

        gameoverReason: document.getElementById('gameover-reason'),
        btnRetryGameover: document.getElementById('btn-retry-gameover'),
        btnLevelsGameover: document.getElementById('btn-levels-gameover'),
        btnMenuGameover: document.getElementById('btn-menu-gameover'),

        victoryTime: document.getElementById('victory-time'),
        victoryPulses: document.getElementById('victory-pulses'),
        btnPlayAgain: document.getElementById('btn-play-again'),
        btnVictoryLevels: document.getElementById('btn-victory-levels'),
        btnVictoryMenu: document.getElementById('btn-victory-menu')
      };
    }

    bindEvents() {
      this.el.btnStartGame.addEventListener('click', () => {
        this.sound.init();
        this.openLevelIntro(0);
      });
      this.el.btnContinueGame.addEventListener('click', () => {
        this.sound.init();
        this.openLevelIntro(this.saveData.unlockedLevel - 1);
      });
      this.el.btnOpenLevelSelect.addEventListener('click', () => {
        this.sound.init();
        this.openLevelSelect();
      });
      this.el.btnToggleSoundMenu.addEventListener('click', () => this.toggleMute());

      this.el.btnMuteHud.addEventListener('click', () => this.toggleMute());
      this.el.btnRestartHud.addEventListener('click', () => this.restartCurrentLevel());
      this.el.btnPauseHud.addEventListener('click', () => this.togglePause());

      this.el.btnBackToMenu.addEventListener('click', () => this.setState(STATES.MAIN_MENU));
      this.el.btnResetProgress.addEventListener('click', () => {
        this.saveData = TerraceSluice.StorageManager.reset();
        this.openLevelSelect();
      });

      this.el.btnBeginLevel.addEventListener('click', () => this.startPlayingCurrentLevel());
      this.el.btnIntroLevels.addEventListener('click', () => this.openLevelSelect());

      this.el.btnResume.addEventListener('click', () => this.togglePause());
      this.el.btnRestartPause.addEventListener('click', () => this.restartCurrentLevel());
      this.el.btnLevelsPause.addEventListener('click', () => this.openLevelSelect());
      this.el.btnMenuPause.addEventListener('click', () => this.setState(STATES.MAIN_MENU));

      this.el.btnNextLevel.addEventListener('click', () => this.advanceToNextLevel());
      this.el.btnReplayLevel.addEventListener('click', () => this.restartCurrentLevel());
      this.el.btnCompleteLevels.addEventListener('click', () => this.openLevelSelect());

      this.el.btnRetryGameover.addEventListener('click', () => this.restartCurrentLevel());
      this.el.btnLevelsGameover.addEventListener('click', () => this.openLevelSelect());
      this.el.btnMenuGameover.addEventListener('click', () => this.setState(STATES.MAIN_MENU));

      this.el.btnPlayAgain.addEventListener('click', () => this.openLevelIntro(0));
      this.el.btnVictoryLevels.addEventListener('click', () => this.openLevelSelect());
      this.el.btnVictoryMenu.addEventListener('click', () => this.setState(STATES.MAIN_MENU));

      this.canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        this.sound.init();
        if (this.gameState === STATES.PLAYING) {
          this.engine.triggerPulse();
        }
      });

      global.addEventListener('keydown', (e) => this.onKeyDown(e));
      global.addEventListener('keyup', (e) => this.onKeyUp(e));
    }

    onKeyDown(e) {
      const code = e.code;

      if (code === 'Escape') {
        if (this.gameState === STATES.PLAYING || this.gameState === STATES.PAUSED) {
          e.preventDefault();
          this.togglePause();
        }
        return;
      }

      if (code === 'KeyR') {
        if (
          this.gameState === STATES.PLAYING ||
          this.gameState === STATES.PAUSED ||
          this.gameState === STATES.GAME_OVER
        ) {
          e.preventDefault();
          this.restartCurrentLevel();
        }
        return;
      }

      if (code === 'Space' || code === 'Enter') {
        if (this.gameState === STATES.LEVEL_INTRO) {
          e.preventDefault();
          this.startPlayingCurrentLevel();
          return;
        }
        if (this.gameState === STATES.LEVEL_COMPLETED) {
          e.preventDefault();
          this.advanceToNextLevel();
          return;
        }
      }

      if (this.gameState !== STATES.PLAYING) return;

      if (code === 'KeyA' || code === 'ArrowLeft') {
        this.keys.left = true;
      } else if (code === 'KeyD' || code === 'ArrowRight') {
        this.keys.right = true;
      } else if (code === 'KeyW' || code === 'ArrowUp' || code === 'Space') {
        e.preventDefault();
        if (!e.repeat) this.keys.jumpPressed = true;
      } else if (code === 'KeyE') {
        e.preventDefault();
        if (!e.repeat) {
          this.sound.init();
          this.engine.handleInteractKey();
        }
      }
    }

    onKeyUp(e) {
      const code = e.code;
      if (code === 'KeyA' || code === 'ArrowLeft') {
        this.keys.left = false;
      } else if (code === 'KeyD' || code === 'ArrowRight') {
        this.keys.right = false;
      }
    }

    toggleMute() {
      this.sound.init();
      const nextMuted = !this.sound.isMuted();
      this.sound.setMuted(nextMuted);
      this.saveData.muted = nextMuted;
      TerraceSluice.StorageManager.save(this.saveData);
      this.updateSoundButtons();
    }

    updateSoundButtons() {
      const muted = this.sound.isMuted();
      this.el.btnToggleSoundMenu.textContent = muted ? '🔇 Sound: OFF' : '🔊 Sound: ON';
      this.el.btnMuteHud.textContent = muted ? '🔇' : '🔊';
    }

    setState(newState) {
      this.gameState = newState;

      Object.keys(this.el.screens).forEach((key) => {
        const scr = this.el.screens[key];
        if (scr) scr.classList.add('hidden');
      });

      if (this.el.screens[newState]) {
        this.el.screens[newState].classList.remove('hidden');
      }

      const showHud = newState === STATES.PLAYING || newState === STATES.PAUSED;
      this.el.hudBar.classList.toggle('hidden', !showHud);
      this.el.controlsStrip.classList.toggle('hidden', !showHud);

      if (newState !== STATES.PLAYING) {
        this.sound.setAmbienceIntensity(0.18);
      }

      if (newState === STATES.MAIN_MENU) {
        this.refreshMainMenu();
      }
    }

    refreshMainMenu() {
      const unlocked = this.saveData.unlockedLevel || 1;
      if (unlocked > 1) {
        this.el.btnContinueGame.classList.remove('hidden');
        this.el.continueLvlNum.textContent = String(unlocked);
      } else {
        this.el.btnContinueGame.classList.add('hidden');
      }
    }

    openLevelSelect() {
      this.renderLevelSelectGrid();
      this.setState(STATES.LEVEL_SELECT);
    }

    renderLevelSelectGrid() {
      const grid = this.el.levelSelectGrid;
      grid.innerHTML = '';

      TerraceSluice.LEVELS.forEach((lvl, idx) => {
        const unlocked = lvl.id <= this.saveData.unlockedLevel;
        const record = this.saveData.completed[lvl.id];

        const card = document.createElement('button');
        card.className = 'level-card';
        if (!unlocked) card.classList.add('locked');
        if (record) card.classList.add('completed');

        const statusBadge = record
          ? `✓ Best ${this.formatTime(record.bestTime)}`
          : unlocked
          ? 'Unlocked'
          : '🔒 Locked';

        card.innerHTML = `
          <div class="level-card-num">LEVEL ${lvl.id}</div>
          <div class="level-card-name">${lvl.name}</div>
          <div class="level-card-diff">${lvl.difficulty}</div>
          <div class="level-card-meta">${statusBadge}</div>
        `;

        if (unlocked) {
          card.addEventListener('click', () => {
            this.sound.init();
            this.openLevelIntro(idx);
          });
        }
        grid.appendChild(card);
      });
    }

    openLevelIntro(levelIndex) {
      this.currentLevelIndex = Math.max(0, Math.min(TerraceSluice.LEVELS.length - 1, levelIndex));
      const lvl = TerraceSluice.LEVELS[this.currentLevelIndex];

      this.engine.loadLevel(lvl);

      this.el.introBadge.textContent = `LEVEL ${lvl.id} · ${lvl.difficulty.toUpperCase()}`;
      this.el.introTitle.textContent = lvl.name;
      this.el.introDesc.textContent = lvl.description;
      this.el.introObjective.textContent = lvl.objective;

      this.el.introMechanics.innerHTML = '';
      lvl.mechanics.forEach((m) => {
        const li = document.createElement('li');
        li.textContent = m;
        this.el.introMechanics.appendChild(li);
      });

      this.setState(STATES.LEVEL_INTRO);
    }

    startPlayingCurrentLevel() {
      this.sound.init();
      const lvl = TerraceSluice.LEVELS[this.currentLevelIndex];
      this.engine.loadLevel(lvl);
      this.keys.left = false;
      this.keys.right = false;
      this.keys.jumpPressed = false;
      this.setState(STATES.PLAYING);
      this.updateHUD();
    }

    restartCurrentLevel() {
      this.startPlayingCurrentLevel();
    }

    togglePause() {
      if (this.gameState === STATES.PLAYING) {
        const lvl = TerraceSluice.LEVELS[this.currentLevelIndex];
        this.el.pauseLevelLabel.textContent = `Level ${lvl.id} – ${lvl.name}`;
        this.setState(STATES.PAUSED);
      } else if (this.gameState === STATES.PAUSED) {
        this.setState(STATES.PLAYING);
      }
    }

    handleLevelWon() {
      const s = this.engine.state;
      const lvl = s.level;

      if (lvl.id < TerraceSluice.LEVELS.length && this.saveData.unlockedLevel < lvl.id + 1) {
        this.saveData.unlockedLevel = lvl.id + 1;
      }
      const prev = this.saveData.completed[lvl.id];
      this.saveData.completed[lvl.id] = {
        bestTime: prev ? Math.min(prev.bestTime, s.elapsed) : s.elapsed,
        activations: s.successfulActivations
      };
      TerraceSluice.StorageManager.save(this.saveData);

      if (lvl.id === TerraceSluice.LEVELS.length) {
        this.sound.playFinalVictory();
        this.el.victoryTime.textContent = this.formatTime(s.elapsed);
        this.el.victoryPulses.textContent = String(s.successfulActivations);
        this.setState(STATES.FINAL_VICTORY);
      } else {
        this.sound.playLevelComplete();
        this.el.completeTitle.textContent = `LEVEL ${lvl.id} COMPLETE!`;
        this.el.statTime.textContent = this.formatTime(s.elapsed);
        this.el.statPulses.textContent = String(s.successfulActivations);
        this.el.statLives.textContent = `${s.lives} / ${s.maxLives}`;
        this.setState(STATES.LEVEL_COMPLETED);
      }
    }

    handleLevelLost() {
      const s = this.engine.state;
      this.el.gameoverReason.textContent = s.lossReason || 'Overwhelmed by the monsoon floodwaters.';
      this.setState(STATES.GAME_OVER);
    }

    advanceToNextLevel() {
      const nextIndex = this.currentLevelIndex + 1;
      if (nextIndex >= TerraceSluice.LEVELS.length) {
        this.setState(STATES.FINAL_VICTORY);
        return;
      }

      const nextLvl = TerraceSluice.LEVELS[nextIndex];
      this.el.transitionTitle.textContent = `LEVEL ${nextLvl.id}: ${nextLvl.name}`;
      this.el.transitionBarFill.style.width = '0%';
      this.setState(STATES.LEVEL_TRANSITION);

      requestAnimationFrame(() => {
        this.el.transitionBarFill.style.width = '100%';
      });

      setTimeout(() => {
        if (this.gameState === STATES.LEVEL_TRANSITION) {
          this.openLevelIntro(nextIndex);
        }
      }, 950);
    }

    updateHUD() {
      const s = this.engine.state;
      if (!s) return;

      const lvl = s.level;
      this.el.hudLevelName.textContent = `LVL ${lvl.id} · ${lvl.name}`;

      let hearts = '';
      for (let i = 0; i < s.maxLives; i++) {
        hearts += i < s.lives ? '♥' : '♡';
      }
      this.el.hudLives.textContent = hearts;

      const totalPins = s.solenoids.reduce((acc, sol) => acc + sol.pinsRequired, 0);
      const donePins = s.solenoids.reduce((acc, sol) => acc + sol.pinsDone, 0);
      const pct = totalPins > 0 ? Math.round((donePins / totalPins) * 100) : 0;

      this.el.hudSolenoidProgress.textContent = s.gateUnlocked
        ? `GATE OPEN (${pct}%)`
        : `${donePins} / ${totalPins} PINS (${pct}%)`;
      this.el.hudProgressFill.style.width = `${pct}%`;

      const active = s.activeSolenoid;
      if (active && active.pinsDone < active.pinsRequired) {
        const lockedOrder = active.order && active.order > s.currentOrder;
        const lockedMaster = active.isMaster && !this.engine.allNonMasterDone();
        const zoneLeft = (active.zoneCenter - active.zoneWidth / 2) * 100;
        const zoneW = active.zoneWidth * 100;
        const needle = TerraceSluice.getNeedlePosition(active.phase) * 100;

        this.el.hudPulseZone.style.left = `${zoneLeft}%`;
        this.el.hudPulseZone.style.width = `${zoneW}%`;
        this.el.hudPulseNeedle.style.left = `${needle}%`;

        if (active.cooldown > 0) {
          this.el.hudPulseStatus.textContent = 'COOLDOWN...';
          this.el.hudPulseStatus.style.color = '#ff7272';
        } else if (lockedOrder) {
          this.el.hudPulseStatus.textContent = `LOCKED · NEED NODE #${s.currentOrder}`;
          this.el.hudPulseStatus.style.color = '#ff7272';
        } else if (lockedMaster) {
          this.el.hudPulseStatus.textContent = 'LOCKED · UNLOCK 4 NODES FIRST';
          this.el.hudPulseStatus.style.color = '#ff7272';
        } else {
          this.el.hudPulseStatus.textContent = active.engaged
            ? `PULSE ZONE (${active.pinsDone}/${active.pinsRequired})`
            : `[E] ENGAGE · CLICK PULSE`;
          this.el.hudPulseStatus.style.color = active.engaged ? '#64ff9e' : '#ffbe4d';
        }
      } else {
        this.el.hudPulseZone.style.left = '38%';
        this.el.hudPulseZone.style.width = '24%';
        this.el.hudPulseNeedle.style.left = '50%';
        this.el.hudPulseStatus.textContent = s.gateUnlocked ? 'EXIT UNLOCKED!' : 'MOVE NEAR SOLENOID';
        this.el.hudPulseStatus.style.color = s.gateUnlocked ? '#64ff9e' : '#ffbe4d';
      }

      const revIn = 3 - (s.successfulActivations % 3);
      this.el.hudActivations.innerHTML = `${s.successfulActivations} <span class="hud-sub">(REV IN ${revIn})</span>`;

      const conveyors = s.platforms.filter((p) => p.type === 'conveyor');
      if (conveyors.length === 0) {
        this.el.hudConveyors.textContent = 'NONE';
      } else {
        this.el.hudConveyors.textContent = conveyors.map((c) => (c.dir > 0 ? '▶' : '◀')).join(' ');
      }

      const waterRatio = Math.max(0, Math.min(1, (720 - s.waterY) / 560));
      const waterPct = Math.round(waterRatio * 100);
      this.el.hudWaterFill.style.width = `${waterPct}%`;
      this.el.hudWaterFill.classList.toggle('danger', s.waterDanger);
      this.el.hudWaterText.textContent = s.waterDanger
        ? `HIGH ${waterPct}%`
        : lvl.water.riseSpeed > 0
        ? `RISING ${waterPct}%`
        : `CALM ${waterPct}%`;
    }

    formatTime(seconds) {
      const total = Math.max(0, Math.floor(seconds));
      const m = String(Math.floor(total / 60)).padStart(2, '0');
      const s = String(total % 60).padStart(2, '0');
      return `${m}:${s}`;
    }

    loop(ts) {
      const dt = Math.min(0.05, Math.max(0, (ts - this.lastTime) / 1000));
      this.lastTime = ts;

      if (this.gameState === STATES.PLAYING) {
        this.engine.update(dt, this.keys);
        this.keys.jumpPressed = false;
        this.updateHUD();

        if (this.engine.state.outcome === 'won') {
          this.handleLevelWon();
        } else if (this.engine.state.outcome === 'lost') {
          this.handleLevelLost();
        }
      } else if (this.gameState === STATES.MAIN_MENU || this.gameState === STATES.LEVEL_SELECT) {
        if (this.engine.state) {
          this.engine.state.elapsed += dt;
        }
      }

      this.renderer.render(this.engine.state, dt);
      requestAnimationFrame((nextTs) => this.loop(nextTs));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    TerraceSluice.app = new GameApp();
  });
})(window);
