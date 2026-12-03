(function (global) {
  'use strict';

  const TerraceSluice = (global.TerraceSluice = global.TerraceSluice || {});

  TerraceSluice.LEVELS = [
    // LEVEL 1 – THE FIRST TERRACE
    {
      id: 1,
      name: 'THE FIRST TERRACE',
      difficulty: 'Easy',
      lives: 3,
      description:
        'Learn movement, jumping, and magnetic pulse timing on the tranquil upper paddy terrace.',
      objective:
        'Activate all 3 pin-locks on the Terrace-Sluice Solenoid and pass through the unlocked Exit Gate.',
      mechanics: [
        'Basic movement (A/D or Arrow keys) & jumping (W/Up/Space)',
        'Stand near the Solenoid: press E to engage, then Click or E inside the GREEN pulse zone',
        'Calm water channel & stationary stone/wooden terrace platforms'
      ],
      theme: {
        style: 'morning_valley',
        seed: 1.2,
        skyTop: '#1c4d54',
        skyBottom: '#65a68e',
        hillFar: '#275c55',
        hillMid: '#377a58',
        terraceGreen: '#4b9659',
        terraceDark: '#2f6b47',
        rainIntensity: 0.35,
        lightning: false,
        waterfalls: [260, 990]
      },
      spawn: { x: 80, y: 520 },
      water: { startY: 672, riseSpeed: 0 },
      exitGate: { x: 1130, y: 274, w: 54, h: 76 },
      platforms: [
        { x: 30, y: 580, w: 260, h: 42, type: 'stone' },
        { x: 340, y: 530, w: 170, h: 22, type: 'wood' },
        { x: 560, y: 470, w: 240, h: 40, type: 'stone' },
        { x: 850, y: 410, w: 150, h: 22, type: 'wood' },
        { x: 1040, y: 350, w: 210, h: 42, type: 'stone' },
        // Climbable lower safety terrace stones (never soft-locks)
        { x: 375, y: 616, w: 120, h: 26, type: 'stone' },
        { x: 830, y: 545, w: 130, h: 26, type: 'stone' }
      ],
      solenoids: [
        {
          id: 'L1_S1',
          x: 656,
          y: 406,
          w: 48,
          h: 64,
          pinsRequired: 3,
          speed: 0.62,
          zoneCenter: 0.5,
          zoneWidth: 0.30
        }
      ],
      waterJets: [],
      obstacles: [],
      tutorials: [
        { x: 160, y: 515, text: 'Move: A / D or ◀ / ▶' },
        { x: 425, y: 475, text: 'Jump: W / ▲ / Space' },
        { x: 680, y: 274, text: 'Solenoid: Press E to arm, Click/E in GREEN zone (3 Pins)' },
        { x: 1135, y: 220, text: 'Exit Sluice Gate' }
      ]
    },

    // LEVEL 2 – REVERSING CHANNELS
    {
      id: 2,
      name: 'REVERSING CHANNELS',
      difficulty: 'Medium',
      lives: 3,
      description:
        'Operate two terrace solenoids while adapting to reversing conveyor belts triggered every third successful activation.',
      objective:
        'Activate all 6 pin-locks across both solenoids, ride the reversed conveyors, and reach the high exit sluice.',
      mechanics: [
        'Multiple solenoid mechanisms with faster pulse speeds',
        'Every 3rd successful activation reverses ALL conveyor belt directions',
        'Moderate monsoon overflow in the lower paddy channels'
      ],
      theme: {
        style: 'aqueduct_terrace',
        seed: 2.7,
        skyTop: '#163b47',
        skyBottom: '#4b8685',
        hillFar: '#1e4a4b',
        hillMid: '#2b6755',
        terraceGreen: '#3d8455',
        terraceDark: '#265842',
        rainIntensity: 0.55,
        lightning: false,
        waterfalls: [190, 620, 1080]
      },
      spawn: { x: 70, y: 500 },
      water: { startY: 648, riseSpeed: 0 },
      exitGate: { x: 1125, y: 174, w: 54, h: 76 },
      platforms: [
        { x: 30, y: 560, w: 210, h: 40, type: 'stone' },
        { x: 285, y: 530, w: 210, h: 24, type: 'conveyor', dir: 1, speed: 112 },
        { x: 540, y: 480, w: 200, h: 36, type: 'stone' },
        { x: 790, y: 425, w: 130, h: 22, type: 'wood' },
        { x: 965, y: 370, w: 190, h: 36, type: 'stone' },
        { x: 700, y: 305, w: 215, h: 24, type: 'conveyor', dir: 1, speed: 118 },
        { x: 430, y: 270, w: 210, h: 36, type: 'stone' },
        { x: 985, y: 250, w: 225, h: 38, type: 'stone' }
      ],
      solenoids: [
        {
          id: 'L2_S1',
          x: 616,
          y: 416,
          w: 48,
          h: 64,
          pinsRequired: 3,
          speed: 0.85,
          zoneCenter: 0.5,
          zoneWidth: 0.25
        },
        {
          id: 'L2_S2',
          x: 510,
          y: 206,
          w: 48,
          h: 64,
          pinsRequired: 3,
          speed: 0.92,
          zoneCenter: 0.5,
          zoneWidth: 0.24
        }
      ],
      waterJets: [],
      obstacles: [],
      tutorials: [
        { x: 390, y: 488, text: 'Conveyors reverse every 3rd activation!' }
      ]
    },

    // LEVEL 3 – MONSOON RISING
    {
      id: 3,
      name: 'MONSOON RISING',
      difficulty: 'Medium-Hard',
      lives: 3,
      description:
        'Heavy rains cause the floodwaters to rise steadily across three terrace heights. Climb fast and handle alternating pulse targets.',
      objective:
        'Activate all three ascending solenoid nodes before the rising monsoon floods the lower and middle terraces.',
      mechanics: [
        'Continuously rising monsoon water level',
        'Slippery wet mossy paddy ledges & timed phase platforms',
        'Alternating pulse target zones on each pin-lock'
      ],
      theme: {
        style: 'storm_canyon',
        seed: 4.1,
        skyTop: '#102836',
        skyBottom: '#34636b',
        hillFar: '#16393d',
        hillMid: '#215249',
        terraceGreen: '#2f704e',
        terraceDark: '#1b4739',
        rainIntensity: 0.8,
        lightning: true,
        waterfalls: [140, 490, 840, 1140]
      },
      spawn: { x: 70, y: 520 },
      water: { startY: 668, riseSpeed: 4.6, minY: 198 },
      exitGate: { x: 1140, y: 69, w: 54, h: 76 },
      platforms: [
        { x: 40, y: 580, w: 200, h: 36, type: 'stone' },
        { x: 290, y: 545, w: 220, h: 28, type: 'slippery' },
        { x: 560, y: 525, w: 200, h: 34, type: 'stone' },
        { x: 810, y: 455, w: 140, h: 22, type: 'timed', onDuration: 2.8, offDuration: 1.35, offset: 0 },
        { x: 1000, y: 390, w: 180, h: 28, type: 'wood' },
        { x: 750, y: 340, w: 190, h: 24, type: 'slippery' },
        { x: 490, y: 315, w: 200, h: 32, type: 'stone' },
        { x: 270, y: 270, w: 150, h: 22, type: 'timed', onDuration: 2.8, offDuration: 1.35, offset: 1.5 },
        { x: 50, y: 225, w: 185, h: 32, type: 'stone' },
        { x: 295, y: 180, w: 220, h: 22, type: 'conveyor', dir: 1, speed: 108 },
        { x: 575, y: 165, w: 170, h: 22, type: 'wood' },
        { x: 800, y: 155, w: 170, h: 22, type: 'slippery' },
        { x: 1020, y: 145, w: 210, h: 34, type: 'stone' }
      ],
      solenoids: [
        {
          id: 'L3_S1',
          x: 636,
          y: 461,
          w: 48,
          h: 64,
          pinsRequired: 2,
          speed: 0.96,
          zonePattern: [0.35, 0.65],
          zoneWidth: 0.22
        },
        {
          id: 'L3_S2',
          x: 566,
          y: 251,
          w: 48,
          h: 64,
          pinsRequired: 2,
          speed: 1.04,
          zonePattern: [0.65, 0.35],
          zoneWidth: 0.21
        },
        {
          id: 'L3_S3',
          x: 118,
          y: 161,
          w: 48,
          h: 64,
          pinsRequired: 2,
          speed: 1.08,
          zonePattern: [0.33, 0.67],
          zoneWidth: 0.20
        }
      ],
      waterJets: [],
      obstacles: []
    },

    // LEVEL 4 – THE MAGNETIC MAZE
    {
      id: 4,
      name: 'THE MAGNETIC MAZE',
      difficulty: 'Hard',
      lives: 3,
      description:
        'Interconnected circuit nodes must be unlocked in strict sequence (#1 → #2 → #3) amid collapsing bridges, water jets, and patrolling barriers.',
      objective:
        'Unlock Solenoid Nodes #1, #2, and #3 in order while navigating opposing conveyors and dynamic hazards.',
      mechanics: [
        'Ordered interconnected solenoids (#1 → #2 → #3)',
        'Independent conveyor systems reversing every 3rd activation',
        'Collapsing platforms, pressurized water jets & moving obstacles'
      ],
      theme: {
        style: 'relay_dusk',
        seed: 6.3,
        skyTop: '#0e2130',
        skyBottom: '#295361',
        hillFar: '#142f38',
        hillMid: '#1d4543',
        terraceGreen: '#2a5f4c',
        terraceDark: '#193d37',
        rainIntensity: 0.78,
        lightning: true,
        waterfalls: [120, 420, 770, 1170]
      },
      spawn: { x: 65, y: 515 },
      water: { startY: 655, riseSpeed: 0 },
      exitGate: { x: 648, y: 274, w: 54, h: 76 },
      platforms: [
        { x: 30, y: 575, w: 180, h: 38, type: 'stone' },
        { x: 260, y: 545, w: 120, h: 22, type: 'collapsing', collapseDelay: 0.85 },
        { x: 435, y: 515, w: 210, h: 36, type: 'stone' },
        { x: 695, y: 480, w: 195, h: 24, type: 'conveyor', dir: -1, speed: 120 },
        { x: 940, y: 445, w: 270, h: 36, type: 'stone' },
        { x: 1040, y: 365, w: 140, h: 22, type: 'moving', moveY: -115, speed: 1.55 },
        { x: 785, y: 245, w: 210, h: 34, type: 'stone' },
        { x: 525, y: 235, w: 205, h: 24, type: 'conveyor', dir: 1, speed: 120 },
        { x: 340, y: 245, w: 130, h: 22, type: 'collapsing', collapseDelay: 0.8 },
        { x: 70, y: 235, w: 210, h: 36, type: 'stone' },
        { x: 335, y: 360, w: 210, h: 24, type: 'conveyor', dir: -1, speed: 125 },
        { x: 585, y: 350, w: 180, h: 36, type: 'stone' }
      ],
      solenoids: [
        {
          id: 'L4_S1',
          x: 516,
          y: 451,
          w: 48,
          h: 64,
          pinsRequired: 3,
          order: 1,
          speed: 1.15,
          zoneCenter: 0.5,
          zoneWidth: 0.19
        },
        {
          id: 'L4_S2',
          x: 866,
          y: 181,
          w: 48,
          h: 64,
          pinsRequired: 3,
          order: 2,
          speed: 1.2,
          zonePattern: [0.38, 0.62, 0.5],
          zoneWidth: 0.19
        },
        {
          id: 'L4_S3',
          x: 146,
          y: 171,
          w: 48,
          h: 64,
          pinsRequired: 3,
          order: 3,
          speed: 1.25,
          zonePattern: [0.5, 0.35, 0.65],
          zoneWidth: 0.18
        }
      ],
      waterJets: [
        { x: 965, y: 445, w: 24, height: 110, period: 3.5, activeDuration: 1.0, offset: 0.4 },
        { x: 595, y: 350, w: 22, height: 95, period: 3.6, activeDuration: 0.9, offset: 1.8 }
      ],
      obstacles: [
        { x: 535, y: 185, w: 34, h: 32, moveX: 155, speed: 1.7 }
      ]
    },

    // LEVEL 5 – THE GRAND MONSOON SLUICE
    {
      id: 5,
      name: 'THE GRAND MONSOON SLUICE',
      difficulty: 'Very Hard · Final',
      lives: 3,
      description:
        'The storm peaks! Conquer all four terrace solenoids and the 4-step Master Sluice Lock while surging floodwaters threaten the valley.',
      objective:
        'Activate all 4 terrace nodes, unlock the Master Sluice Lock, and reach the Grand Exit Gate.',
      mechanics: [
        '5 interconnected nodes including the 4-step Master Sluice Lock',
        'Rising monsoon water + periodic high-tide water surges',
        'Fast alternating pulses, reversing conveyors, collapsing bridges, jets & barriers'
      ],
      theme: {
        style: 'grand_dam',
        seed: 9.4,
        skyTop: '#081521',
        skyBottom: '#1f4454',
        hillFar: '#0f252e',
        hillMid: '#153839',
        terraceGreen: '#205246',
        terraceDark: '#12302d',
        rainIntensity: 1.0,
        lightning: true,
        waterfalls: [95, 340, 640, 910, 1200]
      },
      spawn: { x: 60, y: 530 },
      water: { startY: 672, riseSpeed: 3.4, minY: 228, surgeAmp: 36, surgePeriod: 9.5 },
      exitGate: { x: 1140, y: 64, w: 58, h: 76 },
      platforms: [
        { x: 30, y: 590, w: 170, h: 36, type: 'stone' },
        { x: 245, y: 570, w: 185, h: 24, type: 'conveyor', dir: 1, speed: 125 },
        { x: 475, y: 545, w: 170, h: 34, type: 'stone' },
        { x: 695, y: 515, w: 155, h: 24, type: 'slippery' },
        { x: 905, y: 485, w: 175, h: 34, type: 'stone' },
        { x: 1110, y: 420, w: 130, h: 22, type: 'moving', moveY: -105, speed: 1.75 },
        { x: 910, y: 315, w: 135, h: 22, type: 'collapsing', collapseDelay: 0.72 },
        { x: 675, y: 305, w: 180, h: 34, type: 'stone' },
        { x: 420, y: 295, w: 205, h: 24, type: 'conveyor', dir: -1, speed: 130 },
        { x: 180, y: 280, w: 185, h: 34, type: 'stone' },
        { x: 45, y: 215, w: 115, h: 22, type: 'timed', onDuration: 2.5, offDuration: 1.2, offset: 0 },
        { x: 205, y: 165, w: 155, h: 24, type: 'slippery' },
        { x: 425, y: 150, w: 250, h: 36, type: 'stone' },
        { x: 725, y: 155, w: 120, h: 22, type: 'collapsing', collapseDelay: 0.75 },
        { x: 885, y: 148, w: 145, h: 24, type: 'conveyor', dir: 1, speed: 130 },
        { x: 1065, y: 140, w: 185, h: 38, type: 'stone' }
      ],
      solenoids: [
        {
          id: 'L5_S1',
          x: 536,
          y: 481,
          w: 48,
          h: 64,
          pinsRequired: 2,
          speed: 1.25,
          zonePattern: [0.35, 0.65],
          zoneWidth: 0.18
        },
        {
          id: 'L5_S2',
          x: 968,
          y: 421,
          w: 48,
          h: 64,
          pinsRequired: 2,
          speed: 1.3,
          zonePattern: [0.65, 0.35],
          zoneWidth: 0.18
        },
        {
          id: 'L5_S3',
          x: 740,
          y: 241,
          w: 48,
          h: 64,
          pinsRequired: 2,
          speed: 1.32,
          zonePattern: [0.5, 0.32],
          zoneWidth: 0.17
        },
        {
          id: 'L5_S4',
          x: 248,
          y: 216,
          w: 48,
          h: 64,
          pinsRequired: 2,
          speed: 1.35,
          zonePattern: [0.68, 0.32],
          zoneWidth: 0.17
        },
        {
          id: 'L5_MASTER',
          x: 526,
          y: 86,
          w: 48,
          h: 64,
          pinsRequired: 4,
          isMaster: true,
          speed: 1.42,
          zonePattern: [0.5, 0.32, 0.68, 0.5],
          zoneWidth: 0.16
        }
      ],
      waterJets: [
        { x: 615, y: 545, w: 22, height: 100, period: 3.3, activeDuration: 0.95, offset: 0.4 },
        { x: 825, y: 305, w: 22, height: 100, period: 3.2, activeDuration: 0.95, offset: 1.7 }
      ],
      obstacles: [
        { x: 430, y: 242, w: 34, h: 32, moveX: 155, speed: 1.9 }
      ]
    }
  ];
})(window);
