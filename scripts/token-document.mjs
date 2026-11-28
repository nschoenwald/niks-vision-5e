import { convertUnits, fromFeet } from "./utils.mjs";
import { invalidatePreciseSightModes } from "./detection-modes/base.mjs";
import { invalidateDetectionTests } from "./visibility.mjs";

export default (TokenDocument) => class extends TokenDocument {
    /** @override */
    prepareDerivedData() {
        super.prepareDerivedData();

        this._prepareSight();
    }

    /** @override */
    applyActiveEffects(phase) {
        super.applyActiveEffects(phase);

        // Token changes of Active Effects (`token.detectionModes.<id>.range`) are applied after the detection modes
        // were prepared. A mode they add has no `enabled` value yet and would never detect anything, they may raise
        // a range above the Ethereal Plane limit, and they modify the detection modes in place.
        if (!this.actor?.tokenActiveEffectChanges?.[phase]?.length) {
            return;
        }

        this._prepareDetectionModes();

        invalidateDetectionTests(this.detectionModes);
        invalidatePreciseSightModes(this.detectionModes);

        // The vision range was already prepared before the final changes were applied
        if (phase === "final" && this.sight.enabled) {
            const mode = this._getDetectionMode(this.sight.detectionMode);

            if (mode && mode.enabled && mode.range > 0) {
                this.sight.range = mode.range;
            }
        }
    }

    /** @override */
    _prepareDetectionModes() {
        if (!this.sight.enabled) {
            this._clearDetectionModes();

            return;
        }

        for (const [_id, mode] of this._getDetectionModes()) {
            mode.enabled ??= true;
            mode.range ??= Infinity;
        }

        const sceneUnits = this.parent?.grid.units || "";

        if (!this.isLazyDelta && this.actor?.detectionModes) {
            const actorUnits = this.actor.system.attributes?.senses?.units ?? "ft";

            for (const [id, range] of Object.entries(this.actor.detectionModes)) {
                if (!this._hasDetectionMode(id)) {
                    this._setDetectionMode(id, convertUnits(range, actorUnits, sceneUnits));
                }
            }
        } else {
            if (!this._hasDetectionMode("lightPerception")) {
                this._setDetectionMode("lightPerception", Infinity);
            }
        }

        if (this.hasStatusEffect(CONFIG.specialStatusEffects.ETHEREAL)) {
            const maxRange = fromFeet(60, sceneUnits);

            for (const [_id, mode] of this._getDetectionModes()) {
                mode.range = Math.min(mode.range, maxRange);
            }
        }
    }

    /** @protected */
    _prepareSight() {
        if (!this.sight.enabled) {
            this.sight.range = 0;
            this.sight.angle = 360;
            this.sight.visionMode = "darkvision";
            this.sight.detectionMode = "basicSight";
            this.sight.color = null;
            this.sight.attenuation = 0;
            this.sight.brightness = 0;
            this.sight.saturation = 0;
            this.sight.contrast = 0;

            return;
        }

        const detectionMode = VISION_TO_DETECTION_MODE_MAPPING[this.sight.visionMode];
        const mode = detectionMode ? this._getDetectionMode(detectionMode) : null;

        if (mode && mode.enabled && mode.range > 0) {
            this.sight.range = mode.range;
            this.sight.detectionMode = detectionMode;

            return;
        }

        this.sight.range = 0;
        this.sight.visionMode = "basic";
        this.sight.detectionMode = "basicSight";

        for (const [visionMode, detectionMode] of Object.entries(VISION_TO_DETECTION_MODE_MAPPING)) {
            const mode = this._getDetectionMode(detectionMode);

            if (!mode || !mode.enabled || this.sight.range >= mode.range) {
                continue;
            }

            this.sight.range = mode.range;
            this.sight.visionMode = visionMode;
            this.sight.detectionMode = detectionMode;
        }

        if (this.sight.visionMode === "basic") {
            this.sight.visionMode = "darkvision";
            this.sight.color = null;
            this.sight.attenuation = 0;
            this.sight.brightness = -1;
            this.sight.saturation = -1;
            this.sight.contrast = 0;
        } else {
            const { color, attenuation, brightness, saturation, contrast } = CONFIG.Canvas.visionModes[this.sight.visionMode].vision.defaults;

            this.sight.color = color !== undefined ? color : this._source.sight.color !== null ? foundry.utils.Color.from(this._source.sight.color) : null;
            this.sight.attenuation = attenuation !== undefined ? attenuation : this._source.sight.attenuation;
            this.sight.brightness = brightness !== undefined ? brightness : this._source.sight.brightness;
            this.sight.saturation = saturation !== undefined ? saturation : this._source.sight.saturation;
            this.sight.contrast = contrast !== undefined ? contrast : this._source.sight.contrast;
        }
    }

    /**
     * @param {string} id
     * @returns {{ range: number; enabled: boolean }}
     * @internal
     */
    _getDetectionMode(id) {
        return this.detectionModes[id];
    }

    /**
     * @param {string} id
     * @param {number} range
     * @param {boolean} [enabled]
     * @internal
     */
    _setDetectionMode(id, range, enabled = true) {
        invalidateDetectionTests(this.detectionModes);
        invalidatePreciseSightModes(this.detectionModes);

        this.detectionModes[id] = { range, enabled };
    }

    /**
     * @param {string} id
     * @returns {boolean}
     * @internal
     */
    _hasDetectionMode(id) {
        return id in this.detectionModes;
    }

    /**
     * @returns {Generator<{ range: number; enabled: boolean }>}
     * @internal
     */
    * _getDetectionModes() {
        yield* Object.entries(this.detectionModes);
    }

    /** @internal */
    _clearDetectionModes() {
        this.detectionModes = {};
    }

    /**
     * @param {(id: string, range: number, enabled: boolean) => boolean} condition
     * @internal
     */
    _filterDetectionModes(condition) {
        const detectionModes = {};

        for (const [id, mode] of Object.entries(this.detectionModes)) {
            if (condition(id, mode.range, mode.enabled)) {
                detectionModes[id] = mode;
            }
        }

        this.detectionModes = detectionModes;
    }
};

const VISION_TO_DETECTION_MODE_MAPPING = {
    truesight: "seeAll",
    blindsight: "blindsight",
    devilsSight: "devilsSight",
    darkvision: "basicSight",
};
