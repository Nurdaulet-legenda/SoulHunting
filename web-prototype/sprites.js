// Создано build-sprites.js из art/sprites128/*/sheet.json. Не редактировать вручную.
window.SPRITES = {
  "alchemist": {
    "base": "../art/sprites128/alchemist/",
    "sheet": "../art/sprites128/alchemist/sheet.png",
    "frame_size": [
      128,
      128
    ],
    "pivot": [
      64,
      64
    ],
    "columns": 8,
    "animations": {
      "idle": {
        "row": 0,
        "rows": 2,
        "frames": 16,
        "frames_per_row": 8,
        "frame_ms": 115,
        "loop": true
      },
      "run": {
        "row": 2,
        "rows": 1,
        "frames": 8,
        "frames_per_row": 8,
        "frame_ms": 85,
        "loop": true
      },
      "inspect": {
        "row": 3,
        "rows": 2,
        "frames": 16,
        "frames_per_row": 8,
        "frame_ms": 110,
        "loop": false
      },
      "throw": {
        "row": 5,
        "rows": 2,
        "frames": 16,
        "frames_per_row": 8,
        "frame_ms": 65,
        "loop": false,
        "events": {
          "release": 7
        }
      },
      "spray": {
        "row": 7,
        "rows": 2,
        "frames": 16,
        "frames_per_row": 8,
        "frame_ms": 80,
        "loop": false,
        "events": {
          "mist_on": 4,
          "mist_off": 13
        }
      },
      "hurt": {
        "row": 9,
        "rows": 1,
        "frames": 8,
        "frames_per_row": 8,
        "frame_ms": 70,
        "loop": false
      },
      "vial": {
        "row": 10,
        "rows": 1,
        "frames": 8,
        "frames_per_row": 8,
        "frame_ms": 70,
        "loop": true
      },
      "heal_mist": {
        "row": 11,
        "rows": 2,
        "frames": 16,
        "frames_per_row": 8,
        "frame_ms": 95,
        "loop": false,
        "events": {
          "heal_start": 2,
          "heal_end": 13
        }
      },
      "spray_mist": {
        "row": 13,
        "rows": 2,
        "frames": 16,
        "frames_per_row": 8,
        "frame_ms": 80,
        "loop": false,
        "events": {
          "heal_start": 4,
          "heal_end": 13
        }
      },
      "idle_down": {
        "image": "turn.png",
        "row": 0,
        "col": 0,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 115,
        "loop": true
      },
      "run_down": {
        "image": "turn.png",
        "row": 1,
        "col": 0,
        "frames": 8,
        "frames_per_row": 16,
        "frame_ms": 85,
        "loop": true
      },
      "hurt_down": {
        "image": "turn.png",
        "row": 1,
        "col": 8,
        "frames": 8,
        "frames_per_row": 16,
        "frame_ms": 70,
        "loop": false
      },
      "inspect_down": {
        "image": "turn.png",
        "row": 2,
        "col": 0,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 110,
        "loop": false
      },
      "throw_down": {
        "image": "turn.png",
        "row": 3,
        "col": 0,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 65,
        "loop": false,
        "events": {
          "release": 7
        }
      },
      "spray_down": {
        "image": "turn.png",
        "row": 4,
        "col": 0,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 80,
        "loop": false,
        "events": {
          "mist_on": 4,
          "mist_off": 13
        }
      },
      "idle_downright": {
        "image": "turn.png",
        "row": 5,
        "col": 0,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 115,
        "loop": true
      },
      "run_downright": {
        "image": "turn.png",
        "row": 6,
        "col": 0,
        "frames": 8,
        "frames_per_row": 16,
        "frame_ms": 85,
        "loop": true
      },
      "hurt_downright": {
        "image": "turn.png",
        "row": 6,
        "col": 8,
        "frames": 8,
        "frames_per_row": 16,
        "frame_ms": 70,
        "loop": false
      },
      "inspect_downright": {
        "image": "turn.png",
        "row": 7,
        "col": 0,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 110,
        "loop": false
      },
      "throw_downright": {
        "image": "turn.png",
        "row": 8,
        "col": 0,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 65,
        "loop": false,
        "events": {
          "release": 7
        }
      },
      "spray_downright": {
        "image": "turn.png",
        "row": 9,
        "col": 0,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 80,
        "loop": false,
        "events": {
          "mist_on": 4,
          "mist_off": 13
        }
      },
      "idle_upright": {
        "image": "turn.png",
        "row": 10,
        "col": 0,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 115,
        "loop": true
      },
      "run_upright": {
        "image": "turn.png",
        "row": 11,
        "col": 0,
        "frames": 8,
        "frames_per_row": 16,
        "frame_ms": 85,
        "loop": true
      },
      "hurt_upright": {
        "image": "turn.png",
        "row": 11,
        "col": 8,
        "frames": 8,
        "frames_per_row": 16,
        "frame_ms": 70,
        "loop": false
      },
      "inspect_upright": {
        "image": "turn.png",
        "row": 12,
        "col": 0,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 110,
        "loop": false
      },
      "throw_upright": {
        "image": "turn.png",
        "row": 13,
        "col": 0,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 65,
        "loop": false,
        "events": {
          "release": 7
        }
      },
      "spray_upright": {
        "image": "turn.png",
        "row": 14,
        "col": 0,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 80,
        "loop": false,
        "events": {
          "mist_on": 4,
          "mist_off": 13
        }
      },
      "idle_up": {
        "image": "turn.png",
        "row": 15,
        "col": 0,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 115,
        "loop": true
      },
      "run_up": {
        "image": "turn.png",
        "row": 16,
        "col": 0,
        "frames": 8,
        "frames_per_row": 16,
        "frame_ms": 85,
        "loop": true
      },
      "hurt_up": {
        "image": "turn.png",
        "row": 16,
        "col": 8,
        "frames": 8,
        "frames_per_row": 16,
        "frame_ms": 70,
        "loop": false
      },
      "inspect_up": {
        "image": "turn.png",
        "row": 17,
        "col": 0,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 110,
        "loop": false
      },
      "throw_up": {
        "image": "turn.png",
        "row": 18,
        "col": 0,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 65,
        "loop": false,
        "events": {
          "release": 7
        }
      },
      "spray_up": {
        "image": "turn.png",
        "row": 19,
        "col": 0,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 80,
        "loop": false,
        "events": {
          "mist_on": 4,
          "mist_off": 13
        }
      }
    }
  },
  "bell_ringer": {
    "base": "../art/sprites128/bell_ringer/",
    "sheet": "../art/sprites128/bell_ringer/sheet.png",
    "frame_size": [
      128,
      128
    ],
    "pivot": [
      64,
      64
    ],
    "animations": {
      "idle": {
        "row": 0,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 105,
        "loop": true,
        "pivot": [
          64,
          64
        ]
      },
      "fly": {
        "row": 1,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 70,
        "loop": true,
        "pivot": [
          64,
          64
        ]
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
        },
        "pivots": [
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            59,
            64
          ],
          [
            60,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ]
        ]
      },
      "swing": {
        "row": 3,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 60,
        "loop": false,
        "events": {
          "hit": 8
        },
        "pivot": [
          61,
          64
        ]
      },
      "crack": {
        "row": 4,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 80,
        "loop": false,
        "pivots": [
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            59
          ],
          [
            64,
            61
          ]
        ]
      },
      "spawn": {
        "row": 5,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 80,
        "loop": false,
        "pivot": [
          64,
          64
        ]
      },
      "death": {
        "row": 6,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 100,
        "loop": false,
        "pivot": [
          63,
          64
        ]
      },
      "broken_idle": {
        "row": 7,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 90,
        "loop": true,
        "pivot": [
          64,
          64
        ]
      },
      "broken_fly": {
        "row": 8,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 60,
        "loop": true,
        "pivot": [
          64,
          64
        ]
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
        },
        "pivots": [
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            59,
            64
          ],
          [
            62,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ],
          [
            59,
            64
          ],
          [
            64,
            64
          ],
          [
            64,
            64
          ]
        ]
      },
      "broken_swing": {
        "row": 10,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 54,
        "loop": false,
        "events": {
          "hit": 8
        },
        "pivot": [
          61,
          64
        ]
      }
    }
  },
  "crown_knight": {
    "base": "../art/sprites128/crown_knight/",
    "sheet": "../art/sprites128/crown_knight/sheet.png",
    "frame_size": [
      128,
      128
    ],
    "pivot": [
      64,
      64
    ],
    "columns": 8,
    "animations": {
      "idle": {
        "row": 0,
        "frames": 16,
        "frame_ms": 115,
        "loop": true,
        "rows": 2,
        "frames_per_row": 8
      },
      "run": {
        "image": "moves.png",
        "row": 0,
        "frames": 8,
        "frames_per_row": 8,
        "frame_ms": 80,
        "loop": true,
        "frame_size": [
          240,
          168
        ],
        "pivot": [
          96,
          108
        ]
      },
      "slash": {
        "image": "moves.png",
        "row": 1,
        "frames": 11,
        "frames_per_row": 8,
        "frame_ms": 46,
        "loop": false,
        "frame_size": [
          240,
          168
        ],
        "pivot": [
          96,
          108
        ],
        "events": {
          "hit": 5
        }
      },
      "rise": {
        "image": "moves.png",
        "row": 3,
        "frames": 10,
        "frames_per_row": 8,
        "frame_ms": 46,
        "loop": false,
        "frame_size": [
          240,
          168
        ],
        "pivot": [
          96,
          108
        ],
        "events": {
          "hit": 4
        }
      },
      "breach": {
        "image": "moves.png",
        "row": 5,
        "frames": 10,
        "frames_per_row": 8,
        "frame_ms": 52,
        "loop": false,
        "frame_size": [
          240,
          168
        ],
        "pivot": [
          96,
          108
        ],
        "events": {
          "on": 3,
          "off": 7
        }
      },
      "whirl": {
        "image": "moves.png",
        "row": 7,
        "frames": 16,
        "frames_per_row": 8,
        "frame_ms": 46,
        "loop": false,
        "frame_size": [
          240,
          168
        ],
        "pivot": [
          96,
          108
        ],
        "events": {
          "hit": [
            4,
            10
          ]
        }
      },
      "rage": {
        "image": "moves.png",
        "row": 9,
        "frames": 12,
        "frames_per_row": 8,
        "frame_ms": 70,
        "loop": false,
        "frame_size": [
          240,
          168
        ],
        "pivot": [
          96,
          108
        ],
        "events": {
          "roar": 5
        }
      },
      "hurt": {
        "image": "moves.png",
        "row": 11,
        "frames": 6,
        "frames_per_row": 8,
        "frame_ms": 60,
        "loop": false,
        "frame_size": [
          240,
          168
        ],
        "pivot": [
          96,
          108
        ]
      },
      "death": {
        "image": "moves.png",
        "row": 12,
        "frames": 16,
        "frames_per_row": 8,
        "frame_ms": 62,
        "loop": false,
        "frame_size": [
          240,
          168
        ],
        "pivot": [
          96,
          108
        ]
      },
      "spawn": {
        "image": "moves.png",
        "row": 14,
        "frames": 12,
        "frames_per_row": 8,
        "frame_ms": 70,
        "loop": false,
        "frame_size": [
          240,
          168
        ],
        "pivot": [
          96,
          108
        ]
      }
    }
  },
  "fire_reaper": {
    "base": "../art/sprites128/fire_reaper/",
    "sheet": "../art/sprites128/fire_reaper/sheet.png",
    "frame_size": [
      128,
      128
    ],
    "pivot": [
      64,
      64
    ],
    "animations": {
      "idle": {
        "row": 0,
        "frames": 8,
        "loop": true,
        "frame_ms": 130,
        "pivot": [
          64,
          64
        ]
      },
      "fly": {
        "row": 1,
        "frames": 8,
        "loop": true,
        "frame_ms": 90,
        "pivot": [
          64,
          64
        ]
      },
      "scythe": {
        "row": 2,
        "frames": 8,
        "loop": false,
        "frame_ms": 90,
        "pivot": [
          64,
          64
        ]
      },
      "fireball": {
        "row": 3,
        "frames": 8,
        "loop": false,
        "frame_ms": 90,
        "pivot": [
          63,
          64
        ]
      },
      "hurt": {
        "row": 4,
        "frames": 8,
        "loop": false,
        "frame_ms": 70,
        "pivot": [
          64,
          64
        ]
      },
      "idle_front": {
        "row": 5,
        "frames": 8,
        "loop": true,
        "frame_ms": 130,
        "pivot": [
          64,
          64
        ]
      },
      "idle_side": {
        "row": 6,
        "frames": 8,
        "loop": true,
        "frame_ms": 130,
        "pivot": [
          64,
          64
        ]
      },
      "idle_back": {
        "row": 7,
        "frames": 8,
        "loop": true,
        "frame_ms": 130,
        "pivot": [
          64,
          64
        ]
      },
      "idle_left": {
        "row": 8,
        "frames": 8,
        "loop": true,
        "frame_ms": 130,
        "pivot": [
          64,
          64
        ]
      },
      "spawn": {
        "row": 9,
        "frames": 8,
        "loop": false,
        "frame_ms": 120,
        "pivot": [
          64,
          64
        ]
      },
      "death": {
        "row": 10,
        "frames": 8,
        "loop": false,
        "frame_ms": 150,
        "pivot": [
          64,
          64
        ]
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
          128
        ],
        "wide_pivot": [
          72,
          64
        ],
        "pivot": [
          64,
          64
        ]
      },
      "ignite": {
        "row": 13,
        "frames": 8,
        "loop": false,
        "frame_ms": 95,
        "pivot": [
          64,
          64
        ]
      },
      "cooldown": {
        "row": 14,
        "frames": 8,
        "loop": false,
        "frame_ms": 95,
        "pivot": [
          64,
          64
        ]
      },
      "blue_idle": {
        "row": 15,
        "frames": 8,
        "loop": true,
        "frame_ms": 130,
        "pivot": [
          64,
          64
        ]
      },
      "blue_fly": {
        "row": 16,
        "frames": 8,
        "loop": true,
        "frame_ms": 90,
        "pivot": [
          64,
          64
        ]
      },
      "blue_scythe": {
        "row": 17,
        "frames": 8,
        "loop": false,
        "frame_ms": 90,
        "pivot": [
          64,
          64
        ]
      },
      "blue_fireball": {
        "row": 18,
        "frames": 8,
        "loop": false,
        "frame_ms": 90,
        "pivot": [
          61,
          64
        ]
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
          128
        ],
        "wide_pivot": [
          72,
          64
        ],
        "pivot": [
          64,
          64
        ]
      },
      "blue_hurt": {
        "row": 21,
        "frames": 8,
        "loop": false,
        "frame_ms": 70,
        "pivot": [
          64,
          64
        ]
      },
      "blue_idle_front": {
        "row": 22,
        "frames": 8,
        "loop": true,
        "frame_ms": 130,
        "pivot": [
          64,
          64
        ]
      },
      "blue_idle_side": {
        "row": 23,
        "frames": 8,
        "loop": true,
        "frame_ms": 130,
        "pivot": [
          64,
          64
        ]
      },
      "blue_idle_back": {
        "row": 24,
        "frames": 8,
        "loop": true,
        "frame_ms": 130,
        "pivot": [
          64,
          64
        ]
      },
      "blue_idle_left": {
        "row": 25,
        "frames": 8,
        "loop": true,
        "frame_ms": 130,
        "pivot": [
          64,
          64
        ]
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
        ],
        "pivot": [
          64,
          64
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
        ],
        "pivot": [
          64,
          64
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
  "grave_moth": {
    "base": "../art/sprites128/grave_moth/",
    "sheet": "../art/sprites128/grave_moth/sheet.png",
    "frame_size": [
      128,
      128
    ],
    "pivot": [
      57,
      64
    ],
    "columns": 8,
    "animations": {
      "idle": {
        "row": 0,
        "frames": 8,
        "frame_ms": 130,
        "loop": true
      },
      "run": {
        "image": "moves.png",
        "row": 0,
        "frames": 8,
        "frames_per_row": 8,
        "frame_ms": 62,
        "loop": true,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ]
      },
      "dive": {
        "image": "moves.png",
        "row": 1,
        "frames": 12,
        "frames_per_row": 8,
        "frame_ms": 58,
        "loop": false,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ],
        "events": {
          "on": 5,
          "off": 9
        }
      },
      "hurt": {
        "image": "moves.png",
        "row": 3,
        "frames": 5,
        "frames_per_row": 8,
        "frame_ms": 60,
        "loop": false,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ]
      },
      "death": {
        "image": "moves.png",
        "row": 4,
        "frames": 13,
        "frames_per_row": 8,
        "frame_ms": 80,
        "loop": false,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ]
      },
      "spawn": {
        "image": "moves.png",
        "row": 6,
        "frames": 11,
        "frames_per_row": 8,
        "frame_ms": 70,
        "loop": false,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ]
      }
    }
  },
  "moon": {
    "base": "../art/sprites128/moon/",
    "sheet": "../art/sprites128/moon/sheet.png",
    "frame_size": [
      128,
      128
    ],
    "pivot": [
      64,
      64
    ],
    "animations": {
      "idle": {
        "row": 0,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 102,
        "loop": true,
        "pivot": [
          64,
          64
        ]
      },
      "fly": {
        "row": 1,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 65,
        "loop": true,
        "pivot": [
          64,
          64
        ]
      },
      "cut": {
        "row": 2,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 33,
        "loop": false,
        "pivot": [
          64,
          64
        ]
      },
      "blink": {
        "row": 3,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 39,
        "loop": false,
        "pivot": [
          64,
          64
        ]
      },
      "orbit": {
        "row": 4,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 60,
        "loop": false,
        "pivot": [
          64,
          64
        ]
      },
      "eclipse": {
        "row": 5,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 65,
        "loop": false,
        "pivot": [
          64,
          68
        ]
      },
      "hurt": {
        "row": 6,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 36,
        "loop": false,
        "pivot": [
          64,
          64
        ]
      },
      "spawn": {
        "row": 7,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 62,
        "loop": false,
        "pivot": [
          64,
          64
        ]
      },
      "death": {
        "row": 8,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 72,
        "loop": false,
        "pivot": [
          64,
          64
        ]
      },
      "watch": {
        "row": 9,
        "frames": 15,
        "frames_per_row": 15,
        "frame_ms": 110,
        "loop": true,
        "pivot": [
          64,
          64
        ]
      }
    }
  },
  "night_hook": {
    "base": "../art/sprites128/night_hook/",
    "sheet": "../art/sprites128/night_hook/sheet.png",
    "frame_size": [
      128,
      128
    ],
    "pivot": [
      57,
      64
    ],
    "columns": 8,
    "animations": {
      "idle": {
        "row": 0,
        "frames": 8,
        "frame_ms": 130,
        "loop": true
      },
      "run": {
        "image": "moves.png",
        "row": 0,
        "frames": 8,
        "frames_per_row": 8,
        "frame_ms": 72,
        "loop": true,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ]
      },
      "strike": {
        "image": "moves.png",
        "row": 1,
        "frames": 10,
        "frames_per_row": 8,
        "frame_ms": 58,
        "loop": false,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ],
        "events": {
          "hit": 5
        }
      },
      "cast": {
        "image": "moves.png",
        "row": 3,
        "frames": 10,
        "frames_per_row": 8,
        "frame_ms": 66,
        "loop": false,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ],
        "events": {
          "release": 5
        }
      },
      "hurt": {
        "image": "moves.png",
        "row": 5,
        "frames": 5,
        "frames_per_row": 8,
        "frame_ms": 60,
        "loop": false,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ]
      },
      "death": {
        "image": "moves.png",
        "row": 6,
        "frames": 13,
        "frames_per_row": 8,
        "frame_ms": 80,
        "loop": false,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ]
      },
      "spawn": {
        "image": "moves.png",
        "row": 8,
        "frames": 11,
        "frames_per_row": 8,
        "frame_ms": 70,
        "loop": false,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ]
      },
      "hook_fly": {
        "image": "hook_fly.png",
        "row": 0,
        "frames": 8,
        "frames_per_row": 8,
        "frame_ms": 45,
        "loop": true,
        "frame_size": [
          48,
          48
        ],
        "pivot": [
          24,
          24
        ]
      }
    }
  },
  "pixie": {
    "base": "../art/sprites128/pixie/",
    "sheet": "../art/sprites128/pixie/sheet.png",
    "frame_size": [
      128,
      128
    ],
    "pivot": [
      64,
      64
    ],
    "animations": {
      "idle": {
        "row": 0,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 110,
        "loop": true,
        "pivot": [
          64,
          64
        ]
      },
      "fly": {
        "row": 1,
        "frames": 8,
        "frames_per_row": 16,
        "frame_ms": 90,
        "loop": true,
        "pivot": [
          64,
          64
        ]
      },
      "spawn": {
        "row": 2,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 80,
        "loop": false,
        "pivot": [
          64,
          64
        ]
      },
      "death": {
        "row": 3,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 70,
        "loop": false,
        "pivot": [
          64,
          64
        ]
      },
      "hurt": {
        "row": 4,
        "frames": 4,
        "frames_per_row": 16,
        "frame_ms": 70,
        "loop": false,
        "pivot": [
          64,
          64
        ]
      },
      "spark": {
        "row": 5,
        "frames": 8,
        "frames_per_row": 16,
        "frame_ms": 45,
        "loop": false,
        "pivot": [
          64,
          64
        ]
      },
      "comet": {
        "row": 6,
        "frames": 8,
        "frames_per_row": 16,
        "frame_ms": 45,
        "loop": false,
        "pivot": [
          64,
          64
        ]
      },
      "nova": {
        "row": 7,
        "frames": 16,
        "frames_per_row": 16,
        "frame_ms": 50,
        "loop": false,
        "pivot": [
          64,
          64
        ]
      },
      "shine": {
        "row": 8,
        "frames": 8,
        "frames_per_row": 16,
        "frame_ms": 70,
        "loop": false,
        "pivot": [
          64,
          64
        ]
      }
    }
  },
  "root_maw": {
    "base": "../art/sprites128/root_maw/",
    "sheet": "../art/sprites128/root_maw/sheet.png",
    "frame_size": [
      128,
      128
    ],
    "pivot": [
      57,
      64
    ],
    "columns": 8,
    "animations": {
      "idle": {
        "row": 0,
        "frames": 8,
        "frame_ms": 130,
        "loop": true
      },
      "run": {
        "image": "moves.png",
        "row": 0,
        "frames": 8,
        "frames_per_row": 8,
        "frame_ms": 92,
        "loop": true,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ]
      },
      "bite": {
        "image": "moves.png",
        "row": 1,
        "frames": 9,
        "frames_per_row": 8,
        "frame_ms": 66,
        "loop": false,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ],
        "events": {
          "hit": 5
        }
      },
      "slam": {
        "image": "moves.png",
        "row": 3,
        "frames": 13,
        "frames_per_row": 8,
        "frame_ms": 70,
        "loop": false,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ],
        "events": {
          "slam": 6
        }
      },
      "hurt": {
        "image": "moves.png",
        "row": 5,
        "frames": 5,
        "frames_per_row": 8,
        "frame_ms": 60,
        "loop": false,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ]
      },
      "death": {
        "image": "moves.png",
        "row": 6,
        "frames": 15,
        "frames_per_row": 8,
        "frame_ms": 80,
        "loop": false,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ]
      },
      "spawn": {
        "image": "moves.png",
        "row": 8,
        "frames": 12,
        "frames_per_row": 8,
        "frame_ms": 70,
        "loop": false,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ]
      },
      "roots": {
        "image": "roots.png",
        "row": 0,
        "frames": 10,
        "frames_per_row": 8,
        "frame_ms": 66,
        "loop": false,
        "frame_size": [
          88,
          84
        ],
        "pivot": [
          44,
          66
        ]
      }
    }
  },
  "scarlet_bell": {
    "base": "../art/sprites128/scarlet_bell/",
    "sheet": "../art/sprites128/scarlet_bell/sheet.png",
    "frame_size": [
      128,
      128
    ],
    "pivot": [
      57,
      64
    ],
    "columns": 8,
    "animations": {
      "idle": {
        "row": 0,
        "frames": 8,
        "frame_ms": 130,
        "loop": true
      },
      "run": {
        "image": "moves.png",
        "row": 0,
        "frames": 8,
        "frames_per_row": 8,
        "frame_ms": 90,
        "loop": true,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ]
      },
      "ring": {
        "image": "moves.png",
        "row": 1,
        "frames": 14,
        "frames_per_row": 8,
        "frame_ms": 62,
        "loop": false,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ],
        "events": {
          "ring": [
            5,
            7,
            9
          ]
        }
      },
      "mace": {
        "image": "moves.png",
        "row": 3,
        "frames": 10,
        "frames_per_row": 8,
        "frame_ms": 58,
        "loop": false,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ],
        "events": {
          "hit": 5
        }
      },
      "hurt": {
        "image": "moves.png",
        "row": 5,
        "frames": 5,
        "frames_per_row": 8,
        "frame_ms": 60,
        "loop": false,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ]
      },
      "death": {
        "image": "moves.png",
        "row": 6,
        "frames": 14,
        "frames_per_row": 8,
        "frame_ms": 80,
        "loop": false,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ]
      },
      "spawn": {
        "image": "moves.png",
        "row": 8,
        "frames": 11,
        "frames_per_row": 8,
        "frame_ms": 70,
        "loop": false,
        "frame_size": [
          176,
          144
        ],
        "pivot": [
          76,
          90
        ]
      },
      "note_fly": {
        "image": "note_fly.png",
        "row": 0,
        "frames": 4,
        "frames_per_row": 8,
        "frame_ms": 70,
        "loop": true,
        "frame_size": [
          28,
          28
        ],
        "pivot": [
          14,
          14
        ]
      }
    }
  },
  "swamp_spirit": {
    "base": "../art/sprites128/swamp_spirit/",
    "sheet": "../art/sprites128/swamp_spirit/sheet.png",
    "frame_size": [
      128,
      128
    ],
    "pivot": [
      64,
      64
    ],
    "animations": {
      "idle": {
        "row": 0,
        "frames": 8,
        "loop": true,
        "frame_ms": 130,
        "pivot": [
          64,
          64
        ]
      },
      "fly": {
        "row": 1,
        "frames": 8,
        "loop": true,
        "frame_ms": 90,
        "pivot": [
          64,
          64
        ]
      },
      "slash": {
        "row": 2,
        "frames": 8,
        "loop": false,
        "frame_ms": 90,
        "pivot": [
          63,
          64
        ]
      },
      "thrust": {
        "row": 3,
        "frames": 8,
        "loop": false,
        "frame_ms": 90,
        "pivot": [
          60,
          64
        ]
      },
      "hurt": {
        "row": 4,
        "frames": 8,
        "loop": false,
        "frame_ms": 70,
        "pivot": [
          64,
          64
        ]
      },
      "idle_front": {
        "row": 5,
        "frames": 8,
        "loop": true,
        "frame_ms": 130,
        "pivot": [
          64,
          64
        ]
      },
      "idle_side": {
        "row": 6,
        "frames": 8,
        "loop": true,
        "frame_ms": 130,
        "pivot": [
          64,
          64
        ]
      },
      "idle_back": {
        "row": 7,
        "frames": 8,
        "loop": true,
        "frame_ms": 130,
        "pivot": [
          64,
          64
        ]
      },
      "idle_left": {
        "row": 8,
        "frames": 8,
        "loop": true,
        "frame_ms": 130,
        "pivot": [
          64,
          64
        ]
      },
      "spawn": {
        "row": 9,
        "frames": 8,
        "loop": false,
        "frame_ms": 120,
        "pivot": [
          64,
          64
        ]
      },
      "death": {
        "row": 10,
        "frames": 8,
        "loop": false,
        "frame_ms": 150,
        "pivot": [
          64,
          64
        ]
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
          128
        ],
        "wide_pivot": [
          72,
          64
        ],
        "pivot": [
          58,
          64
        ]
      },
      "vanish": {
        "row": 13,
        "frames": 8,
        "loop": false,
        "frame_ms": 95,
        "pivot": [
          64,
          64
        ]
      },
      "invisible": {
        "row": 14,
        "frames": 8,
        "loop": true,
        "frame_ms": 130,
        "pivot": [
          72,
          72
        ]
      },
      "reveal": {
        "row": 15,
        "frames": 8,
        "loop": false,
        "frame_ms": 95,
        "pivot": [
          64,
          64
        ]
      },
      "stealth_outline": {
        "row": 16,
        "frames": 8,
        "loop": true,
        "frame_ms": 130,
        "pivot": [
          64,
          64
        ]
      }
    }
  }
};
