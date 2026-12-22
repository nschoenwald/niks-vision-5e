import DetectionMode from "./base.mjs";
import { STATUS } from "../statuses.mjs";

/**
 * The detection mode for Life Sense.
 */
export default class DetectionModeLifeSense extends DetectionMode {
    /** @override */
    static SOURCE_BLOCKERS = STATUS.DEFEATED
        | STATUS.PETRIFIED
        | STATUS.UNCONSCIOUS;

    /** @override */
    static TARGET_BLOCKERS = STATUS.DEFEATED
        | STATUS.OBJECT
        | STATUS.PETRIFIED;

    constructor() {
        super({
            id: "lifeSense",
            label: "VISION5E.LifeSense",
            type: DetectionMode.DETECTION_TYPES.OTHER,
            walls: false,
            angle: false,
            important: true,
            imprecise: true,
        });
    }

    /** @override */
    static getDetectionFilter() {
        return this._detectionFilter ??= foundry.canvas.rendering.filters.GlowOverlayFilter.create({
            glowColor: [1, 0, 0, 1],
        });
    }

    /** @override */
    _canDetectToken(target, targetStatuses) {
        const creatureType = target.actor?.system.details?.type;

        return !!creatureType && creatureType.value !== "construct" && creatureType.value !== "undead";
    }
}
