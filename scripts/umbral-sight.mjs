const MODULE_ID = "niks-vision-5e";
const SETTING = "umbralSightEffect";
const FLAG = "umbralSight";

/** The delay lets the lights of moving tokens settle before the lighting is tested. */
const DELAY = 250;

/** @type {Promise<void>} */
let queue = Promise.resolve();

/**
 * Is the token entirely in darkness? These are the same conditions under which Light Perception can't see it.
 * @param {TokenDocument} token
 * @returns {boolean}
 */
export function isInDarkness(token) {
    if (token.hasStatusEffect(CONFIG.specialStatusEffects.BURNING)) {
        return false;
    }

    // The light of a token that is being dragged is only a preview
    const condition = (source) => !source.object?.isPreview;

    return !token.getVisibilityTestPoints().some((point) => canvas.effects.testInsideLight(point, { condition }));
}

/**
 * The tokens that decide whether the actor is in darkness, which must be on the same scene and level. A scene that
 * nobody views is ignored, and the active scene is preferred.
 * @param {Actor} actor
 * @returns {TokenDocument[]}
 */
export function getDecisiveTokens(actor) {
    const viewed = new Set(game.users.filter((user) => user.active && user.viewedScene).map((user) => user.viewedScene));
    const scenes = Array.from(viewed, (id) => game.scenes.get(id))
        .filter((scene) => scene)
        .sort((a, b) => b.active - a.active || (a.id < b.id ? -1 : 1));

    for (const scene of scenes) {
        const tokens = actor.isToken
            ? [actor.token].filter((token) => token.parent === scene)
            : scene.tokens.filter((token) => token.actorLink && token.actorId === actor.id);

        if (tokens.length !== 0) {
            return tokens.filter((token) => token.level === tokens[0].level);
        }
    }

    return [];
}

/**
 * Is this client the one that updates the effect of the actor? The lighting is known only to clients that view the
 * scene and level of the tokens. Among them a GM is preferred to an owner of the actor.
 * @param {Actor} actor
 * @param {TokenDocument} [token]    If there is none, any client can do it.
 * @returns {boolean}
 */
export function isResponsible(actor, token) {
    return game.users.getDesignatedUser((user) => user.active
        && (!token || user.viewedScene === token.parent.id && user.viewedLevel === token.level)
        && actor.testUserPermission(user, CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER)) === game.user;
}

/**
 * Create or delete the effect of the actor.
 * @param {Actor} actor
 * @returns {Promise<void>}
 */
export async function updateActor(actor) {
    const effects = actor.effects.filter((effect) => effect.flags[MODULE_ID]?.[FLAG]);
    const enabled = game.settings.get(MODULE_ID, SETTING)
        && actor.statuses.has(CONFIG.specialStatusEffects.UMBRAL_SIGHT);

    if (!enabled && effects.length === 0) {
        return;
    }

    const tokens = enabled ? getDecisiveTokens(actor) : [];

    if (!isResponsible(actor, tokens[0])) {
        return;
    }

    const active = tokens.length !== 0 && tokens.every(isInDarkness);

    if (active && effects.length === 0) {
        const item = actor.items.find((item) => item.type === "feat" && item.identifier === "umbral-sight");

        await actor.createEmbeddedDocuments("ActiveEffect", [{
            name: game.i18n.localize("VISION5E.UmbralSight.Name"),
            description: `<p>${game.i18n.localize("VISION5E.UmbralSight.Description")}</p>`,
            img: item?.img ?? "icons/magic/unholy/silhouette-robe-evil-power.webp",
            origin: item?.uuid ?? actor.uuid,
            showIcon: CONST.ACTIVE_EFFECT_SHOW_ICON.ALWAYS,
            flags: { [MODULE_ID]: { [FLAG]: true } },
        }]);
    } else {
        // Two clients might have created the effect at the same time
        const ids = effects.slice(active ? 1 : 0).map((effect) => effect.id);

        if (ids.length !== 0) {
            await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
        }
    }
}

async function updateAll() {
    if (!canvas.ready) {
        return;
    }

    const actors = new Set(game.actors);

    for (const token of canvas.scene.tokens) {
        if (token.actor) {
            actors.add(token.actor);
        }
    }

    for (const actor of actors) {
        try {
            await updateActor(actor);
        } catch (error) {
            console.error(`${MODULE_ID} | Failed to update the Umbral Sight effect of ${actor.name}`, error);
        }
    }
}

Hooks.once("init", () => {
    game.settings.register(MODULE_ID, SETTING, {
        name: "VISION5E.SETTINGS.umbralSightEffect.label",
        hint: "VISION5E.SETTINGS.umbralSightEffect.hint",
        scope: "world",
        config: true,
        type: new foundry.data.fields.BooleanField({ initial: true }),
        onChange: () => schedule(),
    });
});

let schedule = () => {};

Hooks.once("ready", () => {
    // The updates run one after the other, so that this client never creates the effect twice
    schedule = foundry.utils.debounce(() => queue = queue.then(updateAll), DELAY);

    for (const hook of [
        "canvasReady",
        "lightingRefresh",
        "userConnected",
        "createToken",
        "updateToken",
        "deleteToken",
        "createItem",
        "updateItem",
        "deleteItem",
        "createActiveEffect",
        "updateActiveEffect",
        "deleteActiveEffect",
    ]) {
        Hooks.on(hook, () => schedule());
    }

    schedule();
});
