import DetectionModeDetect from "./detect.mjs";
import { STATUS } from "../statuses.mjs";

/**
 * The creature types that are detected.
 */
const DETECTED_CREATURE_TYPES = new Set(["aberration", "celestial", "elemental", "fey", "fiend", "undead"]);

/**
 * The detection mode for Detect Evil and Good.
 */
export default class DetectionModeDetectEvilAndGood extends DetectionModeDetect {
    /** @override */
    static TARGET_BLOCKERS = super.TARGET_BLOCKERS
        | STATUS.OBJECT
        | STATUS.PETRIFIED;

    constructor() {
        super({
            id: "detectEvilAndGood",
            label: "VISION5E.DetectEvilAndGood",
        });
    }

    /** @override */
    static getDetectionFilter() {
        return this._detectionFilter ??= foundry.canvas.rendering.filters.GlowOverlayFilter.create({
            glowColor: [1, 1, 0, 1],
        });
    }

    /** @override */
    _canDetectToken(target, targetStatuses) {
        const creatureType = target.actor?.system.details?.type;

        return !!creatureType && ((targetStatuses & STATUS.REVENANCE) !== 0 || DETECTED_CREATURE_TYPES.has(creatureType.value));
    }
}
