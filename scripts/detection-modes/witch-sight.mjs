import DetectionMode, { ETHEREAL_TARGETS } from "./base.mjs";
import { STATUS } from "../statuses.mjs";

/**
 * The detection mode for Witch Sight.
 */
export default class DetectionModeWitchSight extends DetectionMode {
    /** @override */
    static TARGET_BLOCKERS = STATUS.PETRIFIED;

    /** @override */
    static ETHEREAL_TARGETS = ETHEREAL_TARGETS.DETECTED;

    constructor() {
        super({
            id: "witchSight",
            label: "VISION5E.WitchSight",
            type: DetectionMode.DETECTION_TYPES.OTHER,
            walls: false,
            angle: false,
            important: true,
            sort: 1,
        });
    }

    /** @override */
    static getDetectionFilter() {
        return this._detectionFilter ??= CONFIG.Canvas.detectionModes.detectEvilAndGood.constructor.getDetectionFilter();
    }

    /** @override */
    _canDetectToken(target, targetStatuses) {
        return (targetStatuses & STATUS.SHAPECHANGER) !== 0;
    }

    /** @override */
    _testPoint(visionSource, mode, target, test) {
        if (!super._testPoint(visionSource, mode, target, test)) {
            return false;
        }

        // Test whether this vision source sees the target
        return this._testPreciseSight(visionSource, target, test);
    }
}
