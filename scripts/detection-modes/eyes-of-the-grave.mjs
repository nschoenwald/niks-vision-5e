import DetectionMode from "./base.mjs";
import { STATUS } from "../statuses.mjs";

/**
 * The detection mode for Eyes of the Grave.
 */
export default class DetectionModeEyesOfTheGrave extends DetectionMode {
    /** @override */
    static SOURCE_BLOCKERS = STATUS.BURROWING
        | STATUS.DEFEATED
        | STATUS.PETRIFIED
        | STATUS.SLEEPING
        | STATUS.UNCONSCIOUS;

    /** @override */
    static TARGET_BLOCKERS = STATUS.BURROWING
        | STATUS.NONDETECTION
        | STATUS.OBJECT
        | STATUS.PETRIFIED;

    /** @override */
    static IGNORES_DARKNESS = true;

    constructor() {
        super({
            id: "eyesOfTheGrave",
            label: "VISION5E.EyesOfTheGrave",
            type: DetectionMode.DETECTION_TYPES.OTHER,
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

        return !!creatureType && ((targetStatuses & STATUS.REVENANCE) !== 0 || creatureType.value === "undead");
    }
}
