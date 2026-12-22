import DetectionMode, { ETHEREAL_TARGETS } from "./base.mjs";
import { STATUS } from "../statuses.mjs";

/**
 * The collision configuration of sound.
 * @type {Partial<foundry.canvas.geometry.types.PointSourcePolygonConfig>}
 */
const SOUND_COLLISION_CONFIG = {
    type: "sound",
    edgeDirectionMode: CONST.EDGE_DIRECTION_MODES.REVERSED,
    useThreshold: true,
};

/**
 * The detection mode for hearing.
 */
export default class DetectionModeHearing extends DetectionMode {
    /** @override */
    static SOURCE_BLOCKERS = STATUS.DEAFENED
        | STATUS.DEFEATED
        | STATUS.PETRIFIED
        | STATUS.UNCONSCIOUS;

    /** @override */
    static TARGET_BLOCKERS = STATUS.DEFEATED
        | STATUS.INAUDIBLE
        | STATUS.PETRIFIED;

    /** @override */
    static ETHEREAL_TARGETS = ETHEREAL_TARGETS.UNDETECTED;

    constructor() {
        super({
            id: "hearing",
            label: "VISION5E.Hearing",
            type: DetectionMode.DETECTION_TYPES.SOUND,
            angle: false,
            imprecise: true,
            sort: -1,
        });
    }

    /** @override */
    static getDetectionFilter() {
        return this._detectionFilter ??= PingDetectionFilter.create({
            color: [1, 1, 1],
            alpha: 0.75,
        });
    }

    /** @override */
    _testLOS(visionSource, mode, target, test) {
        return !this.constructor._testCollision(visionSource, test, SOUND_COLLISION_CONFIG);
    }
}

class PingDetectionFilter extends foundry.canvas.rendering.filters.AbstractBaseFilter {
    /** @override */
    autoFit = false;

    /** @type {boolean} */
    animated = true;

    /** @override */
    static defaultUniforms = {
        color: [1, 1, 1],
        alpha: 1,
    };

    /** @override */
    static _createVertexShader(options) {
        return `
            attribute vec2 aVertexPosition;

            uniform mat3 projectionMatrix;
            uniform vec4 inputSize;
            uniform vec4 outputFrame;

            varying vec2 vFilterCoord;

            void main() {
                vFilterCoord = aVertexPosition;
                vec2 position = aVertexPosition * max(outputFrame.zw, vec2(0.)) + outputFrame.xy;
                gl_Position = vec4((projectionMatrix * vec3(position, 1.0)).xy, 0.0, 1.0);
            }
        `;
    }

    /** @override */
    static _createFragmentShader(options) {
        return `
            varying vec2 vFilterCoord;

            uniform vec3 color;
            uniform float alpha;
            uniform float time;

            ${this.CONSTANTS}
            ${this.WAVE()}

            void main(void) {
                float dist = distance(vFilterCoord, vec2(0.5)) * 2.0;
                gl_FragColor = vec4(color, 1.0) * alpha * wcos(0.0, 1.0, dist * 75.0, -time * 0.01 + 3.0 * step(dist, 1.0)) * (1.0 - dist);
            }
        `;
    }

    /** @override */
    apply(filterManager, input, output, clear) {
        this.uniforms.time = this.animated && !canvas.photosensitiveMode ? canvas.app.ticker.lastTime : 0;
        filterManager.applyFilter(this, input, output, clear);
    }
}
