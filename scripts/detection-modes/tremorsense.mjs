import DetectionMode, { ETHEREAL_TARGETS } from "./base.mjs";
import { STATUS } from "../statuses.mjs";

/**
 * The detection mode for Tremorsense.
 */
export default class DetectionModeTremorsense extends DetectionMode {
    /** @override */
    static SOURCE_BLOCKERS = STATUS.DEFEATED
        | STATUS.FLYING
        | STATUS.HOVERING
        | STATUS.PETRIFIED
        | STATUS.UNCONSCIOUS;

    // TODO: incorporeal creatures should not be detected
    /** @override */
    static TARGET_BLOCKERS = STATUS.DEFEATED
        | STATUS.FLYING
        | STATUS.HOVERING
        | STATUS.OBJECT
        | STATUS.PETRIFIED;

    /** @override */
    static ETHEREAL_TARGETS = ETHEREAL_TARGETS.UNDETECTED;

    constructor() {
        super({
            id: "feelTremor",
            label: "DND5E.SenseTremorsense",
            type: DetectionMode.DETECTION_TYPES.MOVE,
            walls: false,
            angle: false,
            imprecise: true,
            sort: -3,
        });
    }

    /** @override */
    static getDetectionFilter() {
        return this._detectionFilter ??= CONFIG.Canvas.detectionModes.hearing.constructor.getDetectionFilter();
    }
}
