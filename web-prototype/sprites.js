// Создано build-sprites.js из art/sprites/*/sheet.json. Не редактировать вручную.
window.SPRITES = {
  "bell_ringer": {
    "base": "../art/sprites/bell_ringer/",
    "sheet": "../art/sprites/bell_ringer/sheet.png",
    "frame_size": [
      144,
      144
    ],
    "pivot": [
      72,
      72
    ],
    "animations": {
      "idle": {
        "row": 0,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 105,
        "loop": true
      },
      "fly": {
        "row": 1,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 70,
        "loop": true
      },
      "toll": {
        "row": 2,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 85,
        "loop": false,
        "events": {
          "ring": [
            8
          ]
        }
      },
      "swing": {
        "row": 3,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 60,
        "loop": false,
        "events": {
          "hit": 8
        }
      },
      "crack": {
        "row": 4,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 80,
        "loop": false
      },
      "spawn": {
        "row": 5,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 80,
        "loop": false
      },
      "death": {
        "row": 6,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 100,
        "loop": false
      },
      "broken_idle": {
        "row": 7,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 90,
        "loop": true
      },
      "broken_fly": {
        "row": 8,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 60,
        "loop": true
      },
      "broken_toll": {
        "row": 9,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 75,
        "loop": false,
        "events": {
          "ring": [
            8,
            12
          ]
        }
      },
      "broken_swing": {
        "row": 10,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 54,
        "loop": false,
        "events": {
          "hit": 8
        }
      }
    }
  },
  "fire_reaper": {
    "base": "../art/sprites/fire_reaper/",
    "sheet": "../art/sprites/fire_reaper/sheet.png",
    "frame_size": [
      144,
      144
    ],
    "pivot": [
      72,
      72
    ],
    "animations": {
      "idle": {
        "row": 0,
        "frames": 8,
        "loop": true,
        "frame_ms": 130
      },
      "fly": {
        "row": 1,
        "frames": 8,
        "loop": true,
        "frame_ms": 90
      },
      "scythe": {
        "row": 2,
        "frames": 8,
        "loop": false,
        "frame_ms": 90
      },
      "fireball": {
        "row": 3,
        "frames": 8,
        "loop": false,
        "frame_ms": 90
      },
      "hurt": {
        "row": 4,
        "frames": 8,
        "loop": false,
        "frame_ms": 70
      },
      "idle_front": {
        "row": 5,
        "frames": 8,
        "loop": true,
        "frame_ms": 130
      },
      "idle_side": {
        "row": 6,
        "frames": 8,
        "loop": true,
        "frame_ms": 130
      },
      "idle_back": {
        "row": 7,
        "frames": 8,
        "loop": true,
        "frame_ms": 130
      },
      "idle_left": {
        "row": 8,
        "frames": 8,
        "loop": true,
        "frame_ms": 130
      },
      "spawn": {
        "row": 9,
        "frames": 8,
        "loop": false,
        "frame_ms": 120
      },
      "death": {
        "row": 10,
        "frames": 8,
        "loop": false,
        "frame_ms": 150
      },
      "flame_wave": {
        "row": 11,
        "rows": 2,
        "frames": 16,
        "frames_per_row": 8,
        "loop": false,
        "frame_ms": 90,
        "events": {
          "impact": 6,
          "wave_end": 14
        },
        "wide_sheet": "flame_wave_wide.png",
        "wide_frame_size": [
          256,
          144
        ],
        "wide_pivot": [
          72,
          72
        ]
      },
      "ignite": {
        "row": 13,
        "frames": 8,
        "loop": false,
        "frame_ms": 95
      },
      "cooldown": {
        "row": 14,
        "frames": 8,
        "loop": false,
        "frame_ms": 95
      },
      "blue_idle": {
        "row": 15,
        "frames": 8,
        "loop": true,
        "frame_ms": 130
      },
      "blue_fly": {
        "row": 16,
        "frames": 8,
        "loop": true,
        "frame_ms": 90
      },
      "blue_scythe": {
        "row": 17,
        "frames": 8,
        "loop": false,
        "frame_ms": 90
      },
      "blue_fireball": {
        "row": 18,
        "frames": 8,
        "loop": false,
        "frame_ms": 90
      },
      "blue_flame_wave": {
        "row": 19,
        "frames": 16,
        "loop": false,
        "frame_ms": 90,
        "rows": 2,
        "frames_per_row": 8,
        "events": {
          "impact": 6,
          "wave_end": 14
        },
        "wide_sheet": "blue_flame_wave_wide.png",
        "wide_frame_size": [
          256,
          144
        ],
        "wide_pivot": [
          72,
          72
        ]
      },
      "blue_hurt": {
        "row": 21,
        "frames": 8,
        "loop": false,
        "frame_ms": 70
      },
      "blue_idle_front": {
        "row": 22,
        "frames": 8,
        "loop": true,
        "frame_ms": 130
      },
      "blue_idle_side": {
        "row": 23,
        "frames": 8,
        "loop": true,
        "frame_ms": 130
      },
      "blue_idle_back": {
        "row": 24,
        "frames": 8,
        "loop": true,
        "frame_ms": 130
      },
      "blue_idle_left": {
        "row": 25,
        "frames": 8,
        "loop": true,
        "frame_ms": 130
      },
      "fireball_cast": {
        "image": "fireball_cast.png",
        "row": 0,
        "frames": 8,
        "loop": false,
        "frame_ms": 90,
        "events": {
          "release": 5
        },
        "release_offset": [
          50,
          -1
        ]
      },
      "fireball_fly": {
        "image": "fireball_projectile.png",
        "frame_size": [
          40,
          24
        ],
        "pivot": [
          30,
          12
        ],
        "row": 0,
        "col": 0,
        "frames": 2,
        "loop": true,
        "frame_ms": 80
      },
      "fireball_fade": {
        "image": "fireball_projectile.png",
        "frame_size": [
          40,
          24
        ],
        "pivot": [
          30,
          12
        ],
        "row": 0,
        "col": 2,
        "frames": 2,
        "loop": false,
        "frame_ms": 70
      },
      "blue_fireball_cast": {
        "image": "fireball_cast.png",
        "row": 1,
        "frames": 8,
        "loop": false,
        "frame_ms": 90,
        "events": {
          "release": 5
        },
        "release_offset": [
          50,
          -1
        ]
      },
      "blue_fireball_fly": {
        "image": "fireball_projectile.png",
        "frame_size": [
          40,
          24
        ],
        "pivot": [
          30,
          12
        ],
        "row": 1,
        "col": 0,
        "frames": 2,
        "loop": true,
        "frame_ms": 80
      },
      "blue_fireball_fade": {
        "image": "fireball_projectile.png",
        "frame_size": [
          40,
          24
        ],
        "pivot": [
          30,
          12
        ],
        "row": 1,
        "col": 2,
        "frames": 2,
        "loop": false,
        "frame_ms": 70
      }
    }
  },
  "moon": {
    "base": "../art/sprites/moon/",
    "sheet": "../art/sprites/moon/sheet.png",
    "frame_size": [
      144,
      144
    ],
    "pivot": [
      72,
      72
    ],
    "animations": {
      "idle": {
        "row": 0,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 102,
        "loop": true
      },
      "fly": {
        "row": 1,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 65,
        "loop": true
      },
      "cut": {
        "row": 2,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 33,
        "loop": false
      },
      "blink": {
        "row": 3,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 39,
        "loop": false
      },
      "orbit": {
        "row": 4,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 60,
        "loop": false
      },
      "eclipse": {
        "row": 5,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 65,
        "loop": false
      },
      "hurt": {
        "row": 6,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 36,
        "loop": false
      },
      "spawn": {
        "row": 7,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 62,
        "loop": false
      },
      "death": {
        "row": 8,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 72,
        "loop": false
      },
      "watch": {
        "row": 9,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 110,
        "loop": true
      }
    }
  },
  "swamp_spirit": {
    "base": "../art/sprites/swamp_spirit/",
    "sheet": "../art/sprites/swamp_spirit/sheet.png",
    "frame_size": [
      144,
      144
    ],
    "pivot": [
      72,
      72
    ],
    "animations": {
      "idle": {
        "row": 0,
        "frames": 8,
        "loop": true,
        "frame_ms": 130
      },
      "fly": {
        "row": 1,
        "frames": 8,
        "loop": true,
        "frame_ms": 90
      },
      "slash": {
        "row": 2,
        "frames": 8,
        "loop": false,
        "frame_ms": 90
      },
      "thrust": {
        "row": 3,
        "frames": 8,
        "loop": false,
        "frame_ms": 90
      },
      "hurt": {
        "row": 4,
        "frames": 8,
        "loop": false,
        "frame_ms": 70
      },
      "idle_front": {
        "row": 5,
        "frames": 8,
        "loop": true,
        "frame_ms": 130
      },
      "idle_side": {
        "row": 6,
        "frames": 8,
        "loop": true,
        "frame_ms": 130
      },
      "idle_back": {
        "row": 7,
        "frames": 8,
        "loop": true,
        "frame_ms": 130
      },
      "idle_left": {
        "row": 8,
        "frames": 8,
        "loop": true,
        "frame_ms": 130
      },
      "spawn": {
        "row": 9,
        "frames": 8,
        "loop": false,
        "frame_ms": 120
      },
      "death": {
        "row": 10,
        "frames": 8,
        "loop": false,
        "frame_ms": 150
      },
      "sword_return": {
        "row": 11,
        "rows": 2,
        "frames": 16,
        "frames_per_row": 8,
        "loop": false,
        "frame_ms": 90,
        "events": {
          "release": 4,
          "turn": 8,
          "catch": 13
        },
        "wide_sheet": "sword_return_wide.png",
        "wide_frame_size": [
          256,
          144
        ],
        "wide_pivot": [
          72,
          72
        ]
      },
      "vanish": {
        "row": 13,
        "frames": 8,
        "loop": false,
        "frame_ms": 95
      },
      "invisible": {
        "row": 14,
        "frames": 8,
        "loop": true,
        "frame_ms": 130
      },
      "reveal": {
        "row": 15,
        "frames": 8,
        "loop": false,
        "frame_ms": 95
      },
      "stealth_outline": {
        "row": 16,
        "frames": 8,
        "loop": true,
        "frame_ms": 130
      }
    }
  }
};
