import DetectionMode from "./base.mjs";
import { STATUS } from "../statuses.mjs";

/**
 * Base class for Detect Evil and Good / Magic / Poison and Disease / Thoughts.
 * @abstract
 */
export default class DetectionModeDetect extends DetectionMode {
    /** @override */
    static SOURCE_BLOCKERS = STATUS.BURROWING
        | STATUS.DEFEATED
        | STATUS.PETRIFIED
        | STATUS.SLEEPING
        | STATUS.UNCONSCIOUS;

    /** @override */
    static TARGET_BLOCKERS = STATUS.BURROWING
        | STATUS.MIND_BLANK
        | STATUS.NONDETECTION;

    /** @override */
    static IGNORES_DARKNESS = true;

    constructor(data = {}) {
        super(foundry.utils.mergeObject({
            type: DetectionMode.DETECTION_TYPES.OTHER,
            angle: false,
            important: true,
            imprecise: true,
        }, data));
    }

    /** @override */
    _canDetectToken(target, targetStatuses) {
        return !!target.actor;
    }
}
