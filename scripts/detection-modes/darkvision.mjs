import DetectionMode from "./base.mjs";
import { STATUS, getStatuses } from "../statuses.mjs";

/**
 * The detection mode for Darkvision.
 */
export default class DetectionModeDarkvision extends DetectionMode {
    /** @override */
    static SOURCE_BLOCKERS = STATUS.BLINDED
        | STATUS.BURROWING
        | STATUS.DEFEATED
        | STATUS.PETRIFIED
        | STATUS.SLEEPING
        | STATUS.UNCONSCIOUS;

    /** @override */
    static TARGET_BLOCKERS = STATUS.BURROWING
        | STATUS.INVISIBLE
        | STATUS.UMBRAL_SIGHT;

    /** @override */
    static TOKENS_ONLY = false;

    constructor() {
        super({
            id: "basicSight",
            label: "DND5E.SenseDarkvision",
            type: DetectionMode.DETECTION_TYPES.SIGHT,
            sort: -7,
        });
    }

    /** @override */
    static getDetectionFilter(visionSource, config) {
        if (visionSource?.data.detectionMode === "basicSight"
            && (!visionSource.object.document.hasStatusEffect(CONFIG.specialStatusEffects.DEVILS_SIGHT)
                || !config.tests.some((test) => canvas.effects.testInsideDarkness(test.point)))) {
            return;
        }

        return this._detectionFilter ??= foundry.canvas.rendering.filters.OutlineOverlayFilter.create({
            outlineColor: [1, 1, 1, 1],
            knockout: true,
        });
    }

    /** @override */
    _getDarknessPriority(visionSource) {
        return getStatuses(visionSource.object.document) & STATUS.DEVILS_SIGHT ? 100 : 0;
    }
}
