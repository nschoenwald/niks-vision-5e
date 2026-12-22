import DetectionMode from "./base.mjs";
import { STATUS } from "../statuses.mjs";

/**
 * The creature types that are detected.
 */
const DETECTED_CREATURE_TYPES = new Set(["celestial", "fiend", "undead"]);

/**
 * The detection mode for Divine Sense.
 */
export default class DetectionModeDivineSense extends DetectionMode {
    /** @override */
    static SOURCE_BLOCKERS = STATUS.BURROWING
        | STATUS.DEFEATED
        | STATUS.PETRIFIED
        | STATUS.SLEEPING
        | STATUS.UNCONSCIOUS;

    /** @override */
    static TARGET_BLOCKERS = STATUS.BURROWING
        | STATUS.OBJECT
        | STATUS.PETRIFIED;

    /** @override */
    static IGNORES_DARKNESS = true;

    constructor() {
        super({
            id: "divineSense",
            label: "VISION5E.DivineSense",
            type: DetectionMode.DETECTION_TYPES.OTHER,
            walls: false,
            angle: false,
            important: true,
            imprecise: true,
        });
    }

    /** @override */
    static getDetectionFilter() {
        return this._detectionFilter ??= CONFIG.Canvas.detectionModes.detectEvilAndGood.constructor.getDetectionFilter();
    }

    /** @override */
    _canDetectToken(target, targetStatuses) {
        const creatureType = target.actor?.system.details?.type;

        return !!creatureType && ((targetStatuses & STATUS.REVENANCE) !== 0 || DETECTED_CREATURE_TYPES.has(creatureType.value));
    }
}
