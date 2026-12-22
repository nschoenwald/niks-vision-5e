import DetectionMode from "./base.mjs";
import { STATUS } from "../statuses.mjs";

/**
 * The detection mode for Devil's Sight.
 */
export default class DetectionModeDevilsSight extends DetectionMode {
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
            id: "devilsSight",
            label: "VISION5E.DevilsSight",
            type: DetectionMode.DETECTION_TYPES.SIGHT,
            sort: -6,
        });
    }

    /** @override */
    static getDetectionFilter(visionSource, config) {
        if (visionSource?.data.detectionMode === "devilsSight"
            && !config.tests.some((test) => canvas.effects.testInsideDarkness(test.point))) {
            return;
        }

        return this._detectionFilter ??= CONFIG.Canvas.detectionModes.basicSight.constructor.getDetectionFilter();
    }

    /** @override */
    _getDarknessPriority(visionSource) {
        return 100;
    }
}
