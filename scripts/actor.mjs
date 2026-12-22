import { defaultHearingRange } from "./settings.mjs";
import { invalidateSpectatorUsers } from "./token.mjs";
import { invalidateStatuses } from "./statuses.mjs";
import { Matcher, convertUnits, fromFeet } from "./utils.mjs";

export default (Actor) => class extends Actor {
    /**  @type {Record<string, number>} */
    detectionModes = this.detectionModes;

    /** @override */
    prepareData() {
        const detectionModes = this.detectionModes;
        const wasEthereal = this.statuses?.has(CONFIG.specialStatusEffects.ETHEREAL);

        super.prepareData();
        invalidateStatuses();

        if (!detectionModes || !haveDetectionModesChanged(detectionModes, this.detectionModes)
            && wasEthereal === this.statuses.has(CONFIG.specialStatusEffects.ETHEREAL)) {
            return;
        }

        for (const token of this.getDependentTokens()) {
            if (!token.sight.enabled) {
                continue;
            }

            token.reset();

            if (token.rendered && token.object.vision) {
                token.object.initializeVisionSource();
            }
        }
    }

    /** @override */
    _onUpdate(changed, options, userId) {
        // Ownership changes affect which tokens are spectated
        if ("ownership" in changed) {
            invalidateSpectatorUsers();
        }

        super._onUpdate(changed, options, userId);
    }

    /** @override */
    prepareDerivedData() {
        super.prepareDerivedData();

        // Only actors with Item Piles flags can be piles, so skip the lookup for all other actors
        const itemPile = this.flags["item-piles"] ? game.itempiles?.API.getActorFlagData(this) : undefined;

        if (itemPile && itemPile.enabled && (itemPile.type === game.itempiles.pile_types.PILE
            || itemPile.type === game.itempiles.pile_types.CONTAINER
            || itemPile.type === game.itempiles.pile_types.VAULT)) {
            this.statuses.add(CONFIG.specialStatusEffects.OBJECT);
            this.statuses.add(CONFIG.specialStatusEffects.INAUDIBLE);
        }

        if (this.type === "vehicle") {
            this.statuses.add(CONFIG.specialStatusEffects.OBJECT);
        }

        if (CONFIG.specialStatusEffects.SHAPECHANGER
            && /(?<=^|[\s,;])Shapechanger(?=$|[\s,;])/i.test(this.system.details?.type?.subtype ?? "")) {
            this.statuses.add(CONFIG.specialStatusEffects.SHAPECHANGER);
        }

        this.detectionModes = { lightPerception: Infinity };

        const senses = this.system.attributes?.senses?.ranges;

        if (senses) {
            this.detectionModes.basicSight = senses.darkvision;
            this.detectionModes.seeAll = senses.truesight;
            this.detectionModes.blindsight = senses.blindsight;
            this.detectionModes.feelTremor = senses.tremorsense;
        }

        // Objects and petrified creatures are neither poisonous nor thinking
        const isCreature = !this.statuses.has(CONFIG.specialStatusEffects.OBJECT)
            && !this.statuses.has(CONFIG.specialStatusEffects.PETRIFIED);

        // The senses of some D&D 5e 2024 creatures have this note instead of the Devil's Sight feat
        if (/unimpeded by magical darkness/i.test(this.system.attributes?.senses?.special ?? "")) {
            this.statuses.add(CONFIG.specialStatusEffects.DEVILS_SIGHT);
        }

        const featRegistry = FEAT_REGISTRY[this.type];
        const featIdentifiers = FEAT_IDENTIFIERS[this.type];
        const featMatcher = FEAT_MATCHERS[this.type];
        let magical = false;
        let poisonous = false;

        // Inspect all items in a single pass
        for (const item of this.items) {
            if (!magical && isVisibleMagicItem(item)) {
                magical = true;
            }

            if (isCreature && !poisonous && isPoisonousNaturalWeapon(item)) {
                poisonous = true;
            }

            if (featRegistry && item.type === "feat") {
                // The identifier falls back to the slugified name for items without one
                const id = featIdentifiers.get(item.identifier) ?? featMatcher.match(item.name);

                if (id) {
                    featRegistry[id].call(this, item);
                }
            }
        }

        const effectRegistry = EFFECT_REGISTRY[this.type];
        const effectIdentifiers = EFFECT_IDENTIFIERS[this.type];
        const effectMatcher = EFFECT_MATCHERS[this.type];

        // Inspect all applied effects in a single pass
        for (const effect of this.appliedEffects) {
            if (!magical && isMagicEffect(effect)) {
                magical = true;
            }

            if (effectRegistry) {
                const id = matchEffect(this, effect, effectIdentifiers, effectMatcher);

                if (id) {
                    effectRegistry[id].call(this, effect);
                }
            }
        }

        if (magical) {
            this.statuses.add(CONFIG.specialStatusEffects.MAGICAL);
        }

        if (poisonous) {
            this.statuses.add(CONFIG.specialStatusEffects.POISONOUS);
        }

        if (isCreature && isThinking(this)) {
            this.statuses.add(CONFIG.specialStatusEffects.THINKING);
        }

        for (const id in this.detectionModes) {
            if (this.detectionModes[id] === 0) {
                delete this.detectionModes[id];
            }
        }

        if (senses) {
            defineHearingRange(this);
        }
    }
};

/**
 * Define the hearing range of the actor, which is calculated when it is read for the first time. The roll data and
 * formula are only needed for actors that have a token with vision.
 * @param {Actor} actor
 */
function defineHearingRange(actor) {
    Object.defineProperty(actor.detectionModes, "hearing", {
        get() {
            const range = typeof defaultHearingRange === "string" ? evaluateHearingRange(actor) : defaultHearingRange;

            this.hearing = Math.max(fromFeet(range, actor.system.attributes.senses.units), 0);

            return this.hearing;
        },
        set(value) {
            Object.defineProperty(this, "hearing", { value, writable: true, configurable: true, enumerable: true });
        },
        configurable: true,
        enumerable: true,
    });
}

/**
 * Have the detection modes of an actor changed? If the prior hearing range was never read, then nothing depends on it
 * and it isn't calculated for the comparison.
 * @param {Record<string, number>} prior
 * @param {Record<string, number>} current
 * @returns {boolean}
 */
function haveDetectionModesChanged(prior, current) {
    const isHearingUnread = !!Object.getOwnPropertyDescriptor(prior, "hearing")?.get;

    for (const id of new Set([...Object.keys(prior), ...Object.keys(current)])) {
        if (id === "hearing" && isHearingUnread) {
            continue;
        }

        if (prior[id] !== current[id]) {
            return true;
        }
    }

    return false;
}

/**
 * Evaluated hearing ranges keyed by the formula after roll data substitution.
 * @type {Map<string, number>}
 */
const HEARING_RANGE_CACHE = new Map();

/**
 * Evaluate the default hearing range formula for the actor.
 * The formula is deterministic, so the result only depends on the substituted formula.
 * @param {Actor} actor
 * @returns {number}
 */
function evaluateHearingRange(actor) {
    const formula = foundry.dice.Roll.replaceFormulaData(defaultHearingRange,
        actor.getRollData({ deterministic: true }), { missing: "0" });
    let range = HEARING_RANGE_CACHE.get(formula);

    if (range === undefined) {
        // An invalid formula must not break the preparation of the actor
        try {
            range = new foundry.dice.Roll(formula).evaluateSync().total;
        } catch (error) {
            range = NaN;
            console.warn(`Nik's Vision 5e | The Default Hearing Range "${defaultHearingRange}" could not be evaluated `
                + `for ${actor.uuid} (formula "${formula}"); 0 is used instead.`, error);
        }

        if (!Number.isFinite(range)) {
            range = 0;
        }

        HEARING_RANGE_CACHE.set(formula, range);
    }

    return range;
}

/**
 * Plain text of descriptions keyed by their HTML.
 * @type {Map<string, string>}
 */
const PLAIN_TEXT_CACHE = new Map();

/**
 * @param {string} html
 * @returns {string}
 */
function getPlainText(html) {
    let text = PLAIN_TEXT_CACHE.get(html);

    if (text === undefined) {
        if (PLAIN_TEXT_CACHE.size >= 256) {
            PLAIN_TEXT_CACHE.clear();
        }

        text = new DOMParser().parseFromString(html, "text/html").body.textContent || "";
        PLAIN_TEXT_CACHE.set(html, text);
    }

    return text;
}

/**
 * @param {Actor} actor
 * @param {string} id
 * @param {number | undefined} range
 * @param {string} [units]
 */
function upgradeDetectionMode(actor, id, range, units) {
    if (range === undefined || range <= 0) {
        return;
    }

    const currentRange = actor.detectionModes[id];

    if (units !== undefined) {
        range = convertUnits(range, units, actor.system.attributes.senses.units);
    }

    if (currentRange !== undefined) {
        range = Math.max(range, currentRange);
    }

    actor.detectionModes[id] = range;
}

/**
 * @param {string} description
 * @param {string} units
 * @param {number} [defaultRange]
 * @returns {number | undefined}
 */
function findRange(description, units, defaultRange) {
    const result = getPlainText(description).match(/(?<=^|\D)(?<range>[1-9]\d*)\s*(?:(?<ft>ft|feet|foot)|(?<m>m|meters?|metres?))(?=$|[\s.:,;])/i);

    return result ? convertUnits(Number(result.groups.range), result.groups.ft !== undefined ? "ft" : "m", units) : defaultRange;
}

/** @type {Set<string>} */
const MAGIC_ITEM_TYPES = new Set([
    "consumable",
    "container",
    "dnd-tashas-cauldron.tattoo",
    "equipment",
    "loot",
    "weapon",
    "tool",
]);

/**
 * @param {Item} item
 * @returns {boolean}
 */
function isMagicItem(item) {
    return MAGIC_ITEM_TYPES.has(item.type) && item.system.validProperties.has("mgc") && item.system.properties.has("mgc");
}

/**
 * @param {Item} item
 * @returns {boolean}
 */
function isVisibleMagicItem(item) {
    return isMagicItem(item) && (item.system.equipped === true || !item.container);
}

/**
 * @param {ActiveEffect} effect
 * @returns {boolean}
 */
function isMagicEffect(effect) {
    // D&D 5e effects always have a boolean `magical` field, so effects created by spells are considered as well
    return effect.system.magical === true
        || effect.flags.dnd5e?.spellLevel !== undefined && !effect.statuses.has(CONFIG.specialStatusEffects.CONCENTRATING);
}

/**
 * @param {DamageData} damage
 * @returns {boolean}
 */
function isPoisonDamage(damage) {
    return damage.types.has("poison") || damage.custom.enabled && /\[\s*poison\s*\]/i.test(damage.custom.formula);
}

/**
 * @param {Activity} activity
 * @returns {boolean}
 */
function isPoisonousAttack(activity) {
    return activity.type === "attack" && (activity.damage.parts.some(isPoisonDamage)
        || /\[\s*poison\s*\]/i.test(activity.damage.critical?.bonus ?? ""));
}

/**
 * A poisonous creature is a creature that has a poisonous natural weapon attack.
 * @param {Item} item
 * @returns {boolean}
 */
function isPoisonousNaturalWeapon(item) {
    return item.type === "weapon" && item.system.type.value === "natural"
        && (isPoisonDamage(item.system.damage.base)
            || item.system.properties.has("ver") && isPoisonDamage(item.system.damage.versatile)
            || item.system.activities.some(isPoisonousAttack));
}

/**
 * A thinking creature is a creature that speaks at least one language or is telepathic.
 * @param {Actor} actor
 * @returns {boolean}
 */
function isThinking(actor) {
    return (actor.type === "character" || actor.type === "npc") && speaksOrIsTelepathic(actor);
}

/**
 * @param {Actor} actor
 * @returns {boolean}
 */
function speaksOrIsTelepathic(actor) {
    const languages = actor.system.traits.languages;

    return languages.value.size > 0 || !!languages.custom || languages.communication?.telepathy?.value > 0;
}

/**
 * @template T
 * @typedef {{ character: Record<string, Function>, npc: Record<string, Function> }} Registry
 */

/** @type {Registry<Item>} */
const FEAT_REGISTRY = {
    character: {
        hollowOne(item) {
            this.statuses.add(CONFIG.specialStatusEffects.REVENANCE);
        },
        invocationDevilsSight(item) {
            upgradeDetectionMode(this, "devilsSight", 120, "ft");
        },
        thermalVision(item) {
            upgradeDetectionMode(this, "thermalVision", 60, "ft");
        },
        umbralSight(item) {
            this.statuses.add(CONFIG.specialStatusEffects.UMBRAL_SIGHT);
        },
    },
    npc: {
        blindSenses(item) {
            this.statuses.add(CONFIG.specialStatusEffects.BLIND_SENSES);
        },
        bloodSense(item) {
            upgradeDetectionMode(this, "bloodSense", findRange(item.system.description.value, this.system.attributes.senses.units));
        },
        devilsSight(item) {
            // The Fiendish Spirit, which might not be a devil, has the feat "Devil's Sight (Devil Only)"
            if (!/\(Devil Only\)/i.test(item.name)) {
                this.statuses.add(CONFIG.specialStatusEffects.DEVILS_SIGHT);
            }
        },
        echolocation(item) {
            this.statuses.add(CONFIG.specialStatusEffects.ECHOLOCATION);
        },
        etherealness(item) {
            if (this.statuses.has(CONFIG.specialStatusEffects.ETHEREAL)
                && / visible on the Material Plane[ .,]/i
                    .test(getPlainText(item.system.description.value))) {
                this.statuses.add(CONFIG.specialStatusEffects.MATERIAL);
            }
        },
        etherealSight(item) {
            upgradeDetectionMode(this, "etherealSight", findRange(item.system.description.value, this.system.attributes.senses.units));
        },
        lifeSense(item) {
            upgradeDetectionMode(this, "lifeSense", findRange(item.system.description.value, this.system.attributes.senses.units));
        },
        senseMagic(item) {
            upgradeDetectionMode(this, "detectMagic", findRange(item.system.description.value, this.system.attributes.senses.units));
        },
        thermalVision(item) {
            upgradeDetectionMode(this, "thermalVision", 60, "ft");
        },
    },
};

/** @type {Registry<ActiveEffect>} */
const EFFECT_REGISTRY = {
    character: {
        detectEvilAndGood(effect) {
            upgradeDetectionMode(this, "detectEvilAndGood", 30, "ft");
        },
        detectMagic(effect) {
            upgradeDetectionMode(this, "detectMagic", 30, "ft");
        },
        detectPoisonAndDisease(effect) {
            upgradeDetectionMode(this, "detectPoisonAndDisease", 30, "ft");
        },
        detectThoughts(effect) {
            upgradeDetectionMode(this, "detectThoughts", 30, "ft");
        },
        divineSense(effect) {
            upgradeDetectionMode(this, "divineSense", 60, "ft");
        },
        eyesOfTheGrave(effect) {
            upgradeDetectionMode(this, "eyesOfTheGrave", 60, "ft");
        },
        invocationGhostlyGaze(effect) {
            upgradeDetectionMode(this, "basicSight", 30, "ft");
            this.statuses.add(CONFIG.specialStatusEffects.GHOSTLY_GAZE);
        },
        magicAwareness(effect) {
            upgradeDetectionMode(this, "detectMagic", 60, "ft");
        },
        mindBlank(effect) {
            this.statuses.add(CONFIG.specialStatusEffects.MIND_BLANK);
        },
        nondetection(effect) {
            this.statuses.add(CONFIG.specialStatusEffects.NONDETECTION);
        },
        seeInvisibility(effect) {
            upgradeDetectionMode(this, "seeInvisibility", Infinity);
        },
        sequester(effect) {
            this.statuses.add(CONFIG.specialStatusEffects.NONDETECTION);
        },
    },
    npc: {
        detectEvilAndGood(effect) {
            upgradeDetectionMode(this, "detectEvilAndGood", 30, "ft");
        },
        detectMagic(effect) {
            upgradeDetectionMode(this, "detectMagic", 30, "ft");
        },
        detectPoisonAndDisease(effect) {
            upgradeDetectionMode(this, "detectPoisonAndDisease", 30, "ft");
        },
        detectThoughts(effect) {
            upgradeDetectionMode(this, "detectThoughts", 30, "ft");
        },
        mindBlank(effect) {
            this.statuses.add(CONFIG.specialStatusEffects.MIND_BLANK);
        },
        nondetection(effect) {
            this.statuses.add(CONFIG.specialStatusEffects.NONDETECTION);
        },
        seeInvisibility(effect) {
            upgradeDetectionMode(this, "seeInvisibility", Infinity);
        },
        sequester(effect) {
            this.statuses.add(CONFIG.specialStatusEffects.NONDETECTION);
        },
    },
};

/**
 * The English names of the feats and effects, which are matched if the identifier doesn't match.
 * Other languages are recognized by identifier only, which stays English in every language.
 * @type {Record<string, (string | (string | string[])[])[]>}
 */
const NAMES = {
    blindSenses: [
        "Blind Senses",
    ],
    bloodSense: [
        "Blood Sense",
    ],
    detectEvilAndGood: [
        "Detect Evil and Good",
    ],
    detectMagic: [
        "Detect Magic",
    ],
    detectPoisonAndDisease: [
        "Detect Poison and Disease",
    ],
    detectThoughts: [
        "Detect Thoughts",
    ],
    devilsSight: [
        ["Devil", ["'", "’"], "s Sight"],
        "Devil Sight",
    ],
    divineSense: [
        "Divine Sense",
    ],
    echolocation: [
        "Echolocation",
    ],
    etherealSight: [
        "Ethereal Sight",
    ],
    etherealness: [
        "Etherealness",
    ],
    eyesOfTheGrave: [
        "Eyes of the Grave",
    ],
    hollowOne: [
        [["Supernatural Gift"], ["s", ""], ": Hollow One"],
        "Hollow One",
    ],
    invocationDevilsSight: [
        [["Eldritch ", ""], "Invocation", ["s", ""], ": Devil", ["'", "’"], "s Sight"],
        ["Eldritch Adept: Devil", ["'", "’"], "s Sight"],
        ["Devil", ["'", "’"], "s Sight"],
    ],
    invocationGhostlyGaze: [
        [["Eldritch ", ""], "Invocation", ["s", ""], ": Ghostly Gaze"],
        "Eldritch Adept: Ghostly Gaze",
        "Ghostly Gaze",
    ],
    lifeSense: [
        "Life Sense",
    ],
    magicAwareness: [
        "Magic Awareness",
    ],
    mindBlank: [
        "Mind Blank",
        "Mind Blanked",
    ],
    nondetection: [
        "Nondetection",
        "Hidden from Divination",
    ],
    seeInvisibility: [
        "See Invisibility",
    ],
    senseMagic: [
        "Sense Magic",
    ],
    sequester: [
        "Sequester",
        "Sequestered",
    ],
    thermalVision: [
        "Thermal Vision",
    ],
    umbralSight: [
        "Umbral Sight",
    ],
};

/**
 * The identifiers of the feats and effects. For effects, it is the identifier of the item that is the source
 * of the effect (see {@link getEffectSourceItem}).
 * @type {Record<string, string[]>}
 */
const IDENTIFIERS = {
    blindSenses: ["blind-senses"],
    bloodSense: ["blood-sense"],
    detectEvilAndGood: ["detect-evil-and-good"],
    detectMagic: ["detect-magic"],
    detectPoisonAndDisease: ["detect-poison-and-disease"],
    detectThoughts: ["detect-thoughts"],
    devilsSight: ["devils-sight", "devil-sight"],
    divineSense: ["divine-sense"],
    echolocation: ["echolocation"],
    etherealSight: ["ethereal-sight"],
    etherealness: ["etherealness"],
    eyesOfTheGrave: ["eyes-of-the-grave"],
    hollowOne: ["hollow-one", "supernatural-gift-hollow-one"],
    invocationDevilsSight: ["devils-sight", "eldritch-invocation-devils-sight"],
    invocationGhostlyGaze: ["ghostly-gaze", "eldritch-invocation-ghostly-gaze"],
    lifeSense: ["life-sense"],
    magicAwareness: ["magic-awareness"],
    mindBlank: ["mind-blank"],
    nondetection: ["nondetection"],
    seeInvisibility: ["see-invisibility"],
    senseMagic: ["sense-magic"],
    sequester: ["sequester"],
    thermalVision: ["thermal-vision"],
    umbralSight: ["umbral-sight"],
};

/**
 * Effects that grant a sense to the creature that uses the source item. They are matched by identifier only if the
 * source item belongs to the actor, so that an effect that another creature's spell applies to a target doesn't
 * grant the sense to the target. All other effects (Mind Blank, Nondetection, Sequester) protect the creature they
 * are applied to, whoever cast them, but are never matched through a concentration effect.
 * @type {Set<string>}
 */
const OWN_SOURCE_EFFECTS = new Set([
    "detectEvilAndGood",
    "detectMagic",
    "detectPoisonAndDisease",
    "detectThoughts",
    "divineSense",
    "eyesOfTheGrave",
    "invocationGhostlyGaze",
    "magicAwareness",
    "seeInvisibility",
]);

/**
 * Get the item that is the source of the effect: the item the effect is transferred from, or else the item of the
 * effect's origin. Spells are not a source of the effects they transfer (such as the "Spell Changes" effects of
 * PHB'24 spells), because knowing a spell doesn't mean it was cast. Origins are only resolved within the actor and
 * within world actors, so that resolving them never materializes the synthetic actor of another token.
 * @param {Actor} actor
 * @param {ActiveEffect} effect
 * @returns {Item | null}
 */
function getEffectSourceItem(actor, effect) {
    const parent = effect.parent;

    if (parent instanceof foundry.documents.Item) {
        return parent.type === "spell" ? null : parent;
    }

    const match = typeof effect.origin === "string" ? /^(.+)\.Item\.([^.]+)(?:\.|$)/.exec(effect.origin) : null;

    if (!match) {
        return null;
    }

    const [, ownerUuid, itemId] = match;

    if (ownerUuid === actor.uuid) {
        return actor.items.get(itemId) ?? null;
    }

    const worldActorId = /^Actor\.([^.]+)$/.exec(ownerUuid)?.[1];

    return worldActorId ? game.actors?.get(worldActorId)?.items.get(itemId) ?? null : null;
}

/**
 * Find the registry key of the effect, by the identifier of its source item first and by its name second.
 * @param {Actor} actor
 * @param {ActiveEffect} effect
 * @param {Map<string, string>} identifiers
 * @param {Matcher} matcher
 * @returns {string | undefined}
 */
function matchEffect(actor, effect, identifiers, matcher) {
    const item = getEffectSourceItem(actor, effect);
    const id = item ? identifiers.get(item.identifier) : undefined;

    if (id !== undefined) {
        if (OWN_SOURCE_EFFECTS.has(id)
            ? item.actor?.id === actor.id
            : !effect.statuses.has(CONFIG.specialStatusEffects.CONCENTRATING)) {
            return id;
        }
    }

    return matcher.match(effect.name);
}

/**
 * @param {Registry<*>} registry
 * @returns {{ character: Matcher, npc: Matcher }}
 */
function createMatchers(registry) {
    return Object.fromEntries(
        Object.entries(registry).map(([type, methods]) => [
            type,
            new Matcher(Object.fromEntries(Object.keys(methods).map((name) => [name, NAMES[name]]))),
        ]),
    );
}

/**
 * @param {Registry<*>} registry
 * @returns {{ character: Map<string, string>, npc: Map<string, string> }}
 */
function createIdentifierMaps(registry) {
    return Object.fromEntries(
        Object.entries(registry).map(([type, methods]) => [
            type,
            new Map(Object.keys(methods).flatMap((name) => (IDENTIFIERS[name] ?? []).map((identifier) => [identifier, name]))),
        ]),
    );
}

/** @type {{ character: Matcher, npc: Matcher }} */
let FEAT_MATCHERS = createMatchers(FEAT_REGISTRY);

/** @type {{ character: Matcher, npc: Matcher }} */
let EFFECT_MATCHERS = createMatchers(EFFECT_REGISTRY);

/** @type {{ character: Map<string, string>, npc: Map<string, string> }} */
let FEAT_IDENTIFIERS = createIdentifierMaps(FEAT_REGISTRY);

/** @type {{ character: Map<string, string>, npc: Map<string, string> }} */
let EFFECT_IDENTIFIERS = createIdentifierMaps(EFFECT_REGISTRY);

Hooks.once("init", () => {
    if (game.settings.get("dnd5e", "rulesVersion") !== "legacy") {
        return;
    }

    // Detect Thoughts in PHB'14 requires an Intelligence of 4 or higher.
    // eslint-disable-next-line no-func-assign
    isThinking = function (actor) {
        return (actor.type === "character" || actor.type === "npc")
            && actor.system.abilities.int.value > 3
            && speaksOrIsTelepathic(actor);
    };

    // Invocation: Witch Sight and The Third Eye have changed in PHB'24.
    Object.assign(FEAT_REGISTRY.character, {
        blindsense(item) {
            upgradeDetectionMode(this, "blindsense", 10, "ft");
        },
        invocationWitchSight(item) {
            upgradeDetectionMode(this, "witchSight", 30, "ft");
        },
    });
    Object.assign(FEAT_REGISTRY.npc, {
        shapechanger(item) {
            this.statuses.add(CONFIG.specialStatusEffects.SHAPECHANGER);
        },
    });
    Object.assign(EFFECT_REGISTRY.character, {
        theThirdEyeEtherealSight(effect) {
            upgradeDetectionMode(this, "etherealSight", 60, "ft");
        },
        theThirdEyeSeeInvisibility(effect) {
            upgradeDetectionMode(this, "seeInvisibility", 10, "ft");
        },
    });

    Object.assign(NAMES, {
        blindsense: [
            "Blindsense",
        ],
        invocationWitchSight: [
            [["Eldritch ", ""], "Invocation", ["s", ""], ": Witch Sight"],
            "Eldritch Adept: Witch Sight",
            "Witch Sight",
        ],
        shapechanger: [
            "Shapechanger",
        ],
        theThirdEyeEtherealSight: [
            "The Third Eye: Ethereal Sight",
        ],
        theThirdEyeSeeInvisibility: [
            "The Third Eye: See Invisibility",
        ],
    });

    // Both effects of The Third Eye have the same source item, so they are recognized by name only
    Object.assign(IDENTIFIERS, {
        blindsense: ["blindsense"],
        invocationWitchSight: ["witch-sight", "eldritch-invocation-witch-sight"],
        shapechanger: ["shapechanger"],
    });

    FEAT_MATCHERS = createMatchers(FEAT_REGISTRY);
    EFFECT_MATCHERS = createMatchers(EFFECT_REGISTRY);
    FEAT_IDENTIFIERS = createIdentifierMaps(FEAT_REGISTRY);
    EFFECT_IDENTIFIERS = createIdentifierMaps(EFFECT_REGISTRY);
});
