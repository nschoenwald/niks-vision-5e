/**
 * The special status effects (keys of `CONFIG.specialStatusEffects`) that affect detection.
 * At most 31 keys fit into the bitmask.
 */
const KEYS = [
    "BLEEDING",
    "BLIND_SENSES",
    "BLINDED",
    "BURNING",
    "BURROWING",
    "DEAFENED",
    "DEFEATED",
    "DEVILS_SIGHT",
    "DISEASED",
    "ECHOLOCATION",
    "ETHEREAL",
    "FLYING",
    "HOVERING",
    "INAUDIBLE",
    "INCAPACITATED",
    "INVISIBLE",
    "MAGICAL",
    "MATERIAL",
    "MIND_BLANK",
    "NONDETECTION",
    "OBJECT",
    "PETRIFIED",
    "POISONED",
    "POISONOUS",
    "REVENANCE",
    "SHAPECHANGER",
    "SLEEPING",
    "THINKING",
    "UMBRAL_SIGHT",
    "UNCONSCIOUS",
];

/**
 * The bit of each status in the bitmask returned by {@link getStatuses}.
 * @type {Readonly<Record<string, number>>}
 */
export const STATUS = Object.freeze(Object.fromEntries(KEYS.map((key, i) => [key, 1 << i])));

/**
 * The statuses of tokens, which are the same for all tests of a vision update.
 * @type {Map<TokenDocument, { size: number; statuses: number }>}
 */
const CACHE = new Map();

/**
 * Invalidate the cached statuses. Must be called whenever actors are prepared.
 */
export function invalidateStatuses() {
    CACHE.clear();
}

/**
 * Get the statuses of the token as a bitmask of {@link STATUS}. The result is cached until the current task ends,
 * until an actor is prepared, or until the number of statuses changes.
 * @param {TokenDocument} document
 * @returns {number}
 */
export function getStatuses(document) {
    const size = document.actor?.statuses.size ?? 0;
    const cached = CACHE.get(document);

    if (cached && cached.size === size) {
        return cached.statuses;
    }

    let statuses = 0;

    if (size > 0) {
        for (const key of KEYS) {
            if (document.hasStatusEffect(CONFIG.specialStatusEffects[key])) {
                statuses |= STATUS[key];
            }
        }
    }

    if (CACHE.size === 0) {
        queueMicrotask(invalidateStatuses);
    }

    CACHE.set(document, { size, statuses });

    return statuses;
}
