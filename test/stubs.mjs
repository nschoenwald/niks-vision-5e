/**
 * Minimal stand-ins for the Foundry VTT and D&D 5e globals the module needs.
 * They copy the behavior of Foundry VTT 14.371 only as far as the tests depend on it.
 * Import this file before any file in `scripts/`.
 */

/** @type {Record<string, Function[]>} */
const hooks = {};

/** The settings returned by `game.settings.get`. */
export const settings = {
    "dnd5e.rulesVersion": "modern",
    "niks-vision-5e.defaultHearingRange": "15 + 2.5 * (@skills.prc.passive - 10)",
    "niks-vision-5e.spectatorMode": true,
};

/** Call the callbacks of the hook that were registered so far. */
export function callHook(name) {
    for (const callback of hooks[name] ?? []) {
        callback();
    }
}

class Field {}

class FormulaField extends Field {}

class DataModel {
    constructor(data) {
        Object.assign(this, { walls: true, angle: true, type: 0 }, data);
    }

    static defineSchema() {
        return {};
    }
}

export class DetectionMode extends DataModel {
    static DETECTION_TYPES = { SIGHT: 0, SOUND: 1, MOVE: 2, OTHER: 3 };

    /** In the tests, a point has the flags `inRange`, `wall`, `darkness` (priority), and `floor`. */
    static _testCollision(visionSource, test, configOrLos) {
        const { point } = test;

        if (point.floor || point.wall) {
            return true;
        }

        const priority = (configOrLos.config ?? configOrLos).priority ?? 0;

        return point.darkness !== undefined && priority <= point.darkness;
    }

    testVisibility(visionSource, mode, { object, level, tests }) {
        return mode.enabled && this._canDetect(visionSource, object, level)
            && tests.some((test) => this._testPoint(visionSource, mode, object, test));
    }

    _testPoint(visionSource, mode, target, test) {
        return this._testRange(visionSource, mode, target, test) && this._testLOS(visionSource, mode, target, test);
    }

    _testRange(visionSource, mode, target, test) {
        return mode.range > 0 && test.point.inRange !== false;
    }

    _testLOS(visionSource, mode, target, test) {
        return !this.walls || !this.constructor._testCollision(visionSource, test, visionSource.los);
    }
}

export class Token {}

globalThis.foundry = {
    canvas: {
        perception: { DetectionMode },
        placeables: { Token },
        rendering: { filters: { AbstractBaseFilter: class {} } },
    },
    data: { fields: { BooleanField: Field, NumberField: Field } },
    dice: {
        Roll: class {
            static evaluations = 0;

            constructor(formula) {
                this.formula = formula;
            }

            static validate() {
                return true;
            }

            static safeEval(formula) {
                if (formula.includes("@")) {
                    throw new Error("Not a number");
                }

                return Function(`return ${formula}`)();
            }

            static replaceFormulaData(formula, data) {
                return formula.replace(/@([\w.]+)/g, (_match, key) =>
                    key.split(".").reduce((object, k) => object?.[k], data) ?? "0");
            }

            evaluateSync() {
                foundry.dice.Roll.evaluations++;

                return { total: Function(`return ${this.formula}`)() };
            }
        },
    },
    documents: { Item: class {} },
    utils: {
        mergeObject: (a, b) => Object.assign(a, b),
        Collection: Map,
    },
};
globalThis.dnd5e = { dataModels: { fields: { FormulaField } } };
globalThis.CONST = { CLIPPER_SCALING_FACTOR: 100, EDGE_DIRECTION_MODES: { REVERSED: 2 } };
globalThis.PIXI = {
    Filter: class {},
    Circle: class {
        constructor(x, y, radius) {
            this.radius = radius;
        }

        static approximateVertexDensity() {
            return 8;
        }
    },
};
globalThis.Hooks = {
    on: (name, callback) => (hooks[name] ??= []).push(callback),
    once: (name, callback) => (hooks[name] ??= []).push(callback),
};
globalThis.game = {
    actors: new Map(),
    modules: new Map(),
    settings: { get: (scope, key) => settings[`${scope}.${key}`], register() {} },
    user: { isGM: false },
};
globalThis.CONFIG = {
    Canvas: { detectionModes: {}, visionModes: {}, polygonBackends: {} },
    specialStatusEffects: { CONCENTRATING: "concentrating" },
};

for (const key of ["BLEEDING", "BLIND_SENSES", "BLINDED", "BURNING", "BURROWING", "DEAFENED", "DEFEATED", "DEVILS_SIGHT",
    "DISEASED", "ECHOLOCATION", "ETHEREAL", "FLYING", "GHOSTLY_GAZE", "HOVERING", "INAUDIBLE", "INCAPACITATED",
    "INVISIBLE", "MAGICAL", "MATERIAL", "MIND_BLANK", "NONDETECTION", "OBJECT", "PETRIFIED", "POISONED", "POISONOUS",
    "REVENANCE", "SHAPECHANGER", "SLEEPING", "THINKING", "UMBRAL_SIGHT", "UNCONSCIOUS"]) {
    CONFIG.specialStatusEffects[key] = key.toLowerCase();
}

globalThis.canvas = {
    dimensions: { maxR: 10000, sceneRect: { contains: (x, y) => x >= 0 && y >= 0 } },
    effects: {
        darknessSources: [],
        lightSources: [],
        visionSources: [],
        testInsideDarkness: (point, { condition } = {}) =>
            canvas.effects.darknessSources.some((source) => condition?.(source) !== false),
        testInsideLight: (point) => point.lit === true,
    },
};

/**
 * Create a token with the given statuses (keys of `CONFIG.specialStatusEffects`).
 * @param {string[]} [statuses]
 * @param {object} [options]
 * @param {string} [options.type]                              The creature type.
 * @param {Record<string, number>} [options.detectionModes]    The ranges of the detection modes.
 */
export function createToken(statuses = [], { type = "humanoid", detectionModes = {} } = {}) {
    const token = new Token();
    const actor = {
        flags: {},
        statuses: new Set(statuses.map((key) => CONFIG.specialStatusEffects[key])),
        system: { details: { type: { value: type } }, traits: { ci: { value: new Set() } } },
    };

    token.actor = actor;
    token.document = {
        actor,
        sight: { detectionMode: "basicSight" },
        detectionModes: Object.fromEntries(Object.entries(detectionModes)
            .map(([id, range]) => [id, { range, enabled: true }])),
        hasStatusEffect: (id) => actor.statuses.has(id),
        _getDetectionModes() {
            return Object.entries(this.detectionModes);
        },
    };

    return token;
}

/** Create the vision source of a token. */
export function createVisionSource(token) {
    const los = { config: { priority: 0 }, contains: () => true };

    return {
        object: token,
        los,
        x: 0,
        y: 0,
        active: true,
        data: { angle: 360 },
        getLOS: (priority) => canvas.effects.darknessSources.length ? { config: { priority }, contains: () => true } : los,
    };
}

/** Test a detection mode of a vision source against a target at a point. */
export function detects(id, source, target, point = {}) {
    const visionSource = source.object ? source : createVisionSource(source);
    const config = { object: target, level: null, tests: [{ point: { x: 0, y: 0, ...point }, level: null, los: new Map() }] };

    return CONFIG.Canvas.detectionModes[id]
        .testVisibility(visionSource, visionSource.object.document.detectionModes[id] ?? { range: 60, enabled: true }, config);
}

/** Register all detection modes like `scripts/_index.mjs` does. */
export async function registerDetectionModes(directory = new URL("../scripts/detection-modes/", import.meta.url)) {
    const { readdirSync } = await import("node:fs");

    for (const file of readdirSync(directory)) {
        if (file === "base.mjs" || file === "detect.mjs") {
            continue;
        }

        const mode = new (await import(new URL(file, directory))).default();

        CONFIG.Canvas.detectionModes[mode.id] = mode;
    }

    return CONFIG.Canvas.detectionModes;
}
