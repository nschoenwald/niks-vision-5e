import DetectionMode from "./base.mjs";
import { STATUS } from "../statuses.mjs";

/**
 * The creature types that are warm-blooded.
 */
const WARM_BLOODED_CREATURE_TYPES = new Set([
    "beast",
    "celestial",
    "dragon",
    "fey",
    "fiend",
    "giant",
    "humanoid",
    "monstrosity",
]);

/**
 * The detection mode for Thermal Vision.
 */
export default class DetectionModeThermalVision extends DetectionMode {
    /** @override */
    static SOURCE_BLOCKERS = STATUS.BLINDED
        | STATUS.BURROWING
        | STATUS.DEFEATED
        | STATUS.ETHEREAL
        | STATUS.INCAPACITATED
        | STATUS.PETRIFIED
        | STATUS.SLEEPING
        | STATUS.UNCONSCIOUS;

    /** @override */
    static TARGET_BLOCKERS = STATUS.BURROWING
        | STATUS.ETHEREAL;

    constructor() {
        super({
            id: "thermalVision",
            label: "VISION5E.ThermalVision",
            type: DetectionMode.DETECTION_TYPES.SIGHT,
        });
    }

    /** @override */
    static getDetectionFilter() {
        return this._detectionFilter ??= foundry.canvas.rendering.filters.GlowOverlayFilter.create({
            glowColor: [1, 0.5, 0, 1],
        });
    }

    /** @override */
    _canDetectToken(target, targetStatuses) {
        if (targetStatuses & STATUS.BURNING) {
            return true;
        }

        const creatureType = target.actor?.system.details?.type?.value;

        if (!creatureType || targetStatuses & (STATUS.OBJECT | STATUS.PETRIFIED)) {
            return false;
        }

        if (game.modules.get("ember")?.active) {
            const override = target.actor.flags.ember?.warmBlooded;

            if (typeof override === "boolean") {
                return override;
            }
        }

        return WARM_BLOODED_CREATURE_TYPES.has(creatureType);
    }
}
