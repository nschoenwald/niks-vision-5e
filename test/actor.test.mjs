import assert from "node:assert/strict";
import { test } from "node:test";
import { callHook } from "./stubs.mjs";
import ActorMixin from "../scripts/actor.mjs";

callHook("init");

const Actor = ActorMixin(class {
    statuses = new Set();

    constructor(data) {
        Object.assign(this, data);
    }

    prepareData() {
        this.statuses.clear();
        this.prepareDerivedData();
    }

    prepareDerivedData() {}

    getRollData() {
        return { skills: { prc: { passive: this.passive } } };
    }

    getDependentTokens() {
        return this.tokens;
    }
});

function createActor({ type = "npc", feats = [], special = "", passive = 14, darkvision = 60 } = {}) {
    let resets = 0;
    const actor = new Actor({
        type,
        passive,
        flags: {},
        items: feats.map(({ name, identifier }) => ({
            type: "feat", name, identifier, system: { description: { value: "" }, type: {} },
        })),
        appliedEffects: [],
        tokens: [{ sight: { enabled: true }, reset: () => resets++ }],
        system: {
            attributes: { senses: { units: "ft", special, ranges: { darkvision, truesight: 0, blindsight: 0, tremorsense: 0 } } },
            details: { type: {} },
            traits: { languages: { value: new Set(), custom: "" } },
        },
    });

    actor.prepareData();

    return { actor, getResets: () => resets };
}

const hasDevilsSight = (options) => createActor(options).actor.statuses.has(CONFIG.specialStatusEffects.DEVILS_SIGHT);

test("monsters with Devil's Sight are recognized with the 2024 rules", () => {
    assert.equal(hasDevilsSight(), false);
    assert.equal(hasDevilsSight({ feats: [{ name: "Devil Sight", identifier: "devil-sight" }] }), true);
    assert.equal(hasDevilsSight({ feats: [{ name: "Teufelssicht", identifier: "devils-sight" }] }), true);
    assert.equal(hasDevilsSight({ feats: [{ name: "Devil’s Sight", identifier: "" }] }), true);
    assert.equal(hasDevilsSight({ feats: [{ name: "Devil’s Sight (Devil Only)", identifier: "devils-sight" }] }), false);
    assert.equal(hasDevilsSight({ special: "(unimpeded by magical Darkness)" }), true);
});

test("warlocks get the Devil's Sight sense", () => {
    const { actor } = createActor({ type: "character", feats: [{ name: "Devil's Sight", identifier: "devils-sight" }] });

    assert.equal(actor.detectionModes.devilsSight, 120);
});

test("the hearing range is calculated only when it is needed", () => {
    const { Roll } = foundry.dice;

    Roll.evaluations = 0;

    const { actor, getResets } = createActor({ passive: 21 });

    actor.prepareData();
    assert.equal(Roll.evaluations, 0);
    assert.equal(getResets(), 0);
    assert.ok("hearing" in actor.detectionModes);
    assert.equal(actor.detectionModes.hearing, 42.5);
    assert.equal(actor.detectionModes.hearing, 42.5);
    assert.equal(Roll.evaluations, 1);

    // Once it was read, changes reset the tokens
    actor.prepareData();
    assert.equal(getResets(), 0);
    actor.passive = 10;
    actor.prepareData();
    assert.equal(getResets(), 1);
    assert.equal(actor.detectionModes.hearing, 15);
});

test("changed senses reset the tokens", () => {
    const { actor, getResets } = createActor();

    actor.system.attributes.senses.ranges.darkvision = 0;
    actor.prepareData();
    assert.equal(getResets(), 1);
    assert.equal("basicSight" in actor.detectionModes, false);
});
