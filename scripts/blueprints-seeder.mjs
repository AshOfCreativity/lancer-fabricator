/**
 * Seeder deployable blueprints (LANCER Core NPCs v1.0.5).
 *
 * Six blueprints: four mine types (Stun / Explosive / Sealant / Shock)
 * from LAY MINES, plus Grav Spike and Det Spike.
 *
 * No count field — count is a spawn-time argument, since it belongs to the
 * action doing the deploying, not the deployable itself.
 */

export const SEEDER_BLUEPRINTS = [
  {
    id: "seeder.lay-mines.stun",
    name: "Stun Mine",
    sourceClass: "SEEDER",
    featureName: "LAY MINES",
    kind: "mine",
    persistence: "untilTrigger",
    deployment: { mode: "click", range: 3, requiresLos: false },
    stats: { size: 0.5, hp: 1, evasion: 20, edef: 20, armor: 0, speed: 0 },
    tags: [ { id: "tg_mine" } ],
    description: "Seeder-deployed proximity trap. Invisible until a hostile within Sensors passes a Systems check to reveal it.",
    effect: "Detonates in a Blast 1 when a hostile moves over it (allies caught in the blast are affected too). Targets in the area fail an Engineering save or become Stunned until the end of their next turn. Disarm: Systems check as a quick action in the same space; failure detonates."
  },

  {
    id: "seeder.lay-mines.explosive",
    name: "Explosive Mine",
    sourceClass: "SEEDER",
    featureName: "LAY MINES",
    kind: "mine",
    persistence: "untilTrigger",
    deployment: { mode: "click", range: 3, requiresLos: false },
    stats: { size: 0.5, hp: 1, evasion: 20, edef: 20, armor: 0, speed: 0 },
    tags: [ { id: "tg_mine" } ],
    description: "Seeder-deployed proximity trap. Invisible until a hostile within Sensors passes a Systems check to reveal it.",
    effect: "Detonates in a Blast 1 when a hostile moves over it (allies caught in the blast are affected too). Targets in the area take [8/12/16] Explosive damage, half on a passed Agility save. Disarm: Systems check as a quick action in the same space; failure detonates."
  },

  {
    id: "seeder.lay-mines.sealant",
    name: "Sealant Mine",
    sourceClass: "SEEDER",
    featureName: "LAY MINES",
    kind: "mine",
    persistence: "untilTrigger",
    deployment: { mode: "click", range: 3, requiresLos: false },
    stats: { size: 0.5, hp: 1, evasion: 20, edef: 20, armor: 0, speed: 0 },
    tags: [ { id: "tg_mine" } ],
    description: "Seeder-deployed proximity trap. Invisible until a hostile within Sensors passes a Systems check to reveal it.",
    effect: "Detonates in a Blast 1 when a hostile moves over it (allies caught in the blast are affected too). Targets in the area fail a Hull save or become Immobilized until the end of their next turn, then Slowed until the end of their subsequent turn. Disarm: Systems check as a quick action in the same space; failure detonates."
  },

  {
    id: "seeder.lay-mines.shock",
    name: "Shock Mine",
    sourceClass: "SEEDER",
    featureName: "LAY MINES",
    kind: "mine",
    persistence: "untilTrigger",
    deployment: { mode: "click", range: 3, requiresLos: false },
    stats: { size: 0.5, hp: 1, evasion: 20, edef: 20, armor: 0, speed: 0 },
    tags: [ { id: "tg_mine" } ],
    description: "Seeder-deployed proximity trap. Invisible until a hostile within Sensors passes a Systems check to reveal it.",
    effect: "Detonates in a Blast 1 when a hostile moves over it (allies caught in the blast are affected too). Targets in the area fail a Systems save or become Jammed until the end of their next turn, then Impaired until the end of their subsequent turn. Disarm: Systems check as a quick action in the same space; failure detonates."
  },

  {
    id: "seeder.grav-spike",
    name: "Grav Spike",
    sourceClass: "SEEDER",
    featureName: "GRAV SPIKE",
    kind: "other",
    persistence: "untilTrigger",
    deployment: { mode: "click", range: 5, requiresLos: true },
    stats: { size: 0.5, hp: 1, evasion: 10, edef: 10, armor: 0, speed: 0 },
    tags: [],
    description: "Spike attached to a character. The Seeder may detonate all grav spikes simultaneously as a protocol.",
    effect: "On attach, the target failed a Systems save. On the Seeder's protocol, every active grav spike detonates: each target automatically takes [4/6/8] AP Explosive damage and is pulled 3 spaces in a direction chosen by the Seeder. Remove: quick action and a passed Systems save."
  },

  {
    id: "seeder.det-spike",
    name: "Det Spike",
    sourceClass: "SEEDER",
    featureName: "DET SPIKE",
    kind: "other",
    persistence: "untilTrigger",
    deployment: { mode: "click", range: 5, requiresLos: true },
    stats: { size: 0.5, hp: 1, evasion: 10, edef: 10, armor: 0, speed: 0 },
    tags: [],
    description: "Spike attached to a character. At the start of the Seeder's next turn, every active det spike detonates.",
    effect: "On attach, the target failed a Systems save. At the start of the Seeder's next turn, each spike detonates in a Burst 1: affected characters take [3/5/7] Explosive damage. Overlapping bursts can double-dip."
  }
];
