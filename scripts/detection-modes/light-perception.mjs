import DetectionMode from "./base.mjs";
import { STATUS } from "../statuses.mjs";

const { Token } = foundry.canvas.placeables;

/**
 * The detection mode for Light Perception.
 */
export default class DetectionModeLightPerception extends DetectionMode {
    /** @override */
    static SOURCE_BLOCKERS = STATUS.BLINDED
        | STATUS.BURROWING
        | STATUS.DEFEATED
        | STATUS.PETRIFIED
        | STATUS.SLEEPING
        | STATUS.UNCONSCIOUS;

    /** @override */
    static TARGET_BLOCKERS = STATUS.BURROWING
        | STATUS.INVISIBLE;

    /** @override */
    static TOKENS_ONLY = false;

    constructor() {
        super({
            id: "lightPerception",
            label: "DETECTION.LightPerception",
            type: DetectionMode.DETECTION_TYPES.SIGHT,
            sort: -8,
        });
    }

    /** @override */
    static getDetectionFilter(visionSource, config) {
        if (visionSource?.visionMode.perceivesLight
            && (!config.object.document.hasStatusEffect(CONFIG.specialStatusEffects.BURNING)
                || config.tests.some((test) => canvas.effects.testInsideLight(test.point)))) {
            return;
        }

        return this._detectionFilter ??= CONFIG.Canvas.detectionModes.basicSight.constructor.getDetectionFilter();
    }

    /** @override */
    _testPoint(visionSource, mode, target, test) {
        return super._testPoint(visionSource, mode, target, test)
            && (canvas.effects.testInsideLight(test.point)
                || target instanceof Token && target.document.hasStatusEffect(CONFIG.specialStatusEffects.BURNING));
    }
}
