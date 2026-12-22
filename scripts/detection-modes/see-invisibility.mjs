import DetectionMode, { ETHEREAL_TARGETS } from "./base.mjs";
import { STATUS } from "../statuses.mjs";

/**
 * The detection mode for See Invisibility.
 */
export default class DetectionModeSeeInvisibility extends DetectionMode {
    /** @override */
    static ETHEREAL_TARGETS = ETHEREAL_TARGETS.DETECTED;

    constructor() {
        super({
            id: "seeInvisibility",
            label: "VISION5E.SeeInvisibility",
            type: DetectionMode.DETECTION_TYPES.OTHER,
            walls: false,
            angle: false,
        });
    }

    /** @override */
    static getDetectionFilter() {
        return this._detectionFilter ??= foundry.canvas.rendering.filters.GlowOverlayFilter.create({
            glowColor: [0, 0.60, 0.33, 1],
        });
    }

    /** @override */
    _canDetectToken(target, targetStatuses) {
        // Only invisible and ethereal tokens can be detected
        return (targetStatuses & (STATUS.INVISIBLE | STATUS.ETHEREAL)) !== 0;
    }

    /** @override */
    _testPoint(visionSource, mode, target, test) {
        if (!super._testPoint(visionSource, mode, target, test)) {
            return false;
        }

        // Test whether this vision source sees the target without the invisible and ethereal status effect
        return this._testPreciseSight(visionSource, target, test, STATUS.INVISIBLE | STATUS.ETHEREAL);
    }
}
