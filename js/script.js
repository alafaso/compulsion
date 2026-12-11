const BULLY_WALL = { t: "say", text: ("I am The Bully. ").repeat(100), speaker: "???" };

const SCRIPT = {
  TITLE: "COMPULSION",

  INTRO: [
    { t: "say", text: "..." },
    { t: "say", text: "..." },
    { t: "say", text: "...Huh?" },
    { t: "say", text: "Where am I?" },
    { t: "action", text: "You look around, examining your surroundings, and find yourself in a small room with several cryochambers. The clock on the wall reads 3:35 AM." },
    { t: "say", text: "What- why am I so sweaty?" },
    { t: "action", text: "You remove yourself from the pit of the cryochamber and examine the screen attached to it. It reads," },
    { t: "say", text: "{name}. Date of entry: October 1st, 2343. Date of exit: October 1st, 2346.", screen: true },
    { t: "say", text: "...Huh?" },
    { t: "action", text: "You\u2019ve been in cryosleep for three whole years. You are alone on a spaceship, floating aimlessly in the middle of the Milky Way. You\u2019ve been tasked with the discovery of a new planet, but only if it is capable of containing and housing human life." },
    { t: "say", text: "Are you ready to begin your journey?" },
    { t: "choice", yes: "YES", no: "NO" }
  ],

  DAYS: {
    1: {
      lines: [
        { t: "action", text: "You have several tasks to complete today. Do not mess them up, or something bad might happen. View your checklist now." }
      ]
    },
    2: {
      lines: [
        { t: "action", text: "Good morning. It\u2019s a brand new day, just with the same old tasks. Please open your checklist." }
      ],
      midDay: [
        { t: "action", text: "A loud sound rings out through the ship. A dense thud." },
        { t: "say", text: "What was that?" },
        { t: "action", text: "Probably nothing." },
        { t: "say", text: "\u2026" }
      ]
    },
    3: {
      lines: [
        { t: "action", text: "Good morning. It\u2019s a brand new day, just with the same old tasks. Please open your checklist." }
      ],
      attackTalk: [
        { t: "say", text: "What?" },
        { t: "say", text: "That was new\u2026" },
        { t: "say", text: "Ugly little fella." }
      ]
    },
    4: {
      lines: [
        { t: "action", text: "Good morning. It\u2019s a brand new day, just with the same old tasks. Please open your checklist." }
      ],
      midDay: [
        { t: "action", text: "Another loud sound is heard. This time, it\u2019s louder, heavier. You\u2019re scared." },
        { t: "say", text: "Wh\u2026?" },
        { t: "say", text: "What else is on this ship with me?" }
      ]
    },
    5: {
      corridor: true,
      lines: [
        { t: "action", text: "You hear a bang. It\u2019s the loudest sound you\u2019ve ever heard. It shakes the ship to the point that you fear you might get thrown out of orbit. But you don\u2019t." }
      ],
      bossLines: [
        BULLY_WALL,
        { t: "say", text: "Huh?" },
        { t: "say", text: "I am The Bully.", speaker: "The Bully" },
        { t: "say", text: "Yeah, I got that!" }
      ]
    }
  },

  TASKS: {
    water:  { room: "greenhouse", label: "Water the alien plants",       short: "WATER",  quota: () => 5 },
    brush:  { room: "bathroom",   label: "Brush your teeth",             short: "BRUSH",  quota: (day) => (day >= 5 ? 10 : 8) },
    lights: { room: "bathroom",   label: "Turn off the lights", short: "SWITCH", quota: () => 4 },
    blink:  { room: "quarters",   label: "Blink twelve times in a row",  short: "BLINK",  quota: () => 12 },
    review: { room: "quarters",   label: "Review your actions",          short: "REVIEW", quota: () => 1 }
  },

  TASK_ORDER: ["water", "brush", "lights", "blink", "review"],

  THOUGHTS: {
    water: [
      "One.",
      "The leaves are turning toward you.",
      "Again. It\u2019s wilting again.",
      "Keep them alive.",
      "The soil drinks too fast here."
    ],
    brush: [
      "Left side. Missed a spot.",
      "Count the strokes. Eight.",
      "Again.",
      "Gums don\u2019t bleed in low gravity. Probably.",
      "The mirror keeps its face very still."
    ],
    lights: [
      "Click.",
      "The dark is honest.",
      "Four times. It has to be four."
    ],
    blinkReset: [
      "No. No, you lost count. From one.",
      "Was that nine or ten? From one.",
      "You blinked at the ceiling light. That one didn\u2019t count. From one."
    ],
    reviewAgain: [
      "Look again.",
      "Check it twice.",
      "You looked away. Look again."
    ],
    overdoneBrush: [
      "It\u2019s done. It\u2019s done. It\u2019s done."
    ]
  },

  WATER_DONE: "Five. The greenhouse is quiet now.",
  BRUSH_DONE: "...There. That\u2019s right.",
  BRUSH_MORE: "...Eight isn\u2019t right today. It wants more.",
  LIGHTS_DONE: "Off. Four times. Off.",
  BLINK_DONE: "Twelve. In a row. Your eyes sting.",
  OVERWATER: "You watered it again. It didn\u2019t need it.",
  OVERBRUSH: "You brushed again. They were already clean.",
  LIGHTS_ON_LATE: "You flicked it a fifth time. The lights came back on.",

  ATTACKS: [
    "Something moved in the vents.",
    "It was always behind you.",
    "You missed a step.",
    "It heard the wrong number.",
    "It was waiting for the count to break."
  ],

  REVIEW_LEAVE_WRONG: "Leave it wrong.",
  REVIEW_SLEEP: "Sleep.",
  SLEEP_LINES: [
    "You sleep. You set the alarm. You always set the alarm.",
    "Six hours pass like a held breath.",
    "The ship dreams with you tonight. That is worse."
  ],

  BOSS: {
    enter: [
      { t: "action", text: "You don\u2019t sleep. The corridor is longer tonight, and it ends in a room that isn\u2019t on any checklist." },
      { t: "action", text: "At the far end of it stands a large version of you. It looks a little bit different. The eyes are wrong. The hands are wrong. The count is wrong." },
      { t: "say", text: "You missed a step." },
      { t: "think", text: "No. I never miss a step." }
    ],
    telegraph: "It raises a hand that is almost yours.",
    dodge: "DODGE",
    punch: "PUNCH",
    open: "NOW.",
    dodged: "It passes through the space where you were.",
    hitBoss: "It stumbles. Its face is your face, surprised.",
    counter: "It mirrors you a half-second early.",
    playerHit: "Pain arrives in a shape you know by heart.",
    defeat: [
      { t: "action", text: "It comes apart quietly, like a checklist with nothing left on it." },
      { t: "think", text: "...Huh?" },
      { t: "action", text: "Then, you\u2019re free." }
    ]
  }
};
