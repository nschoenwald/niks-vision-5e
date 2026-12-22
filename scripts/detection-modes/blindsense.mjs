import DetectionMode, { ETHEREAL_TARGETS } from "./base.mjs";
import { STATUS } from "../statuses.mjs";

/**
 * The detection mode for Blindsense.
 */
export default class DetectionModeBlindsense extends DetectionMode {
    /** @override */
    static SOURCE_BLOCKERS = STATUS.BURROWING
        | STATUS.DEAFENED
        | STATUS.DEFEATED
        | STATUS.PETRIFIED
        | STATUS.UNCONSCIOUS;

    /** @override */
    static TARGET_BLOCKERS = STATUS.BURROWING
        | STATUS.DEFEATED
        | STATUS.OBJECT
        | STATUS.PETRIFIED;

    /** @override */
    static ETHEREAL_TARGETS = ETHEREAL_TARGETS.UNDETECTED;

    /** @override */
    static IGNORES_DARKNESS = true;

    constructor() {
        super({
            id: "blindsense",
            label: "VISION5E.Blindsense",
            type: DetectionMode.DETECTION_TYPES.OTHER,
            angle: false,
            imprecise: true,
            sort: -2,
        });
    }

    /** @override */
    static getDetectionFilter() {
        return this._detectionFilter ??= CONFIG.Canvas.detectionModes.hearing.constructor.getDetectionFilter();
    }
}
