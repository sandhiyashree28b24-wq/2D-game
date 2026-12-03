(function (global) {
  'use strict';

  const TerraceSluice = (global.TerraceSluice = global.TerraceSluice || {});

  const WIDTH = 1280;
  const HEIGHT = 720;

  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const radius = Math.min(r || 0, w / 2, h / 2);
      this.beginPath();
      this.moveTo(x + radius, y);
      this.arcTo(x + w, y, x + w, y + h, radius);
      this.arcTo(x + w, y + h, x, y + h, radius);
      this.arcTo(x, y + h, x, y, radius);
      this.arcTo(x, y, x + w, y, radius);
      this.closePath();
      return this;
    };
  }

  class GameRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.rain = [];
      for (let i = 0; i < 150; i++) {
        this.rain.push({
          x: Math.random() * WIDTH,
          y: Math.random() * HEIGHT,
          len: 10 + Math.random() * 14,
          speed: 480 + Math.random() * 280
        });
      }
    }

    render(state, dt) {
      const ctx = this.ctx;
      if (!ctx || !state || !state.level) return;

      ctx.save();
      ctx.imageSmoothingEnabled = false;

      if (state.shakeTime > 0) {
        const mag = state.shakeIntensity * (state.shakeTime / 0.35);
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      this.drawBackground(ctx, state);
      this.drawConduits(ctx, state);
      this.drawTutorials(ctx, state);
      this.drawPlatforms(ctx, state);
      this.drawWaterJets(ctx, state);
      this.drawObstacles(ctx, state);
      this.drawExitGate(ctx, state);
      this.drawSolenoids(ctx, state);
      this.drawPlayer(ctx, state);
      this.drawWaterPlane(ctx, state);
      this.drawParticles(ctx, state);
      this.drawRainAndLightning(ctx, state, dt);
      this.drawFloatingTexts(ctx, state);
      this.drawInWorldBanner(ctx, state);

      ctx.restore();
    }

    drawBackground(ctx, state) {
      const theme = state.level.theme;
      const t = state.elapsed;
      const style = theme.style || 'morning_valley';

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      sky.addColorStop(0, theme.skyTop);
      sky.addColorStop(1, theme.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Unique sky & distant landmarks per level
      if (style === 'morning_valley') {
        // Misty morning sun glow behind clouds
        const sun = ctx.createRadialGradient(980, 120, 12, 980, 120, 180);
        sun.addColorStop(0, 'rgba(255, 240, 185, 0.55)');
        sun.addColorStop(1, 'rgba(255, 240, 185, 0)');
        ctx.fillStyle = sun;
        ctx.fillRect(780, 0, 420, 320);
      } else if (style === 'storm_canyon' || style === 'grand_dam') {
        // Heavy monsoon cloud banks
        ctx.fillStyle = style === 'grand_dam' ? 'rgba(6, 15, 24, 0.6)' : 'rgba(11, 29, 39, 0.45)';
        for (let cx = 0; cx < WIDTH + 120; cx += 150) {
          const drift = ((t * 14 + cx) % (WIDTH + 200)) - 100;
          ctx.beginPath();
          ctx.arc(drift, 58 + (cx % 3) * 14, 72, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Distant misty mountains
      ctx.fillStyle = theme.hillFar;
      ctx.beginPath();
      ctx.moveTo(0, 340);
      for (let x = 0; x <= WIDTH; x += 80) {
        const amp = style === 'storm_canyon' ? 75 : 46;
        const h = 235 + Math.sin(x * 0.005 + theme.seed) * amp + Math.cos(x * 0.012) * 20;
        ctx.lineTo(x, h);
      }
      ctx.lineTo(WIDTH, HEIGHT);
      ctx.lineTo(0, HEIGHT);
      ctx.closePath();
      ctx.fill();

      // Style-specific mid-ground structures
      if (style === 'morning_valley') {
        // Distant farmer bamboo stilt shelter
        ctx.fillStyle = '#254a42';
        ctx.fillRect(150, 260, 44, 24);
        ctx.beginPath();
        ctx.moveTo(140, 260);
        ctx.lineTo(172, 238);
        ctx.lineTo(204, 260);
        ctx.closePath();
        ctx.fill();
      } else if (style === 'aqueduct_terrace') {
        // Stone irrigation aqueduct arches + spinning waterwheel
        ctx.fillStyle = 'rgba(26, 62, 61, 0.72)';
        ctx.fillRect(0, 275, WIDTH, 14);
        for (let ax = 40; ax < WIDTH; ax += 110) {
          ctx.fillRect(ax, 289, 18, 120);
        }
        ctx.save();
        ctx.translate(410, 355);
        ctx.rotate(t * 0.9);
        ctx.strokeStyle = 'rgba(130, 195, 165, 0.42)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 42, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath();
          ctx.moveTo(-42, 0);
          ctx.lineTo(42, 0);
          ctx.stroke();
        }
        ctx.restore();
      } else if (style === 'relay_dusk') {
        // Magnetic relay pylons in the valley
        ctx.strokeStyle = 'rgba(62, 231, 255, 0.22)';
        ctx.lineWidth = 2;
        [240, 660, 1050].forEach((px) => {
          ctx.fillStyle = '#15323b';
          ctx.fillRect(px - 8, 210, 16, 170);
          ctx.fillRect(px - 22, 224, 44, 6);
          ctx.fillStyle = 'rgba(62, 231, 255, 0.55)';
          ctx.fillRect(px - 3, 204, 6, 6);
        });
      } else if (style === 'grand_dam') {
        // Towering dam buttresses & amber warning lights
        ctx.fillStyle = 'rgba(13, 30, 38, 0.75)';
        ctx.fillRect(0, 210, WIDTH, 44);
        [160, 450, 760, 1080].forEach((bx) => {
          ctx.fillRect(bx, 210, 36, 420);
          ctx.fillStyle = Math.sin(t * 5 + bx) > 0 ? 'rgba(255, 160, 64, 0.7)' : 'rgba(120, 45, 25, 0.5)';
          ctx.fillRect(bx + 12, 218, 12, 8);
          ctx.fillStyle = 'rgba(13, 30, 38, 0.75)';
        });
      }

      // Layered stepped hillside rice terraces (pixel-stepped silhouettes)
      const layers = [
        { y: 315, color: theme.hillMid, water: 'rgba(110, 210, 220, 0.22)' },
        { y: 410, color: theme.terraceGreen, water: 'rgba(110, 210, 220, 0.28)' },
        { y: 520, color: theme.terraceDark, water: 'rgba(90, 185, 200, 0.25)' }
      ];

      layers.forEach((layer, idx) => {
        ctx.fillStyle = layer.color;
        ctx.beginPath();
        ctx.moveTo(0, HEIGHT);
        for (let x = 0; x <= WIDTH; x += 64) {
          const stepY = layer.y + Math.floor(Math.sin(x * 0.007 + idx * 1.9 + theme.seed) * 2) * 14;
          ctx.lineTo(x, stepY);
          ctx.lineTo(x + 64, stepY);
        }
        ctx.lineTo(WIDTH, HEIGHT);
        ctx.closePath();
        ctx.fill();

        // Mud-brick retaining ridge + flooded paddy shimmer + swaying rice shoots
        for (let x = 0; x < WIDTH; x += 64) {
          const stepY = layer.y + Math.floor(Math.sin(x * 0.007 + idx * 1.9 + theme.seed) * 2) * 14;
          ctx.fillStyle = 'rgba(72, 49, 32, 0.55)';
          ctx.fillRect(x, stepY, 64, 8);
          ctx.fillStyle = layer.water;
          ctx.fillRect(x + 2, stepY - 4, 60, 4);

          if (idx > 0 && (x / 64 + idx) % 2 === 0) {
            ctx.fillStyle = 'rgba(145, 219, 102, 0.35)';
            const sway = Math.round(Math.sin(t * 2.4 + x * 0.05) * 2);
            for (let rx = x + 10; rx < x + 54; rx += 12) {
              ctx.fillRect(rx + sway, stepY - 12, 2, 8);
            }
          }
        }
      });

      // Background cascading monsoon waterfalls
      const falls = theme.waterfalls || [220, 960];
      falls.forEach((fx, idx) => {
        const fw = 26 + (idx % 2) * 10;
        ctx.fillStyle = 'rgba(130, 232, 255, 0.22)';
        ctx.fillRect(fx, 250, fw, HEIGHT - 250);

        ctx.fillStyle = 'rgba(225, 252, 255, 0.45)';
        for (let s = 0; s < 10; s++) {
          const sy = 250 + ((t * 190 + s * 52 + idx * 33) % (HEIGHT - 250));
          ctx.fillRect(fx + 4 + (s % 3) * 7, sy, 4, 20);
        }
      });
    }

    drawConduits(ctx, state) {
      const gate = state.level.exitGate;
      const gx = gate.x + gate.w / 2;
      const gy = gate.y + gate.h / 2;

      state.solenoids.forEach((sol) => {
        const sx = sol.x + sol.w / 2;
        const sy = sol.y + sol.h / 2;
        const done = sol.pinsDone >= sol.pinsRequired;

        ctx.save();
        ctx.strokeStyle = done ? 'rgba(62, 231, 255, 0.65)' : 'rgba(42, 92, 99, 0.5)';
        ctx.lineWidth = done ? 4 : 3;
        ctx.setLineDash(done ? [] : [8, 8]);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, sy + 24);
        ctx.lineTo(gx, sy + 24);
        ctx.lineTo(gx, gy);
        ctx.stroke();
        ctx.restore();
      });
    }

    drawTutorials(ctx, state) {
      if (!state.level.tutorials) return;
      state.level.tutorials.forEach((tut) => {
        ctx.save();
        const padX = 12;
        ctx.font = 'bold 13px "Segoe UI", sans-serif';
        const metrics = ctx.measureText(tut.text);
        const w = metrics.width + padX * 2;
        const h = 30;
        const bx = tut.x - w / 2;
        const by = tut.y - h / 2;

        ctx.fillStyle = '#3f2918';
        ctx.fillRect(tut.x - 3, by + h, 6, 18);

        ctx.fillStyle = 'rgba(14, 34, 38, 0.9)';
        ctx.strokeStyle = '#d8a657';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(bx, by, w, h, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f5f8ee';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tut.text, tut.x, tut.y);
        ctx.restore();
      });
    }

    drawPlatforms(ctx, state) {
      const t = state.elapsed;

      state.platforms.forEach((p) => {
        if (p.type === 'collapsing' && p.collapsed) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 190, 77, 0.4)';
          ctx.setLineDash([6, 6]);
          ctx.lineWidth = 2;
          ctx.strokeRect(p.x, p.y, p.w, p.h);
          ctx.restore();
          return;
        }

        if (p.type === 'timed' && !p.active) {
          ctx.save();
          ctx.fillStyle = 'rgba(62, 231, 255, 0.1)';
          ctx.strokeStyle = 'rgba(62, 231, 255, 0.35)';
          ctx.setLineDash([5, 5]);
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.strokeRect(p.x, p.y, p.w, p.h);
          ctx.restore();
          return;
        }

        let drawX = p.x;
        let drawY = p.y;
        if (p.type === 'collapsing' && p.shaking) {
          drawX += Math.sin(t * 55) * 3;
        }

        if (p.type === 'conveyor') {
          this.drawConveyor(ctx, p, drawX, drawY, t);
        } else if (p.type === 'wood') {
          ctx.fillStyle = '#784c27';
          ctx.fillRect(drawX, drawY, p.w, p.h);
          ctx.fillStyle = '#b47b3e';
          ctx.fillRect(drawX, drawY, p.w, 6);
          ctx.fillStyle = '#4e3017';
          for (let px = drawX + 12; px < drawX + p.w - 6; px += 22) {
            ctx.fillRect(px, drawY, 3, p.h);
          }
        } else if (p.type === 'slippery') {
          ctx.fillStyle = '#425d42';
          ctx.fillRect(drawX, drawY, p.w, p.h);
          ctx.fillStyle = '#76d8c9';
          ctx.fillRect(drawX, drawY, p.w, 6);
          ctx.fillStyle = 'rgba(220, 255, 255, 0.65)';
          for (let sx = drawX + 8; sx < drawX + p.w - 14; sx += 28) {
            ctx.fillRect(sx + ((t * 25) % 10), drawY + 2, 10, 2);
          }
        } else if (p.type === 'collapsing') {
          ctx.fillStyle = p.shaking ? '#b85038' : '#8f603a';
          ctx.fillRect(drawX, drawY, p.w, p.h);
          ctx.fillStyle = p.shaking ? '#ff9d5c' : '#d8a657';
          ctx.fillRect(drawX, drawY, p.w, 5);
          ctx.strokeStyle = '#361e12';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(drawX + p.w * 0.3, drawY + 2);
          ctx.lineTo(drawX + p.w * 0.38, drawY + p.h - 2);
          ctx.moveTo(drawX + p.w * 0.7, drawY + 2);
          ctx.lineTo(drawX + p.w * 0.64, drawY + p.h - 2);
          ctx.stroke();
        } else if (p.type === 'moving') {
          ctx.save();
          ctx.strokeStyle = 'rgba(62, 231, 255, 0.25)';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(p.baseX + p.w / 2, p.baseY + p.h / 2);
          ctx.lineTo(p.baseX + (p.moveX || 0) + p.w / 2, p.baseY + (p.moveY || 0) + p.h / 2);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = '#25535c';
          ctx.fillRect(drawX, drawY, p.w, p.h);
          ctx.fillStyle = '#4be5d2';
          ctx.fillRect(drawX, drawY, p.w, 5);
          ctx.fillStyle = '#143339';
          ctx.fillRect(drawX + 6, drawY + 8, p.w - 12, p.h - 12);
        } else if (p.type === 'timed') {
          ctx.fillStyle = '#286e5c';
          ctx.fillRect(drawX, drawY, p.w, p.h);
          ctx.fillStyle = '#79f2b8';
          ctx.fillRect(drawX, drawY, p.w, 5);
          const ratio = Math.max(0, p.phaseRemainingRatio || 0);
          ctx.fillStyle = ratio < 0.28 ? '#ff6961' : '#3ee7ff';
          ctx.fillRect(drawX + 4, drawY + p.h - 5, (p.w - 8) * ratio, 3);
        } else {
          ctx.fillStyle = '#5c4938';
          ctx.fillRect(drawX, drawY, p.w, p.h);
          ctx.fillStyle = '#423326';
          for (let bx = drawX; bx < drawX + p.w; bx += 24) {
            ctx.fillRect(bx, drawY + 7, 2, p.h - 7);
          }
          ctx.fillStyle = '#6ec953';
          ctx.fillRect(drawX, drawY, p.w, 7);
          ctx.fillStyle = '#97eb6f';
          ctx.fillRect(drawX, drawY, p.w, 3);
        }
      });
    }

    drawConveyor(ctx, p, x, y, t) {
      const dir = p.dir;
      const isRight = dir > 0;
      const accent = isRight ? '#3ee7ff' : '#ffbe4d';

      ctx.fillStyle = '#1b2b34';
      ctx.fillRect(x, y, p.w, p.h);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, p.w - 2, p.h - 2);

      ctx.fillStyle = '#5b727d';
      ctx.beginPath();
      ctx.arc(x + 9, y + p.h / 2, 6, 0, Math.PI * 2);
      ctx.arc(x + p.w - 9, y + p.h / 2, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 4, y + 2, p.w - 8, p.h - 4);
      ctx.clip();

      const spacing = 22;
      const offset = ((t * 65 * dir) % spacing + spacing) % spacing;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;

      for (let cx = x - spacing + offset; cx < x + p.w + spacing; cx += spacing) {
        const midY = y + p.h / 2;
        ctx.beginPath();
        if (isRight) {
          ctx.moveTo(cx - 4, midY - 5);
          ctx.lineTo(cx + 3, midY);
          ctx.lineTo(cx - 4, midY + 5);
        } else {
          ctx.moveTo(cx + 4, midY - 5);
          ctx.lineTo(cx - 3, midY);
          ctx.lineTo(cx + 4, midY + 5);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    drawWaterJets(ctx, state) {
      if (!state.waterJets) return;
      state.waterJets.forEach((jet) => {
        ctx.fillStyle = '#5c4938';
        ctx.fillRect(jet.x - 4, jet.y - 6, jet.w + 8, 12);
        ctx.fillStyle = '#d8a657';
        ctx.fillRect(jet.x, jet.y - 10, jet.w, 6);

        if (jet.state === 'warn') {
          ctx.fillStyle = 'rgba(130, 240, 255, 0.78)';
          for (let i = 0; i < 4; i++) {
            const by = jet.y - 14 - ((state.elapsed * 90 + i * 12) % 24);
            ctx.beginPath();
            ctx.arc(jet.x + jet.w / 2 + Math.sin(i * 2 + state.elapsed * 10) * 6, by, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (jet.state === 'active') {
          const topY = jet.y - jet.height;
          const grad = ctx.createLinearGradient(0, topY, 0, jet.y);
          grad.addColorStop(0, 'rgba(210, 252, 255, 0.95)');
          grad.addColorStop(1, 'rgba(42, 185, 235, 0.85)');
          ctx.fillStyle = grad;
          ctx.fillRect(jet.x + 2, topY, jet.w - 4, jet.height);

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(jet.x + jet.w / 2, topY, jet.w * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    drawObstacles(ctx, state) {
      if (!state.obstacles) return;
      state.obstacles.forEach((obs) => {
        ctx.fillStyle = '#732929';
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.strokeStyle = '#ffbe4d';
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);

        ctx.fillStyle = '#ffbe4d';
        for (let sx = obs.x + 4; sx < obs.x + obs.w - 6; sx += 14) {
          ctx.fillRect(sx, obs.y + 4, 6, obs.h - 8);
        }
      });
    }

    drawExitGate(ctx, state) {
      const gate = state.level.exitGate;
      const unlocked = state.gateUnlocked;

      ctx.save();
      ctx.fillStyle = '#3f352c';
      ctx.fillRect(gate.x - 8, gate.y - 10, gate.w + 16, gate.h + 10);

      ctx.fillStyle = unlocked ? '#154d42' : '#181e24';
      ctx.fillRect(gate.x, gate.y, gate.w, gate.h);

      if (unlocked) {
        const pulse = 0.65 + Math.sin(state.elapsed * 5) * 0.25;
        ctx.fillStyle = `rgba(92, 245, 165, ${pulse})`;
        ctx.fillRect(gate.x + 4, gate.y + 4, gate.w - 8, gate.h - 4);
        // Raised sluice shutter beam
        ctx.fillStyle = '#8b9aa3';
        ctx.fillRect(gate.x + 2, gate.y + 2, gate.w - 4, 8);
      } else {
        ctx.fillStyle = '#5c6b73';
        for (let bx = gate.x + 6; bx < gate.x + gate.w - 4; bx += 10) {
          ctx.fillRect(bx, gate.y + 4, 4, gate.h - 4);
        }
        ctx.fillStyle = '#8b9aa3';
        ctx.fillRect(gate.x + 2, gate.y + gate.h * 0.45, gate.w - 4, 5);
      }

      ctx.fillStyle = unlocked ? '#62ff9d' : '#ff5b5b';
      ctx.beginPath();
      ctx.arc(gate.x + gate.w / 2, gate.y - 14, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = unlocked ? '#9effbc' : '#ff9f9f';
      ctx.fillText(unlocked ? 'EXIT OPEN' : 'SLUICE LOCKED', gate.x + gate.w / 2, gate.y - 25);
      ctx.restore();
    }

    drawSolenoids(ctx, state) {
      const t = state.elapsed;

      state.solenoids.forEach((sol) => {
        const isDone = sol.pinsDone >= sol.pinsRequired;
        const isLockedByOrder = sol.order && sol.order > state.currentOrder;
        const isLockedByMaster = sol.isMaster && !state.solenoids.filter((n) => !n.isMaster).every((n) => n.pinsDone >= n.pinsRequired);
        const isLocked = isLockedByOrder || isLockedByMaster;
        const isNearby = state.activeSolenoid && state.activeSolenoid.id === sol.id;
        const isCooldown = sol.cooldown > 0;

        ctx.fillStyle = '#2b3a42';
        ctx.fillRect(sol.x, sol.y + sol.h - 14, sol.w, 14);

        ctx.fillStyle = isDone ? '#1c4d49' : '#1e2c33';
        ctx.strokeStyle = isDone
          ? '#64ff9e'
          : isCooldown
          ? '#ff5b5b'
          : isNearby
          ? '#3ee7ff'
          : '#5a7f87';
        ctx.lineWidth = isNearby ? 3 : 2;
        ctx.fillRect(sol.x + 4, sol.y + 10, sol.w - 8, sol.h - 24);
        ctx.strokeRect(sol.x + 4, sol.y + 10, sol.w - 8, sol.h - 24);

        const coilColor = isDone
          ? '#4be89b'
          : isCooldown
          ? '#ff6b5c'
          : isLocked
          ? '#6c7a82'
          : '#e88b38';
        ctx.fillStyle = coilColor;
        for (let cy = sol.y + 16; cy < sol.y + sol.h - 18; cy += 7) {
          ctx.fillRect(sol.x + 8, cy, sol.w - 16, 4);
        }

        const needleVal = TerraceSluice.getNeedlePosition(sol.phase);
        const plungerOffset = isDone ? 6 : isLocked ? 0 : Math.round((needleVal - 0.5) * 12);
        ctx.fillStyle = '#d4e9ee';
        ctx.fillRect(sol.x + sol.w / 2 - 4, sol.y - 4 + plungerOffset, 8, 16);
        ctx.fillStyle = isDone ? '#64ff9e' : '#3ee7ff';
        ctx.fillRect(sol.x + sol.w / 2 - 7, sol.y - 8 + plungerOffset, 14, 6);

        const pinGap = 13;
        const startPinX = sol.x + sol.w / 2 - ((sol.pinsRequired - 1) * pinGap) / 2;
        for (let i = 0; i < sol.pinsRequired; i++) {
          const locked = i < sol.pinsDone;
          ctx.fillStyle = locked ? '#64ff9e' : '#122026';
          ctx.strokeStyle = locked ? '#bfffd6' : '#53737a';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(startPinX + i * pinGap, sol.y + sol.h - 7, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        ctx.font = 'bold 11px "Consolas", monospace';
        ctx.textAlign = 'center';
        if (sol.isMaster) {
          ctx.fillStyle = isLockedByMaster ? '#ff7c7c' : '#ffbe4d';
          ctx.fillText(isLockedByMaster ? '🔒 MASTER LOCK' : 'MASTER LOCK', sol.x + sol.w / 2, sol.y - 16);
        } else if (sol.order) {
          ctx.fillStyle = isDone ? '#64ff9e' : isLockedByOrder ? '#ff7c7c' : '#3ee7ff';
          ctx.fillText(isLockedByOrder ? `🔒 #${sol.order}` : `NODE #${sol.order}`, sol.x + sol.w / 2, sol.y - 15);
        }

        if (isNearby && !isDone && !isLocked) {
          const barW = 104;
          const barH = 12;
          const bx = sol.x + sol.w / 2 - barW / 2;
          const by = sol.y - 44;

          ctx.fillStyle = 'rgba(8, 22, 26, 0.94)';
          ctx.strokeStyle = isCooldown ? '#ff5b5b' : sol.engaged ? '#3ee7ff' : '#d8a657';
          ctx.lineWidth = 2;
          ctx.fillRect(bx, by, barW, barH);
          ctx.strokeRect(bx, by, barW, barH);

          const zoneStart = sol.zoneCenter - sol.zoneWidth / 2;
          ctx.fillStyle = sol.engaged ? 'rgba(100, 255, 158, 0.62)' : 'rgba(100, 255, 158, 0.35)';
          ctx.fillRect(bx + zoneStart * barW, by + 1, sol.zoneWidth * barW, barH - 2);

          const nx = bx + needleVal * barW;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(nx - 2, by - 2, 4, barH + 4);

          ctx.font = 'bold 11px "Segoe UI", sans-serif';
          ctx.fillStyle = isCooldown ? '#ff8888' : sol.engaged ? '#ffffff' : '#ffbe4d';
          const label = isCooldown
            ? 'COOLDOWN...'
            : sol.engaged
            ? '[E / CLICK] PULSE!'
            : '[E] ARM · CLICK PULSE';
          ctx.fillText(label, sol.x + sol.w / 2, by - 7);
        } else if (isNearby && isLocked) {
          ctx.font = 'bold 11px "Segoe UI", sans-serif';
          ctx.fillStyle = '#ff8a8a';
          const lockMsg = isLockedByMaster
            ? 'UNLOCK ALL 4 NODES FIRST'
            : `UNLOCK NODE #${state.currentOrder} FIRST`;
          ctx.fillText(lockMsg, sol.x + sol.w / 2, sol.y - 30);
        }

        if (!isDone && !isLocked && !isCooldown) {
          const halo = 18 + Math.sin(t * 4) * 3;
          ctx.strokeStyle = 'rgba(62, 231, 255, 0.28)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(sol.x + sol.w / 2, sol.y + sol.h / 2, halo, 0, Math.PI * 2);
          ctx.stroke();
        }
      });
    }

    drawPlayer(ctx, state) {
      const p = state.player;
      if (p.invuln > 0 && Math.floor(state.elapsed * 16) % 2 === 0) return;

      ctx.save();
      const cx = p.x + p.w / 2;
      const bottomY = p.y + p.h;
      ctx.translate(cx, bottomY);
      ctx.scale(p.facing, 1);

      const stretchY = p.onGround ? 1 : p.vy < 0 ? 1.08 : 0.94;
      const stretchX = 1 / stretchY;
      ctx.scale(stretchX, stretchY);

      const walkSwing = p.onGround && Math.abs(p.vx) > 20 ? Math.sin(state.elapsed * 18) * 5 : 0;
      ctx.fillStyle = '#2b2019';
      ctx.fillRect(-8 + walkSwing, -9, 6, 9);
      ctx.fillRect(2 - walkSwing, -9, 6, 9);

      ctx.fillStyle = '#f2b724';
      ctx.fillRect(-10, -28, 20, 20);
      ctx.fillStyle = '#ffd95c';
      ctx.fillRect(-10, -28, 20, 5);

      ctx.fillStyle = p.pulseFlash > 0 ? '#7df9ff' : '#3ee7ff';
      ctx.fillRect(8, -22, 8, 5);
      if (p.pulseFlash > 0) {
        ctx.fillStyle = 'rgba(62, 231, 255, 0.65)';
        ctx.beginPath();
        ctx.arc(16, -20, 9, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#f4c79c';
      ctx.fillRect(-7, -38, 14, 11);
      ctx.fillStyle = '#1b1d21';
      ctx.fillRect(2, -35, 3, 3);

      ctx.fillStyle = '#d9a452';
      ctx.beginPath();
      ctx.moveTo(-15, -36);
      ctx.lineTo(0, -47);
      ctx.lineTo(15, -36);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#734b20';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.restore();
    }

    drawWaterPlane(ctx, state) {
      const waterY = state.waterY;
      if (waterY >= HEIGHT) return;

      const t = state.elapsed;
      ctx.save();

      ctx.beginPath();
      ctx.moveTo(0, HEIGHT);
      ctx.lineTo(0, waterY);
      for (let x = 0; x <= WIDTH; x += 24) {
        const wave = Math.sin(x * 0.03 + t * 4.2) * 3.5 + Math.cos(x * 0.055 - t * 2.7) * 2;
        ctx.lineTo(x, waterY + wave);
      }
      ctx.lineTo(WIDTH, HEIGHT);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, waterY, 0, HEIGHT);
      grad.addColorStop(0, state.waterDanger ? 'rgba(42, 175, 224, 0.68)' : 'rgba(26, 148, 189, 0.62)');
      grad.addColorStop(1, 'rgba(9, 55, 77, 0.88)');
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = state.waterDanger ? '#ffcf70' : '#96f2ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= WIDTH; x += 24) {
        const wave = Math.sin(x * 0.03 + t * 4.2) * 3.5 + Math.cos(x * 0.055 - t * 2.7) * 2;
        if (x === 0) ctx.moveTo(x, waterY + wave);
        else ctx.lineTo(x, waterY + wave);
      }
      ctx.stroke();

      // Surface raindrop ripples
      if (state.ripples) {
        state.ripples.forEach((rp) => {
          ctx.globalAlpha = Math.max(0, rp.life / rp.maxLife) * 0.7;
          ctx.strokeStyle = '#d4fbff';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(rp.x, waterY + 3, rp.rx, 2.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        });
      }
      ctx.restore();
    }

    drawParticles(ctx, state) {
      state.particles.forEach((pt) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        if (pt.ring) {
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = 3;
          const r = pt.radius + (1 - pt.life / pt.maxLife) * 42;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = pt.color;
          ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
        }
        ctx.restore();
      });
    }

    drawRainAndLightning(ctx, state, dt) {
      const intensity = state.level.theme.rainIntensity || 0.6;
      const count = Math.floor(this.rain.length * intensity);

      ctx.save();
      ctx.strokeStyle = 'rgba(185, 236, 255, 0.34)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const r = this.rain[i];
        r.x -= r.speed * 0.16 * dt;
        r.y += r.speed * dt;
        if (r.y > HEIGHT) {
          r.y = -20;
          r.x = Math.random() * (WIDTH + 140);
        }
        if (r.x < -30) r.x += WIDTH + 60;
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - 4, r.y + r.len);
      }
      ctx.stroke();

      if (state.lightningFlash > 0) {
        ctx.fillStyle = `rgba(220, 245, 255, ${state.lightningFlash * 0.25})`;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }
      ctx.restore();
    }

    drawFloatingTexts(ctx, state) {
      state.floatingTexts.forEach((ft) => {
        ctx.save();
        ctx.globalAlpha = Math.min(1, ft.life / 0.4);
        ctx.font = 'bold 15px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#071417';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      });
    }

    drawInWorldBanner(ctx, state) {
      if (state.bannerTimer <= 0 || !state.bannerText) return;
      ctx.save();
      const alpha = Math.min(1, state.bannerTimer * 1.4);
      ctx.globalAlpha = alpha;
      ctx.font = '900 22px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';

      const w = ctx.measureText(state.bannerText).width + 44;
      ctx.fillStyle = 'rgba(11, 28, 33, 0.88)';
      ctx.strokeStyle = state.bannerColor || '#ffbe4d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(WIDTH / 2 - w / 2, 74, w, 40, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = state.bannerColor || '#ffbe4d';
      ctx.fillText(state.bannerText, WIDTH / 2, 101);
      ctx.restore();
    }
  }

  TerraceSluice.GameRenderer = GameRenderer;
})(window);
