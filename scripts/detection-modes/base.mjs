import { getPreciseSightTests } from "../detection-tests.mjs";
import { STATUS, getStatuses } from "../statuses.mjs";

const { Token } = foundry.canvas.placeables;

/**
 * Whether creatures on the Ethereal Plane can be detected from the Material Plane.
 * @enum {number}
 */
export const ETHEREAL_TARGETS = Object.freeze({
    /** Always */
    DETECTED: 0,
    /** Only if the target is visible on the Material Plane */
    MATERIAL: 1,
    /** Never */
    UNDETECTED: 2,
});

/**
 * The collision configuration of sight that is blocked by walls but not by darkness.
 * @type {Partial<foundry.canvas.geometry.types.PointSourcePolygonConfig>}
 */
const UNOBSTRUCTED_SIGHT_CONFIG = {
    type: "sight",
    useThreshold: true,
    priority: Infinity,
};

/**
 * The results of the unobstructed sight test keyed by the test and then by the vision source.
 * Several detection modes of the same vision source share the same result for a test point.
 * @type {WeakMap<foundry.types.CanvasVisibilityTest, Map<foundry.canvas.sources.PointVisionSource, boolean>>}
 */
const UNOBSTRUCTED_SIGHT_RESULTS = new WeakMap();

/**
 * The base class of all detection modes. The rules of a detection mode are described by its static properties
 * and the methods {@link _canSense}, {@link _canDetectToken}, and {@link _getDarknessPriority}.
 * @abstract
 */
export default class extends foundry.canvas.perception.DetectionMode {
    /**
     * The statuses of the source that disable this detection mode.
     * @type {number}
     */
    static SOURCE_BLOCKERS = STATUS.DEFEATED;

    /**
     * The statuses of a token that prevent it from being detected.
     * @type {number}
     */
    static TARGET_BLOCKERS = 0;

    /**
     * Whether ethereal tokens can be detected if the source isn't ethereal.
     * @type {number}
     */
    static ETHEREAL_TARGETS = ETHEREAL_TARGETS.MATERIAL;

    /**
     * Are only tokens detected? If false, notes and door controls are detected as well.
     * @type {boolean}
     */
    static TOKENS_ONLY = true;

    /**
     * Is this detection mode, if it is constrained by walls, never blocked by darkness?
     * @type {boolean}
     */
    static IGNORES_DARKNESS = false;

    /** @override */
    static defineSchema() {
        return Object.assign(
            super.defineSchema(),
            {
                imprecise: new foundry.data.fields.BooleanField(),
                important: new foundry.data.fields.BooleanField(),
                sort: new foundry.data.fields.NumberField({ required: true, nullable: false, initial: 0 }),
            },
        );
    }

    /**
     * @override
     * @param {foundry.canvas.sources.PointVisionSource} visionSource
     * @param {{ range: number; enabled: boolean }} mode
     * @param {foundry.types.CanvasVisibilityTestConfiguration} config
     * @param {number} [ignoredStatuses]    The statuses of the target that are ignored during the test.
     */
    testVisibility(visionSource, mode, config, ignoredStatuses = 0) {
        const { object, level, tests } = config;

        return mode.enabled
            && this._canDetect(visionSource, object, level, ignoredStatuses)
            && tests.some((test) => this._testPoint(visionSource, mode, object, test));
    }

    /**
     * @override
     * @param {foundry.canvas.sources.PointVisionSource} visionSource
     * @param {object | null} target
     * @param {Level} [level]
     * @param {number} [ignoredStatuses]    The statuses of the target that are ignored during the test.
     */
    _canDetect(visionSource, target, level, ignoredStatuses = 0) {
        const { SOURCE_BLOCKERS, TARGET_BLOCKERS, ETHEREAL_TARGETS: etherealTargets, TOKENS_ONLY } = this.constructor;
        const sourceStatuses = getStatuses(visionSource.object.document);

        if (sourceStatuses & SOURCE_BLOCKERS || !this._canSense(sourceStatuses)) {
            return false;
        }

        if (!(target instanceof Token)) {
            return !TOKENS_ONLY;
        }

        const targetStatuses = getStatuses(target.document) & ~ignoredStatuses;

        if (targetStatuses & TARGET_BLOCKERS) {
            return false;
        }

        if (targetStatuses & STATUS.ETHEREAL && !(sourceStatuses & STATUS.ETHEREAL)
            && (etherealTargets === ETHEREAL_TARGETS.UNDETECTED
                || etherealTargets === ETHEREAL_TARGETS.MATERIAL && !(targetStatuses & STATUS.MATERIAL))) {
            return false;
        }

        return this._canDetectToken(target, targetStatuses);
    }

    /**
     * Additional requirements of this detection mode for the source.
     * @param {number} sourceStatuses
     * @returns {boolean}
     * @protected
     */
    _canSense(sourceStatuses) {
        return true;
    }

    /**
     * Additional requirements of this detection mode for the target token.
     * @param {foundry.canvas.placeables.Token} target
     * @param {number} targetStatuses
     * @returns {boolean}
     * @protected
     */
    _canDetectToken(target, targetStatuses) {
        return true;
    }

    /**
     * The priority of darkness sources that block this detection mode, which sees through any darkness with a lower
     * priority. If 0, it is blocked by all darkness.
     * @param {foundry.canvas.sources.PointVisionSource} visionSource
     * @returns {number}
     * @protected
     */
    _getDarknessPriority(visionSource) {
        return 0;
    }

    /** @override */
    _testLOS(visionSource, mode, target, test) {
        if (this.walls && this.constructor.IGNORES_DARKNESS) {
            return this._testUnobstructedSight(visionSource, test);
        }

        if (super._testLOS(visionSource, mode, target, test)) {
            return true;
        }

        const priority = this._getDarknessPriority(visionSource);

        if (priority === 0) {
            return false;
        }

        const los = visionSource.getLOS(priority);

        // The polygon itself doesn't consider the floors between levels, but the collision test does
        return los !== visionSource.los && !this.constructor._testCollision(visionSource, test, los);
    }

    /**
     * Test whether the line of sight from the vision source to the test point is not blocked by walls
     * that block sight. Darkness does not block it. The result is cached for the test and vision source.
     * @param {foundry.canvas.sources.PointVisionSource} visionSource
     * @param {foundry.types.CanvasVisibilityTest} test
     * @returns {boolean}
     * @protected
     */
    _testUnobstructedSight(visionSource, test) {
        let results = UNOBSTRUCTED_SIGHT_RESULTS.get(test);

        if (!results) {
            UNOBSTRUCTED_SIGHT_RESULTS.set(test, results = new Map());
        }

        let result = results.get(visionSource);

        if (result === undefined) {
            result = !this.constructor._testCollision(visionSource, test, UNOBSTRUCTED_SIGHT_CONFIG);
            results.set(visionSource, result);
        }

        return result;
    }

    /**
     * Test whether the vision source detects the target at the test point with any of its precise sight
     * detection modes.
     * @param {foundry.canvas.sources.PointVisionSource} visionSource
     * @param {foundry.canvas.placeables.Token} target
     * @param {foundry.types.CanvasVisibilityTest} test
     * @param {number} [ignoredStatuses]    The statuses of the target that are ignored during the test.
     * @returns {boolean}
     * @protected
     */
    _testPreciseSight(visionSource, target, test, ignoredStatuses = 0) {
        const config = { object: target, level: test.level, tests: [test] };

        for (const lightSource of canvas.effects.lightSources) {
            if (lightSource.data.vision && lightSource.active && lightSource.testVisibility(config) === true) {
                return true;
            }
        }

        // The vision source and the point must be both inside the scene or both inside the padding
        const sceneRect = canvas.dimensions.sceneRect;

        if (sceneRect.contains(test.point.x, test.point.y) !== sceneRect.contains(visionSource.x, visionSource.y)) {
            return false;
        }

        return getPreciseSightTests(visionSource).some(({ detectionMode, mode }) =>
            detectionMode.testVisibility(visionSource, mode, config, ignoredStatuses) === true);
    }
}
