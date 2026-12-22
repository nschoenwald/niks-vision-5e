import assert from "node:assert/strict";
import { test } from "node:test";
import "./stubs.mjs";
import VisionSourceMixin from "../scripts/vision-source.mjs";

const BLINDNESS = { id: "blindness" };
const DARKVISION = { id: "darkvision", perceivesLight: true };

Object.assign(CONFIG.Canvas.visionModes, { blindness: BLINDNESS, darkvision: DARKVISION });

class Polygon {
    edges = [];

    constructor(config) {
        this.config = config;
    }

    static create(origin, config) {
        return new Polygon(config);
    }

    applyConstraint({ radius }) {
        return new Polygon({ ...this.config, radius });
    }
}

CONFIG.Canvas.polygonBackends.sight = Polygon;

/** Copies the parts of the core class that decide whether the source is blinded. */
class PointVisionSource {
    static sourceType = "sight";

    static defaultData = {};

    blinded = {};

    origin = { x: 0, y: 0 };

    constructor(priority) {
        this.data = { x: 0, y: 0, radius: 600, lightRadius: 10000, externalRadius: 50, unconstrainedRadius: 0 };
        this.priority = priority;
    }

    get lightRadius() {
        return this.visionMode === BLINDNESS ? 0 : this.data.lightRadius;
    }

    get radius() {
        return this.visionMode === BLINDNESS ? this.data.externalRadius : this.data.radius;
    }

    _updateVisionMode() {
        this.visionMode = DARKVISION;
        this.blinded.darkness = canvas.effects.testInsideDarkness(this.origin,
            { condition: (darknessSource) => this.priority <= darknessSource.priority });

        if (this.isBlinded) {
            this.visionMode = BLINDNESS;
        }
    }

    _getPolygonConfiguration() {
        return { radius: this.blinded.darkness ? this.data.externalRadius : canvas.dimensions.maxR };
    }
}

const VisionSource = VisionSourceMixin(PointVisionSource);

test("blindness starts and ends with the darkness", () => {
    const source = new VisionSource(0);

    for (const [darknessSources, visionMode, radius] of [
        [[], DARKVISION, 600],
        [[{ priority: 0 }], BLINDNESS, 50],
        [[], DARKVISION, 600],
    ]) {
        canvas.effects.darknessSources = darknessSources;
        source._createShapes();
        assert.equal(source.visionMode, visionMode);
        assert.equal(source.isBlinded, visionMode === BLINDNESS);
        assert.equal(source.shape.config.radius, radius);
    }
});

test("a source with a higher priority sees through the darkness", () => {
    const source = new VisionSource(100);

    canvas.effects.darknessSources = [{ priority: 0 }];
    source._createShapes();
    assert.equal(source.visionMode, DARKVISION);
    assert.equal(source.isBlinded, false);
    assert.equal(source.shape.config.radius, 600);

    canvas.effects.darknessSources = [{ priority: 100 }];
    source._createShapes();
    assert.equal(source.visionMode, BLINDNESS);
});
