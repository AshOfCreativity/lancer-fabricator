/**
 * NPC Deployables — infrastructure for spawning real Foundry `deployable`
 * actors from NPC features that are deployable-shaped in text but not in
 * the LANCER NPC data model.
 *
 * This file is the plumbing only: a blueprint schema, a per-feature
 * registry, a tier-aware spawn function, a click-to-place UX, a sheet
 * button hook, and a public API. No specific NPC feature blueprints are
 * shipped here — they live in a sibling data file.
 */

const MODULE_ID = "lancer-fabricator-main";
const FLAG_KEY = "npcDeployable";

/**
 * Blueprint schema (plain object, not a class):
 * {
 *   id:            string              // stable blueprint id, e.g. "seeder.lay-mines.explosive"
 *   name:          string              // what the deployed actor is called
 *   sourceClass:   string              // NPC class name this matches ("SEEDER")
 *   featureName:   string              // NPC feature name this matches ("LAY MINES")
 *   kind:          "drone" | "mine" | "zone" | "wall" | "turret" | "other"
 *   img:           string              // actor/token image path (optional)
 *   count:         number              // how many deploy on fire (default 1)
 *   persistence:   "scene" | "untilDestroyed" | "untilTrigger" | "untilRedeploy"
 *   deployment: {
 *     mode:       "click" | "adjacent" | "self" | "withinRange"
 *     range:      number               // for withinRange / click, max distance
 *     requiresLos: boolean             // placement needs line of sight
 *   }
 *   stats: {                           // per-tier arrays [t1, t2, t3]; scalars allowed
 *     size:    number                  // 0.5, 1, 2, ...
 *     hp:      number | number[]
 *     evasion: number | number[]
 *     edef:    number | number[]
 *     armor:   number | number[]       // optional
 *     speed:   number | number[]       // optional
 *   }
 *   tags:          Array<{id:string, val?:number}>  // LANCER tags to stamp on the actor
 *   description:   string              // HTML allowed
 *   effect:        string              // HTML allowed; shown on sheet
 *   actions:       Array<object>       // LANCER-shaped actions the deployable can take
 * }
 */

// ---------- Registry --------------------------------------------------------

const _registry = new Map();   // key = `${sourceClass}::${featureName}` (upper-cased)
const _byId = new Map();       // key = blueprint.id

function regKey(sourceClass, featureName) {
  return `${(sourceClass || "").toUpperCase()}::${(featureName || "").toUpperCase()}`;
}

/** Register a blueprint. Overwrites any prior entry with the same key or id. */
export function registerBlueprint(blueprint) {
  if (!blueprint?.id || !blueprint?.sourceClass || !blueprint?.featureName) {
    throw new Error(`${MODULE_ID} | registerBlueprint: id, sourceClass, featureName are required`);
  }
  _registry.set(regKey(blueprint.sourceClass, blueprint.featureName), blueprint);
  _byId.set(blueprint.id, blueprint);
  return blueprint;
}

/** Register a batch. */
export function registerBlueprints(blueprints = []) {
  blueprints.forEach(registerBlueprint);
}

/** Lookup by (sourceClass, featureName) or by raw blueprint id. */
export function getBlueprint({ sourceClass, featureName, id } = {}) {
  if (id && _byId.has(id)) return _byId.get(id);
  if (sourceClass && featureName) return _registry.get(regKey(sourceClass, featureName)) || null;
  return null;
}

/** All registered blueprints as an array. */
export function listBlueprints() {
  return Array.from(_byId.values());
}

/** All blueprints that match a given NPC actor (by class name). */
export function blueprintsForActor(actor) {
  if (!actor?.items) return [];
  const className = resolveNpcClassName(actor);
  if (!className) return [];
  const out = [];
  for (const bp of _byId.values()) {
    if ((bp.sourceClass || "").toUpperCase() === className.toUpperCase()) {
      out.push(bp);
    }
  }
  return out;
}

/** The feature item on the actor that a blueprint corresponds to, if present. */
export function featureItemForBlueprint(actor, blueprint) {
  if (!actor?.items || !blueprint?.featureName) return null;
  const want = blueprint.featureName.toUpperCase();
  for (const item of actor.items) {
    if (item.type !== "npc_feature") continue;
    if ((item.name || "").toUpperCase() === want) return item;
  }
  return null;
}

// ---------- Tier + stat helpers --------------------------------------------

/** Pull the current tier from an NPC actor, defaulting to 1 if the field is absent. */
export function getActorTier(actor) {
  const t = actor?.system?.tier;
  if (typeof t === "number" && t >= 1 && t <= 3) return t;
  if (typeof t === "string" && /^[123]$/.test(t)) return Number(t);
  return 1;
}

/** Pick a per-tier value; accepts a scalar (used for all tiers) or an array [t1,t2,t3]. */
export function pickTier(value, tier) {
  if (Array.isArray(value)) {
    const idx = Math.max(0, Math.min(value.length - 1, tier - 1));
    return value[idx];
  }
  return value;
}

// ---------- Actor creation --------------------------------------------------

/**
 * Create a deployable actor from a blueprint, tiered to the source NPC.
 * Does NOT place a token. Returns the created Actor.
 */
export async function createDeployableActor(sourceActor, blueprint) {
  if (!sourceActor) throw new Error(`${MODULE_ID} | createDeployableActor: sourceActor required`);
  if (!blueprint) throw new Error(`${MODULE_ID} | createDeployableActor: blueprint required`);

  const tier = getActorTier(sourceActor);
  const stats = blueprint.stats || {};

  const name = blueprint.name || blueprint.featureName || "Deployable";
  const img = blueprint.img || sourceActor.img || "icons/svg/mystery-man.svg";

  const systemData = {
    hp: { max: pickTier(stats.hp, tier) ?? 5, value: pickTier(stats.hp, tier) ?? 5 },
    size: pickTier(stats.size, tier) ?? 0.5,
    evasion: pickTier(stats.evasion, tier) ?? 10,
    edef: pickTier(stats.edef, tier) ?? 10,
    armor: pickTier(stats.armor, tier) ?? 0,
    speed: pickTier(stats.speed, tier) ?? 0,
    activation: blueprint.actions?.[0]?.activation ?? "None",
    description: blueprint.description ?? "",
    effect: blueprint.effect ?? ""
  };

  const actorData = {
    name,
    type: "deployable",
    img,
    system: systemData,
    ownership: { default: 0, [game.user.id]: 3 },
    flags: {
      [MODULE_ID]: {
        [FLAG_KEY]: {
          blueprintId: blueprint.id,
          sourceActorId: sourceActor.id,
          sourceClass: blueprint.sourceClass,
          featureName: blueprint.featureName,
          tier,
          deployedAt: Date.now()
        }
      }
    }
  };

  const created = await Actor.create(actorData);

  // Stamp tags on the created actor if the LANCER system stores them in `system.tags`.
  if (Array.isArray(blueprint.tags) && blueprint.tags.length) {
    try { await created.update({ "system.tags": blueprint.tags }); } catch {}
  }

  return created;
}

// ---------- Token placement -------------------------------------------------

/**
 * Drop a token for a deployable actor onto the current scene at the given
 * world coordinates. If coords are null, drops at the source actor's token.
 */
export async function placeDeployableToken(deployableActor, sourceActor, coords) {
  const scene = canvas?.scene;
  if (!scene) throw new Error(`${MODULE_ID} | placeDeployableToken: no active scene`);

  const size = deployableActor.system?.size ?? 0.5;
  const gridSize = scene.grid?.size ?? canvas.grid?.size ?? 100;
  const tokenSize = Math.max(1, Math.round(size));

  let x = coords?.x;
  let y = coords?.y;
  if (x == null || y == null) {
    const srcToken = sourceActor?.getActiveTokens?.()[0];
    const sx = srcToken?.x ?? 0;
    const sy = srcToken?.y ?? 0;
    x = sx + gridSize;
    y = sy;
  }

  // Snap to grid top-left.
  x = Math.floor(x / gridSize) * gridSize;
  y = Math.floor(y / gridSize) * gridSize;

  const tokenData = await deployableActor.getTokenDocument({
    x, y,
    width: tokenSize,
    height: tokenSize,
    disposition: CONST.TOKEN_DISPOSITIONS.NEUTRAL,
    actorLink: false
  });

  const docs = await scene.createEmbeddedDocuments("Token", [tokenData]);
  return docs[0];
}

/**
 * Prompt the user to click a point on the canvas; resolves with world
 * coordinates, or null if cancelled. Pure one-shot handler, no library.
 */
export function pickCanvasPoint({ promptText = "Click a point to place" } = {}) {
  return new Promise(resolve => {
    if (!canvas?.ready || !canvas.stage) return resolve(null);

    const stage = canvas.stage;
    const overlay = document.createElement("div");
    overlay.className = "fab-npcd-pickbar";
    overlay.textContent = promptText;
    document.body.appendChild(overlay);

    const cleanup = () => {
      stage.off("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      overlay.remove();
    };
    const onDown = ev => {
      const world = ev.data?.getLocalPosition(stage);
      cleanup();
      resolve(world ? { x: world.x, y: world.y } : null);
    };
    const onKey = ev => {
      if (ev.key === "Escape") { cleanup(); resolve(null); }
    };

    stage.on("mousedown", onDown);
    document.addEventListener("keydown", onKey);
  });
}

// ---------- High-level spawn -----------------------------------------------

/**
 * Spawn (one or more copies of) a deployable from a blueprint, using the
 * blueprint's deployment rules to decide placement. Returns the created
 * deployable actors (one per count).
 */
export async function spawnDeployable(sourceActor, blueprint, { atPoint } = {}) {
  if (!sourceActor || !blueprint) return [];
  const count = Math.max(1, blueprint.count ?? 1);
  const mode = blueprint.deployment?.mode || "click";
  const range = blueprint.deployment?.range;

  const results = [];
  for (let i = 0; i < count; i++) {
    let coords = atPoint;
    if (!coords) {
      if (mode === "click" || mode === "withinRange") {
        const label = range
          ? `Place ${blueprint.name} (within ${range} spaces) — ${i + 1}/${count}`
          : `Place ${blueprint.name} — ${i + 1}/${count}`;
        coords = await pickCanvasPoint({ promptText: label });
        if (!coords) break;
      }
    }
    const actor = await createDeployableActor(sourceActor, blueprint);
    results.push(actor);
    try { await placeDeployableToken(actor, sourceActor, coords); } catch (err) {
      console.warn(`${MODULE_ID} | token placement failed`, err);
    }
  }

  return results;
}

// ---------- NPC class name resolution --------------------------------------

/** Best-effort read of an NPC actor's class name. */
export function resolveNpcClassName(actor) {
  const items = actor?.items ?? [];
  for (const it of items) {
    if (it.type === "npc_class") return (it.name || "").toUpperCase();
  }
  const sys = actor?.system ?? {};
  if (sys.class?.name) return String(sys.class.name).toUpperCase();
  if (sys.className) return String(sys.className).toUpperCase();
  return null;
}

// ---------- Sheet hook ------------------------------------------------------

/**
 * Inject a "Deploy" dropdown into NPC actor sheet headers. The dropdown
 * lists every blueprint registered for that NPC's class.
 */
export function registerNpcDeployableHooks() {
  Hooks.on("getActorSheetHeaderButtons", (sheet, buttons) => {
    const actor = sheet?.actor;
    if (!actor || actor.type !== "npc") return;
    const blueprints = blueprintsForActor(actor);
    if (!blueprints.length) return;

    buttons.unshift({
      label: "Deploy",
      class: "fab-npcd-deploy-btn",
      icon: "fas fa-rocket",
      onclick: () => showDeployDialog(actor, blueprints)
    });
  });
}

/** Simple picker dialog listing matching blueprints. */
export async function showDeployDialog(actor, blueprints) {
  if (!blueprints?.length) {
    ui.notifications.info(`No deployable blueprints registered for ${actor.name}.`);
    return;
  }

  const rows = blueprints.map(b => `
    <div class="fab-npcd-row" data-id="${foundry.utils.escapeHTML(b.id)}">
      <div class="fab-npcd-row-main">
        <strong>${foundry.utils.escapeHTML(b.name || b.featureName)}</strong>
        <span class="fab-npcd-kind">${foundry.utils.escapeHTML(b.kind || "")}</span>
      </div>
      <button class="fab-npcd-deploy" data-id="${foundry.utils.escapeHTML(b.id)}">Deploy</button>
    </div>
  `).join("");

  const content = `
    <div class="fab-npcd-list">
      <p>Source: <strong>${foundry.utils.escapeHTML(actor.name)}</strong> (tier ${getActorTier(actor)})</p>
      ${rows}
    </div>
  `;

  const dlg = new Dialog({
    title: `Deploy from ${actor.name}`,
    content,
    buttons: { close: { label: "Close" } },
    default: "close",
    render: html => {
      html.find(".fab-npcd-deploy").on("click", async ev => {
        ev.preventDefault();
        const id = ev.currentTarget.dataset.id;
        const bp = getBlueprint({ id });
        if (!bp) return;
        dlg.close();
        await spawnDeployable(actor, bp);
      });
    }
  }, { width: 460, classes: ["lancer", "fab-npcd-dialog"] });
  dlg.render(true);
}
