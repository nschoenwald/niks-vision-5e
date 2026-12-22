import DetectionMode, { ETHEREAL_TARGETS } from "./base.mjs";
import { STATUS } from "../statuses.mjs";

/**
 * The creature types that don't have blood.
 */
const BLOODLESS_CREATURE_TYPES = new Set(["construct", "elemental", "ooze", "plant", "undead"]);

/**
 * The detection mode for Blood Sense.
 */
export default class DetectionModeBloodSense extends DetectionMode {
    /** @override */
    static SOURCE_BLOCKERS = STATUS.DEFEATED
        | STATUS.PETRIFIED
        | STATUS.UNCONSCIOUS;

    /** @override */
    static ETHEREAL_TARGETS = ETHEREAL_TARGETS.UNDETECTED;

    constructor() {
        super({
            id: "bloodSense",
            label: "VISION5E.BloodSense",
            type: DetectionMode.DETECTION_TYPES.OTHER,
            walls: false,
            angle: false,
            important: true,
            imprecise: true,
        });
    }

    /** @override */
    static getDetectionFilter() {
        return this._detectionFilter ??= CONFIG.Canvas.detectionModes.lifeSense.constructor.getDetectionFilter();
    }

    /** @override */
    _canDetectToken(target, targetStatuses) {
        if (targetStatuses & STATUS.BLEEDING) {
            return true;
        }

        const creatureType = target.actor?.system.details?.type;

        return !!creatureType
            && !target.actor.system.traits?.ci?.value.has(CONFIG.specialStatusEffects.BLEEDING)
            && !(targetStatuses & (STATUS.OBJECT | STATUS.PETRIFIED))
            && !BLOODLESS_CREATURE_TYPES.has(creatureType.value);
    }
}
