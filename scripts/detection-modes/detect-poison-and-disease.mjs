import DetectionModeDetect from "./detect.mjs";
import { STATUS } from "../statuses.mjs";

/**
 * The detection mode for Detect Poison and Disease.
 */
export default class DetectionModeDetectPoisonAndDisease extends DetectionModeDetect {
    constructor() {
        super({
            id: "detectPoisonAndDisease",
            label: "VISION5E.DetectPoisonAndDisease",
        });
    }

    /** @override */
    static getDetectionFilter() {
        return this._detectionFilter ??= foundry.canvas.rendering.filters.GlowOverlayFilter.create({
            glowColor: [0, 1, 0, 1],
        });
    }

    /** @override */
    _canDetectToken(target, targetStatuses) {
        return super._canDetectToken(target, targetStatuses) && (targetStatuses & (STATUS.DISEASED | STATUS.POISONED | STATUS.POISONOUS)) !== 0;
    }
}
