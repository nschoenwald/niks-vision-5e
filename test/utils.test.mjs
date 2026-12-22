import assert from "node:assert/strict";
import { test } from "node:test";
import { Matcher, convertUnits, fromFeet, toFeet } from "../scripts/utils.mjs";

test("units are converted there and back", () => {
    for (const units of ["in", "ft", "yd", "mi", "mm", "cm", "dm", "m", "km"]) {
        assert.ok(Math.abs(toFeet(fromFeet(60, units), units) - 60) < 1e-9, units);
    }

    assert.equal(convertUnits(60, "ft", "m"), 18);
    assert.equal(convertUnits(1, "mi", "ft"), 5280);
});

test("names match exactly, ignoring case", () => {
    const matcher = new Matcher({ sight: [["Devil", ["'", "’"], "s Sight"]], magic: "Sense Magic" });

    assert.equal(matcher.match("devil’s sight"), "sight");
    assert.equal(matcher.match("Sense Magic"), "magic");
    assert.equal(matcher.match("Greater Sense Magic"), undefined);
    assert.throws(() => new Matcher({ a: "Same", b: "same" }), /Duplicate/);
});
