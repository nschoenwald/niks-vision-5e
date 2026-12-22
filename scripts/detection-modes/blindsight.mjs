import DetectionMode from "./base.mjs";
import { STATUS } from "../statuses.mjs";

/**
 * The detection mode for Blindsight.
 */
export default class DetectionModeBlindsight extends DetectionMode {
    /** @override */
    static SOURCE_BLOCKERS = STATUS.BURROWING
        | STATUS.DEFEATED
        | STATUS.PETRIFIED
        | STATUS.SLEEPING
        | STATUS.UNCONSCIOUS;

    /** @override */
    static TARGET_BLOCKERS = STATUS.BURROWING;

    /** @override */
    static TOKENS_ONLY = false;

    constructor() {
        super({
            id: "blindsight",
            label: "DND5E.SenseBlindsight",
            type: DetectionMode.DETECTION_TYPES.SIGHT,
            sort: -4,
        });
    }

    /** @override */
    static getDetectionFilter(visionSource, config) {
        if (visionSource?.data.detectionMode === "blindsight"
            && !config.tests.some((test) => canvas.effects.testInsideDarkness(test.point))) {
            return;
        }

        return this._detectionFilter ??= foundry.canvas.rendering.filters.OutlineOverlayFilter.create({
            outlineColor: [1, 1, 1, 1],
            thickness: [0, 0],
            knockout: true,
            wave: true,
        });
    }

    /** @override */
    _canSense(sourceStatuses) {
        return !(sourceStatuses & STATUS.DEAFENED && sourceStatuses & (STATUS.BLIND_SENSES | STATUS.ECHOLOCATION));
    }

    /** @override */
    _getDarknessPriority(visionSource) {
        return Infinity;
    }
}
