import DetectionMode, { ETHEREAL_TARGETS } from "./base.mjs";
import { STATUS } from "../statuses.mjs";

/**
 * The detection mode for Truesight.
 */
export default class DetectionModeTruesight extends DetectionMode {
    /** @override */
    static SOURCE_BLOCKERS = STATUS.BLINDED
        | STATUS.BURROWING
        | STATUS.DEFEATED
        | STATUS.PETRIFIED
        | STATUS.SLEEPING
        | STATUS.UNCONSCIOUS;

    /** @override */
    static TARGET_BLOCKERS = STATUS.BURROWING;

    /** @override */
    static ETHEREAL_TARGETS = ETHEREAL_TARGETS.DETECTED;

    /** @override */
    static TOKENS_ONLY = false;

    constructor() {
        super({
            id: "seeAll",
            label: "DND5E.SenseTruesight",
            type: DetectionMode.DETECTION_TYPES.SIGHT,
            sort: -5,
        });
    }

    /** @override */
    static getDetectionFilter(visionSource, config) {
        if (visionSource?.data.detectionMode === "seeAll"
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
