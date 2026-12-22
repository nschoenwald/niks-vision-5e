import DetectionMode, { ETHEREAL_TARGETS } from "./base.mjs";
import { STATUS } from "../statuses.mjs";

/**
 * The detection mode for Ethereal Sight.
 */
export default class DetectionModeEtherealSight extends DetectionMode {
    /** @override */
    static ETHEREAL_TARGETS = ETHEREAL_TARGETS.DETECTED;

    constructor() {
        super({
            id: "etherealSight",
            label: "VISION5E.EtherealSight",
            type: DetectionMode.DETECTION_TYPES.OTHER,
            walls: false,
            angle: false,
            sort: 1,
        });
    }

    /** @override */
    static getDetectionFilter() {
        return this._detectionFilter ??= CONFIG.Canvas.detectionModes.seeInvisibility.constructor.getDetectionFilter();
    }

    /** @override */
    _canDetectToken(target, targetStatuses) {
        // Only ethereal tokens can be detected
        return (targetStatuses & STATUS.ETHEREAL) !== 0;
    }

    /** @override */
    _testPoint(visionSource, mode, target, test) {
        if (!super._testPoint(visionSource, mode, target, test)) {
            return false;
        }

        // Test whether this vision source sees the target without the ethereal status effect
        return this._testPreciseSight(visionSource, target, test, STATUS.ETHEREAL);
    }
}
