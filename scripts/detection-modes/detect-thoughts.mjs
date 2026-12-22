import DetectionModeDetect from "./detect.mjs";
import { STATUS } from "../statuses.mjs";

/**
 * The detection mode for Detect Thoughts.
 */
export default class DetectionModeDetectThoughts extends DetectionModeDetect {
    /** @override */
    static TARGET_BLOCKERS = super.TARGET_BLOCKERS
        | STATUS.DEFEATED;

    constructor() {
        super({
            id: "detectThoughts",
            label: "VISION5E.DetectThoughts",
        });
    }

    /** @override */
    static getDetectionFilter() {
        return this._detectionFilter ??= foundry.canvas.rendering.filters.GlowOverlayFilter.create({
            glowColor: [0, 1, 1, 1],
        });
    }

    /** @override */
    _canDetectToken(target, targetStatuses) {
        return super._canDetectToken(target, targetStatuses) && (targetStatuses & STATUS.THINKING) !== 0;
    }
}
