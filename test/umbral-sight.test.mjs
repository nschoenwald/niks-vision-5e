import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { callHook, settings } from "./stubs.mjs";

const { updateActor } = await import("../scripts/umbral-sight.mjs");

callHook("init");
settings["niks-vision-5e.umbralSightEffect"] = true;
CONST.DOCUMENT_OWNERSHIP_LEVELS = { OWNER: 3 };
CONST.ACTIVE_EFFECT_SHOW_ICON = { ALWAYS: 2 };
game.i18n = { localize: (key) => key };

let gm, player, scene, other, token, actor;

beforeEach(() => {
    settings["niks-vision-5e.umbralSightEffect"] = true;
    gm = { role: 4, active: true, viewedScene: "a", viewedLevel: "1" };
    player = { role: 1, active: true, viewedScene: "a", viewedLevel: "1" };

    const users = [gm, player];

    game.user = gm;
    game.users = {
        filter: (f) => users.filter(f),
        getDesignatedUser: (f) => users.filter(f).sort((a, b) => b.role - a.role)[0] ?? null,
    };
    scene = { id: "a", active: true, tokens: [] };
    other = { id: "b", active: false, tokens: [] };
    game.scenes = new Map([["a", scene], ["b", other]]);
    actor = {
        id: "x",
        uuid: "Actor.x",
        items: [],
        effects: [],
        statuses: new Set([CONFIG.specialStatusEffects.UMBRAL_SIGHT]),
        testUserPermission: () => true,
        async createEmbeddedDocuments(_type, data) {
            this.effects.push(...data.map((d, i) => ({ id: `e${i}`, ...d })));
        },
        async deleteEmbeddedDocuments(_type, ids) {
            this.effects = this.effects.filter((effect) => !ids.includes(effect.id));
        },
    };
    token = createToken(scene);
});

function createToken(parent) {
    const token = {
        parent,
        level: "1",
        actorLink: true,
        actorId: "x",
        points: [{}, {}],
        getVisibilityTestPoints() {
            return this.points;
        },
        hasStatusEffect: (id) => actor.statuses.has(id),
    };

    parent.tokens.push(token);

    return token;
}

test("The effect follows the lighting", async () => {
    await updateActor(actor);
    await updateActor(actor);
    assert.equal(actor.effects.length, 1);
    token.points[1].lit = true;
    await updateActor(actor);
    assert.equal(actor.effects.length, 0);
});

test("A burning creature is visible", async () => {
    actor.statuses.add(CONFIG.specialStatusEffects.BURNING);
    await updateActor(actor);
    assert.equal(actor.effects.length, 0);
});

test("Creatures without Umbral Sight get no effect and lose an existing one", async () => {
    await updateActor(actor);
    actor.statuses.clear();
    await updateActor(actor);
    assert.equal(actor.effects.length, 0);
    await updateActor(actor);
    assert.equal(actor.effects.length, 0);
});

test("Turning the setting off removes the effect", async () => {
    await updateActor(actor);
    settings["niks-vision-5e.umbralSightEffect"] = false;
    await updateActor(actor);
    assert.equal(actor.effects.length, 0);
});

test("The owner takes over while the GM views another scene or level", async () => {
    game.user = player;
    await updateActor(actor);
    assert.equal(actor.effects.length, 0);
    gm.viewedLevel = "2";
    await updateActor(actor);
    assert.equal(actor.effects.length, 1);
});

test("A token in the active scene takes precedence", async () => {
    gm.viewedScene = "b";
    createToken(other).points[0].lit = true;
    await updateActor(actor);
    assert.equal(actor.effects.length, 0);
    game.user = player;
    await updateActor(actor);
    assert.equal(actor.effects.length, 1);
});

test("The effect is removed without a token, and duplicates are cleaned up", async () => {
    await updateActor(actor);
    actor.effects.push({ ...actor.effects[0], id: "duplicate" });
    await updateActor(actor);
    assert.equal(actor.effects.length, 1);
    scene.tokens.length = 0;
    await updateActor(actor);
    assert.equal(actor.effects.length, 0);
});
