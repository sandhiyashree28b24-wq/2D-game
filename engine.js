(function (global) {
  'use strict';

  const TerraceSluice = (global.TerraceSluice = global.TerraceSluice || {});

  const WIDTH = 1280;
  const HEIGHT = 720;
  const GRAVITY = 1450;
  const MOVE_SPEED = 285;
  const JUMP_VEL = -565;
  const STORAGE_KEY = 'terrace_sluice_monsoon_save_v1';

  TerraceSluice.getNeedlePosition = function (phase) {
    const p = ((phase % 1) + 1) % 1;
    return 1 - Math.abs(p * 2 - 1);
  };

  class StorageManager {
    static load() {
      try {
        const raw = global.localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          return { unlockedLevel: 1, completed: {}, muted: false };
        }
        const parsed = JSON.parse(raw);
        return {
          unlockedLevel: Math.max(1, Math.min(5, Number(parsed.unlockedLevel) || 1)),
          completed: parsed.completed || {},
          muted: Boolean(parsed.muted)
        };
      } catch (e) {
        return { unlockedLevel: 1, completed: {}, muted: false };
      }
    }

    static save(data) {
      try {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (e) {
        // Ignore storage errors in restricted environments
      }
    }

    static reset() {
      const fresh = { unlockedLevel: 1, completed: {}, muted: false };
      this.save(fresh);
      return fresh;
    }
  }

  class GameEngine {
    constructor() {
      this.state = null;
    }

    loadLevel(levelConfig) {
      const platforms = levelConfig.platforms.map((p, idx) => ({
        ...p,
        id: idx,
        baseX: p.x,
        baseY: p.y,
        prevX: p.x,
        prevY: p.y,
        dir: p.dir || 1,
        collapsed: false,
        shaking: false,
        collapseTimer: 0,
        respawnTimer: 0,
        active: true,
        phaseRemainingRatio: 1
      }));

      const solenoids = levelConfig.solenoids.map((s, idx) => ({
        ...s,
        id: s.id || `sol_${idx}`,
        pinsDone: 0,
        phase: (idx * 0.23) % 1,
        cooldown: 0,
        engaged: false,
        zoneCenter: Array.isArray(s.zonePattern) ? s.zonePattern[0] : (s.zoneCenter ?? 0.5)
      }));

      const waterJets = (levelConfig.waterJets || []).map((j) => ({
        ...j,
        timer: j.offset || 0,
        state: 'idle'
      }));

      const obstacles = (levelConfig.obstacles || []).map((o) => ({
        ...o,
        baseX: o.x,
        baseY: o.y
      }));

      const minOrder = solenoids.reduce((min, s) => (s.order ? Math.min(min, s.order) : min), Infinity);

      this.state = {
        level: levelConfig,
        elapsed: 0,
        lives: levelConfig.lives || 3,
        maxLives: levelConfig.lives || 3,
        successfulActivations: 0,
        totalPulsesAttempted: 0,
        currentOrder: minOrder === Infinity ? 1 : minOrder,
        gateUnlocked: false,
        activeSolenoid: null,
        waterY: levelConfig.water.startY,
        baseWaterY: levelConfig.water.startY,
        waterDanger: false,
        surgeWarningShown: false,
        platforms,
        solenoids,
        waterJets,
        obstacles,
        particles: [],
        ripples: [],
        floatingTexts: [],
        bannerText: '',
        bannerColor: '#ffbe4d',
        bannerTimer: 0,
        shakeTime: 0,
        shakeIntensity: 0,
        lightningFlash: 0,
        nextLightning: 5 + Math.random() * 6,
        nextRipple: 0.12,
        player: {
          x: levelConfig.spawn.x,
          y: levelConfig.spawn.y,
          w: 24,
          h: 44,
          vx: 0,
          vy: 0,
          facing: 1,
          onGround: false,
          groundPlatform: null,
          coyoteTime: 0,
          jumpBuffer: 0,
          invuln: 0,
          pulseFlash: 0
        },
        outcome: null, // 'won' | 'lost'
        lossReason: ''
      };

      return this.state;
    }

    update(dt, input) {
      const s = this.state;
      if (!s || s.outcome) return;

      s.elapsed += dt;
      if (s.shakeTime > 0) s.shakeTime = Math.max(0, s.shakeTime - dt);
      if (s.bannerTimer > 0) s.bannerTimer = Math.max(0, s.bannerTimer - dt);
      if (s.lightningFlash > 0) s.lightningFlash = Math.max(0, s.lightningFlash - dt * 2.4);

      if (s.level.theme.lightning) {
        s.nextLightning -= dt;
        if (s.nextLightning <= 0) {
          s.lightningFlash = 1;
          s.nextLightning = 6 + Math.random() * 8;
        }
      }

      this.updatePlatforms(dt);
      this.updateObstacles(dt);
      this.updateWaterJets(dt);
      this.updateWater(dt);
      this.updatePlayer(dt, input);
      this.updateSolenoids(dt);
      this.updateParticles(dt);
      this.checkHazardsAndGoal();
    }

    updatePlatforms(dt) {
      const s = this.state;
      const t = s.elapsed;

      s.platforms.forEach((p) => {
        p.prevX = p.x;
        p.prevY = p.y;

        if (p.type === 'moving') {
          const speed = p.speed || 1.2;
          const factor = 0.5 - 0.5 * Math.cos(t * speed + (p.phase || 0));
          p.x = p.baseX + (p.moveX || 0) * factor;
          p.y = p.baseY + (p.moveY || 0) * factor;
        } else if (p.type === 'collapsing') {
          if (p.shaking) {
            p.collapseTimer -= dt;
            if (p.collapseTimer <= 0) {
              p.shaking = false;
              p.collapsed = true;
              p.respawnTimer = p.respawnDelay || 2.8;
              TerraceSluice.sound.playPlatformCollapse();
              this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#d8a657', 10);
            }
          } else if (p.collapsed) {
            p.respawnTimer -= dt;
            if (p.respawnTimer <= 0) {
              p.collapsed = false;
            }
          }
        } else if (p.type === 'timed') {
          const onDur = p.onDuration || 2.6;
          const offDur = p.offDuration || 1.6;
          const cycle = onDur + offDur;
          const phaseT = (t + (p.offset || 0)) % cycle;
          p.active = phaseT < onDur;
          p.phaseRemainingRatio = p.active ? (onDur - phaseT) / onDur : 0;
        }
      });
    }

    updateObstacles(dt) {
      const s = this.state;
      const t = s.elapsed;
      s.obstacles.forEach((o) => {
        const factor = 0.5 - 0.5 * Math.cos(t * (o.speed || 1.6) + (o.phase || 0));
        o.x = o.baseX + (o.moveX || 0) * factor;
        o.y = o.baseY + (o.moveY || 0) * factor;
      });
    }

    updateWaterJets(dt) {
      const s = this.state;
      s.waterJets.forEach((jet) => {
        const period = jet.period || 3.6;
        const warnDur = 0.85;
        const activeDur = jet.activeDuration || 1.1;
        const t = (s.elapsed + (jet.offset || 0)) % period;
        const idleDur = Math.max(0.4, period - warnDur - activeDur);

        if (t < idleDur) {
          jet.state = 'idle';
        } else if (t < idleDur + warnDur) {
          jet.state = 'warn';
        } else {
          jet.state = 'active';
        }
      });
    }

    updateWater(dt) {
      const s = this.state;
      const wCfg = s.level.water;

      if (wCfg.riseSpeed && !s.gateUnlocked) {
        s.baseWaterY = Math.max(wCfg.minY ?? 150, s.baseWaterY - wCfg.riseSpeed * dt);
      }

      let surgeOffset = 0;
      if (wCfg.surgeAmp && wCfg.surgePeriod && !s.gateUnlocked) {
        const wave = Math.sin((s.elapsed / wCfg.surgePeriod) * Math.PI * 2);
        surgeOffset = Math.max(0, wave) * wCfg.surgeAmp;
        if (wave > 0.72 && !s.surgeWarningShown) {
          s.surgeWarningShown = true;
          this.showBanner('⚠ MONSOON WATER SURGE!', '#5ce1ff', 1.6);
          TerraceSluice.sound.playWaterWarning();
        } else if (wave < 0.2) {
          s.surgeWarningShown = false;
        }
      }

      // Drain water gently once the exit sluice gate unlocks
      if (s.gateUnlocked && wCfg.riseSpeed) {
        s.baseWaterY = Math.min(wCfg.startY, s.baseWaterY + 38 * dt);
      }

      s.waterY = s.baseWaterY - surgeOffset;

      // Ambient raindrop water ripples on the surface
      s.nextRipple -= dt;
      if (s.nextRipple <= 0 && s.waterY < HEIGHT - 6) {
        s.nextRipple = 0.08 + Math.random() * 0.14;
        s.ripples.push({
          x: 20 + Math.random() * (WIDTH - 40),
          rx: 4,
          maxRx: 14 + Math.random() * 14,
          life: 0.55,
          maxLife: 0.55
        });
      }

      const playerBottom = s.player.y + s.player.h;
      s.waterDanger =
        s.waterY - playerBottom < 85 ||
        (wCfg.riseSpeed > 0 && s.waterY < 340);

      if (s.waterDanger && !s.gateUnlocked) {
        TerraceSluice.sound.playWaterWarning();
      }
      TerraceSluice.sound.setAmbienceIntensity(s.waterDanger ? 0.9 : 0.35);
    }

    updatePlayer(dt, input) {
      const s = this.state;
      const p = s.player;

      if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
      if (p.pulseFlash > 0) p.pulseFlash = Math.max(0, p.pulseFlash - dt);

      // Carry player with moving platform or conveyor they stood on last frame
      if (p.onGround && p.groundPlatform) {
        const gp = p.groundPlatform;
        if ((gp.type === 'collapsing' && gp.collapsed) || (gp.type === 'timed' && !gp.active)) {
          p.onGround = false;
          p.groundPlatform = null;
        } else {
          p.x += gp.x - gp.prevX;
          p.y += gp.y - gp.prevY;
          if (gp.type === 'conveyor') {
            p.x += gp.dir * (gp.speed || 105) * dt;
          }
        }
      }

      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (moveDir !== 0) p.facing = moveDir;

      const onSlippery = p.onGround && p.groundPlatform && p.groundPlatform.type === 'slippery';
      const targetVx = moveDir * MOVE_SPEED;
      const accel = p.onGround ? (onSlippery ? 3.2 : 24) : 14;
      p.vx += (targetVx - p.vx) * Math.min(1, accel * dt);

      if (Math.abs(p.vx) < 2 && moveDir === 0 && !onSlippery) {
        p.vx = 0;
      }

      // Coyote time & jump buffering
      if (p.onGround) {
        p.coyoteTime = 0.11;
      } else {
        p.coyoteTime = Math.max(0, p.coyoteTime - dt);
      }

      if (input.jumpPressed) {
        p.jumpBuffer = 0.12;
      } else {
        p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
      }

      if (p.jumpBuffer > 0 && p.coyoteTime > 0) {
        p.vy = JUMP_VEL;
        p.onGround = false;
        p.groundPlatform = null;
        p.coyoteTime = 0;
        p.jumpBuffer = 0;
        TerraceSluice.sound.playJump();
        this.spawnBurst(p.x + p.w / 2, p.y + p.h, '#9ce878', 5);
      }

      // Gravity
      p.vy = Math.min(820, p.vy + GRAVITY * dt);

      // Horizontal movement + solid horizontal collision
      p.x += p.vx * dt;
      if (p.x < 0) {
        p.x = 0;
        p.vx = 0;
      } else if (p.x + p.w > WIDTH) {
        p.x = WIDTH - p.w;
        p.vx = 0;
      }

      for (const plat of s.platforms) {
        if (!this.isPlatformSolid(plat)) continue;
        if (this.rectsOverlap(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.w, plat.h)) {
          if (p.vx > 0) {
            p.x = plat.x - p.w;
          } else if (p.vx < 0) {
            p.x = plat.x + plat.w;
          }
          p.vx = 0;
        }
      }

      // Vertical movement + solid vertical collision
      const wasOnGround = p.onGround;
      const prevBottom = p.y + p.h;
      p.y += p.vy * dt;
      p.onGround = false;
      p.groundPlatform = null;

      for (const plat of s.platforms) {
        if (!this.isPlatformSolid(plat)) continue;
        if (this.rectsOverlap(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.w, plat.h)) {
          if (p.vy >= 0 && prevBottom <= plat.y + 14) {
            p.y = plat.y - p.h;
            if (!wasOnGround && p.vy > 180) {
              TerraceSluice.sound.playLand();
              this.spawnBurst(p.x + p.w / 2, p.y + p.h, '#b9e8a8', 4);
            }
            p.vy = 0;
            p.onGround = true;
            p.groundPlatform = plat;

            if (plat.type === 'collapsing' && !plat.shaking && !plat.collapsed) {
              plat.shaking = true;
              plat.collapseTimer = plat.collapseDelay || 0.78;
            }
          } else if (p.vy < 0 && p.y < plat.y + plat.h) {
            p.y = plat.y + plat.h;
            p.vy = 0;
          }
        }
      }
    }

    isPlatformSolid(plat) {
      if (plat.type === 'collapsing' && plat.collapsed) return false;
      if (plat.type === 'timed' && !plat.active) return false;
      return true;
    }

    updateSolenoids(dt) {
      const s = this.state;
      const px = s.player.x + s.player.w / 2;
      const py = s.player.y + s.player.h / 2;

      let closest = null;
      let closestDist = 94;

      s.solenoids.forEach((sol) => {
        if (sol.cooldown > 0) {
          sol.cooldown = Math.max(0, sol.cooldown - dt);
        }

        const isDone = sol.pinsDone >= sol.pinsRequired;
        const lockedByOrder = sol.order && sol.order > s.currentOrder;
        const lockedByMaster = sol.isMaster && !this.allNonMasterDone();

        if (!isDone && !lockedByOrder && !lockedByMaster) {
          sol.phase = (sol.phase + dt * sol.speed) % 1;
        }

        const sx = sol.x + sol.w / 2;
        const sy = sol.y + sol.h / 2;
        const dist = Math.hypot(px - sx, py - sy);
        if (dist <= closestDist) {
          closestDist = dist;
          closest = sol;
        } else {
          sol.engaged = false;
        }
      });

      s.activeSolenoid = closest;
    }

    allNonMasterDone() {
      return this.state.solenoids
        .filter((sol) => !sol.isMaster)
        .every((sol) => sol.pinsDone >= sol.pinsRequired);
    }

    handleInteractKey() {
      const s = this.state;
      if (!s || s.outcome) return;
      const sol = s.activeSolenoid;
      if (!sol) {
        this.addFloatingText(s.player.x + 12, s.player.y - 12, 'STAND NEAR A SOLENOID', '#ffd27f');
        return;
      }

      if (!sol.engaged && sol.pinsDone < sol.pinsRequired) {
        const lockedByOrder = sol.order && sol.order > s.currentOrder;
        const lockedByMaster = sol.isMaster && !this.allNonMasterDone();
        if (lockedByOrder) {
          TerraceSluice.sound.playPulseFail();
          this.addFloatingText(sol.x + sol.w / 2, sol.y - 18, `LOCKED: NODE #${s.currentOrder} FIRST`, '#ff7a7a');
          return;
        }
        if (lockedByMaster) {
          TerraceSluice.sound.playPulseFail();
          this.addFloatingText(sol.x + sol.w / 2, sol.y - 18, 'UNLOCK ALL 4 NODES FIRST', '#ff7a7a');
          return;
        }
        sol.engaged = true;
        TerraceSluice.sound.playPulse();
        this.spawnRing(sol.x + sol.w / 2, sol.y + sol.h / 2, '#3ee7ff');
        this.addFloatingText(sol.x + sol.w / 2, sol.y - 54, 'ENGAGED! PULSE GREEN ZONE', '#3ee7ff');
        return;
      }

      this.triggerPulse();
    }

    triggerPulse() {
      const s = this.state;
      if (!s || s.outcome) return;

      s.player.pulseFlash = 0.22;
      const sol = s.activeSolenoid;

      if (!sol) {
        TerraceSluice.sound.playPulse();
        this.spawnRing(s.player.x + s.player.w / 2, s.player.y + s.player.h / 2, 'rgba(62,231,255,0.5)');
        this.addFloatingText(s.player.x + 12, s.player.y - 14, 'NO SOLENOID IN RANGE', '#9ec0b9');
        return;
      }

      if (sol.pinsDone >= sol.pinsRequired) {
        this.addFloatingText(sol.x + sol.w / 2, sol.y - 16, 'ALREADY LOCKED', '#64ff9e');
        return;
      }

      if (sol.order && sol.order > s.currentOrder) {
        TerraceSluice.sound.playPulseFail();
        this.addFloatingText(sol.x + sol.w / 2, sol.y - 18, `ACTIVATE NODE #${s.currentOrder} FIRST`, '#ff7a7a');
        return;
      }

      if (sol.isMaster && !this.allNonMasterDone()) {
        TerraceSluice.sound.playPulseFail();
        this.addFloatingText(sol.x + sol.w / 2, sol.y - 18, 'ACTIVATE OTHER NODES FIRST', '#ff7a7a');
        return;
      }

      if (sol.cooldown > 0) {
        TerraceSluice.sound.playPulseFail();
        this.addFloatingText(sol.x + sol.w / 2, sol.y - 24, 'COOLING DOWN...', '#ff7a7a');
        return;
      }

      sol.engaged = true;
      s.totalPulsesAttempted++;

      const needle = TerraceSluice.getNeedlePosition(sol.phase);
      const diff = Math.abs(needle - sol.zoneCenter);
      const halfZone = sol.zoneWidth / 2 + 0.025;

      if (diff <= halfZone) {
        sol.pinsDone++;
        s.successfulActivations++;
        s.shakeTime = 0.14;
        s.shakeIntensity = 5;

        TerraceSluice.sound.playPinLock(sol.pinsDone);
        this.spawnRing(sol.x + sol.w / 2, sol.y + sol.h / 2, '#64ff9e');
        this.spawnBurst(sol.x + sol.w / 2, sol.y + 8, '#64ff9e', 14);
        this.addFloatingText(sol.x + sol.w / 2, sol.y - 24, `PIN ${sol.pinsDone}/${sol.pinsRequired} LOCKED!`, '#64ff9e');

        if (Array.isArray(sol.zonePattern) && sol.pinsDone < sol.pinsRequired) {
          sol.zoneCenter = sol.zonePattern[sol.pinsDone % sol.zonePattern.length];
        }

        if (s.successfulActivations % 3 === 0) {
          this.reverseConveyors();
        }

        if (sol.pinsDone >= sol.pinsRequired) {
          if (sol.order && sol.order === s.currentOrder) {
            s.currentOrder++;
          }
          this.addFloatingText(sol.x + sol.w / 2, sol.y - 44, 'SOLENOID COMPLETE!', '#3ee7ff');

          const allDone = s.solenoids.every((node) => node.pinsDone >= node.pinsRequired);
          if (allDone && !s.gateUnlocked) {
            s.gateUnlocked = true;
            TerraceSluice.sound.playGateOpen();
            this.showBanner('🔓 SLUICE EXIT GATE UNLOCKED!', '#64ff9e', 2.4);
            const g = s.level.exitGate;
            this.spawnBurst(g.x + g.w / 2, g.y + g.h / 2, '#64ff9e', 22);
          }
        }
      } else {
        sol.pinsDone = 0;
        if (Array.isArray(sol.zonePattern)) {
          sol.zoneCenter = sol.zonePattern[0];
        }
        sol.cooldown = 0.78;
        s.shakeTime = 0.18;
        s.shakeIntensity = 7;
        TerraceSluice.sound.playPulseFail();
        this.spawnBurst(sol.x + sol.w / 2, sol.y + sol.h / 2, '#ff5b5b', 12);
        this.addFloatingText(sol.x + sol.w / 2, sol.y - 24, 'MISTIMED! SEQUENCE RESET', '#ff6e6e');
      }
    }

    reverseConveyors() {
      const s = this.state;
      const conveyors = s.platforms.filter((p) => p.type === 'conveyor');
      if (conveyors.length === 0) return;

      conveyors.forEach((c) => {
        c.dir *= -1;
        this.spawnBurst(c.x + c.w / 2, c.y + c.h / 2, '#ffbe4d', 8);
      });

      TerraceSluice.sound.playConveyorReverse();
      s.shakeTime = 0.22;
      s.shakeIntensity = 8;
      this.showBanner('⚡ 3RD ACTIVATION: CONVEYORS REVERSED!', '#ffbe4d', 2.1);
    }

    checkHazardsAndGoal() {
      const s = this.state;
      const p = s.player;

      const gate = s.level.exitGate;
      if (s.gateUnlocked && this.rectsOverlap(p.x, p.y, p.w, p.h, gate.x, gate.y, gate.w, gate.h)) {
        s.outcome = 'won';
        return;
      }

      if (p.y + p.h - 10 > s.waterY) {
        this.damagePlayer('Swept away by overflowing monsoon runoff!');
        return;
      }

      if (p.invuln <= 0) {
        for (const jet of s.waterJets) {
          if (jet.state === 'active') {
            if (this.rectsOverlap(p.x + 2, p.y + 2, p.w - 4, p.h - 4, jet.x + 2, jet.y - jet.height, jet.w - 4, jet.height)) {
              this.damagePlayer('Hit by a high-pressure terrace water jet!');
              return;
            }
          }
        }

        for (const obs of s.obstacles) {
          if (this.rectsOverlap(p.x + 2, p.y + 2, p.w - 4, p.h - 4, obs.x, obs.y, obs.w, obs.h)) {
            this.damagePlayer('Struck by a moving sluice barrier!');
            return;
          }
        }
      }
    }

    damagePlayer(reason) {
      const s = this.state;
      const p = s.player;
      TerraceSluice.sound.playSplash();
      this.spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#5ce1ff', 18);
      s.shakeTime = 0.28;
      s.shakeIntensity = 10;

      s.lives--;
      if (s.lives <= 0) {
        s.outcome = 'lost';
        s.lossReason = reason;
        return;
      }

      // Gently drop rising floodwaters by a recovery margin so remaining lives stay playable
      if (s.level.water.riseSpeed > 0) {
        s.baseWaterY = Math.min(s.level.water.startY, s.baseWaterY + 55);
        s.waterY = s.baseWaterY;
      }

      let spawnX = s.level.spawn.x;
      let spawnY = s.level.spawn.y;

      if (spawnY + p.h + 15 > s.waterY) {
        const safePlats = s.platforms.filter(
          (pl) => pl.type !== 'collapsing' && pl.type !== 'timed' && pl.y - p.h - 14 < s.waterY
        );
        // Prefer lowest safe platform above water so unfinished lower solenoids remain reachable
        safePlats.sort((a, b) => b.y - a.y);
        if (safePlats.length > 0) {
          const chosen = safePlats[0];
          spawnX = chosen.x + chosen.w / 2 - p.w / 2;
          spawnY = chosen.y - p.h - 4;
        } else {
          spawnY = Math.max(40, s.waterY - p.h - 60);
        }
      }

      p.x = spawnX;
      p.y = spawnY;
      p.vx = 0;
      p.vy = 0;
      p.invuln = 1.6;
      this.addFloatingText(spawnX + p.w / 2, spawnY - 14, `${s.lives} LIVES LEFT`, '#ff8a8a');
    }

    updateParticles(dt) {
      const s = this.state;
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.life -= dt;
        if (!pt.ring) {
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vy += 320 * dt;
        }
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      for (let i = s.ripples.length - 1; i >= 0; i--) {
        const rp = s.ripples[i];
        rp.life -= dt;
        rp.rx = 4 + (1 - rp.life / rp.maxLife) * rp.maxRx;
        if (rp.life <= 0) s.ripples.splice(i, 1);
      }

      for (let i = s.floatingTexts.length - 1; i >= 0; i--) {
        const ft = s.floatingTexts[i];
        ft.life -= dt;
        ft.y -= 28 * dt;
        if (ft.life <= 0) s.floatingTexts.splice(i, 1);
      }
    }

    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const speed = 70 + Math.random() * 140;
        this.state.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          size: 4 + Math.random() * 4,
          color,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7
        });
      }
    }

    spawnRing(x, y, color) {
      this.state.particles.push({
        x,
        y,
        ring: true,
        radius: 10,
        color,
        life: 0.35,
        maxLife: 0.35
      });
    }

    addFloatingText(x, y, text, color = '#ffffff') {
      this.state.floatingTexts.push({ x, y, text, color, life: 1.25 });
    }

    showBanner(text, color = '#ffbe4d', duration = 2.0) {
      this.state.bannerText = text;
      this.state.bannerColor = color;
      this.state.bannerTimer = duration;
    }

    rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
      return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
    }
  }

  TerraceSluice.StorageManager = StorageManager;
  TerraceSluice.GameEngine = GameEngine;
})(window);
