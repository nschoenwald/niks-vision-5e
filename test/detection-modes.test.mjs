import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { createToken, createVisionSource, detects, registerDetectionModes } from "./stubs.mjs";

await registerDetectionModes();

beforeEach(() => {
    canvas.effects.darknessSources = [];
});

test("sight is disabled by the statuses of the source", () => {
    const target = createToken();

    for (const status of ["BLINDED", "BURROWING", "DEFEATED", "PETRIFIED", "SLEEPING", "UNCONSCIOUS"]) {
        assert.equal(detects("basicSight", createToken([status]), target), false, status);
        assert.equal(detects("seeAll", createToken([status]), target), false, status);
    }

    assert.equal(detects("basicSight", createToken(), target), true);
    assert.equal(detects("blindsight", createToken(["BLINDED"]), target), true);
});

test("invisible creatures are only seen by some senses", () => {
    const target = createToken(["INVISIBLE"]);

    assert.equal(detects("basicSight", createToken(), target), false);
    assert.equal(detects("devilsSight", createToken(), target), false);
    assert.equal(detects("seeAll", createToken(), target), true);
    assert.equal(detects("blindsight", createToken(), target), true);
});

test("ethereal creatures", () => {
    const ethereal = createToken(["ETHEREAL"]);
    const material = createToken(["ETHEREAL", "MATERIAL"]);

    assert.equal(detects("basicSight", createToken(), ethereal), false);
    assert.equal(detects("basicSight", createToken(["ETHEREAL"]), ethereal), true);
    assert.equal(detects("basicSight", createToken(), material), true);
    assert.equal(detects("hearing", createToken(), material), false);
    assert.equal(detects("seeAll", createToken(), ethereal), true);
});

test("only sight detects notes and door controls", () => {
    for (const id of ["basicSight", "blindsight", "devilsSight", "seeAll"]) {
        assert.equal(detects(id, createToken(), null), true, id);
    }

    for (const id of ["hearing", "feelTremor", "detectMagic", "thermalVision", "seeInvisibility"]) {
        assert.equal(detects(id, createToken(), null), false, id);
    }
});

test("echolocation needs hearing", () => {
    assert.equal(detects("blindsight", createToken(["ECHOLOCATION"]), createToken()), true);
    assert.equal(detects("blindsight", createToken(["ECHOLOCATION", "DEAFENED"]), createToken()), false);
    assert.equal(detects("blindsight", createToken(["DEAFENED"]), createToken()), true);
});

test("creature types", () => {
    const undead = createToken([], { type: "undead" });

    assert.equal(detects("divineSense", createToken(), undead), true);
    assert.equal(detects("divineSense", createToken(), createToken()), false);
    assert.equal(detects("divineSense", createToken(), createToken(["REVENANCE"])), true);
    assert.equal(detects("lifeSense", createToken(), undead), false);
    assert.equal(detects("bloodSense", createToken(), undead), false);
    assert.equal(detects("bloodSense", createToken(), createToken(["BLEEDING"], { type: "undead" })), true);
});

test("darkness blocks senses depending on its priority", () => {
    canvas.effects.darknessSources = [{ priority: 0 }];

    const source = createToken();
    const target = createToken();

    assert.equal(detects("basicSight", source, target, { darkness: 0 }), false);
    assert.equal(detects("basicSight", createToken(["DEVILS_SIGHT"]), target, { darkness: 0 }), true);
    assert.equal(detects("devilsSight", source, target, { darkness: 0 }), true);
    assert.equal(detects("devilsSight", source, target, { darkness: 100 }), false);
    assert.equal(detects("seeAll", source, target, { darkness: 0 }), true);
    assert.equal(detects("seeAll", source, target, { darkness: 100 }), false);
    assert.equal(detects("blindsight", source, target, { darkness: 100 }), true);
    assert.equal(detects("lightPerception", source, target, { darkness: 0, lit: true }), false);
});

test("floors and walls block sight even if there is darkness", () => {
    canvas.effects.darknessSources = [{ priority: 0 }];

    for (const id of ["basicSight", "blindsight", "devilsSight", "seeAll"]) {
        assert.equal(detects(id, createToken(["DEVILS_SIGHT"]), createToken(), { floor: true }), false, id);
        assert.equal(detects(id, createToken(["DEVILS_SIGHT"]), createToken(), { wall: true }), false, id);
    }
});

test("See Invisibility needs another precise sense and changes nothing", () => {
    const target = createToken(["INVISIBLE", "ETHEREAL"]);
    const statuses = [...target.actor.statuses];
    const source = createToken([], { detectionModes: { seeInvisibility: Infinity, basicSight: 60 } });
    const { detectionModes } = source.document;

    // Freeze the statuses: they must not even be changed temporarily
    target.actor.statuses.delete = () => assert.fail("The statuses of the target must not be changed");

    assert.equal(detects("seeInvisibility", source, target), true);
    assert.equal(detects("seeInvisibility", source, target, { wall: true }), false);
    assert.equal(detects("seeInvisibility", source, createToken()), false);
    assert.equal(detects("seeInvisibility", createToken([], { detectionModes: { hearing: 60 } }), target), false);
    assert.equal(detects("basicSight", source, target), false);
    assert.deepEqual([...target.actor.statuses], statuses);
    assert.equal(source.document.detectionModes, detectionModes);
});

test("See Invisibility with Darkvision reveals Umbral Sight", () => {
    const target = createToken(["UMBRAL_SIGHT"]);
    const source = createToken([], { detectionModes: { seeInvisibility: Infinity, basicSight: 60 } });

    assert.equal(detects("basicSight", source, target), false);
    assert.equal(detects("seeInvisibility", source, target), true);
    assert.equal(detects("seeInvisibility", source, target, { wall: true }), false);
    assert.equal(detects("seeInvisibility", createToken([], { detectionModes: { seeInvisibility: Infinity } }), target), false);
});

test("Ethereal Sight doesn't reveal invisible creatures", () => {
    const source = createToken([], { detectionModes: { etherealSight: 60, basicSight: 60 } });

    assert.equal(detects("etherealSight", source, createToken(["ETHEREAL"])), true);
    assert.equal(detects("etherealSight", source, createToken(["ETHEREAL", "INVISIBLE"])), false);
});

test("changed statuses are noticed within the same task", () => {
    const source = createVisionSource(createToken());
    const target = createToken();

    assert.equal(detects("basicSight", source, target), true);
    target.actor.statuses.add("invisible");
    assert.equal(detects("basicSight", source, target), false);
});
