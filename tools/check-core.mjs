/**
 * Report which Foundry VTT and D&D 5e methods that this module replaces or copies have changed.
 *
 *     npm run check:core                                  Compare the newest local sources with the baseline
 *     npm run check:core -- --update                      Accept them as the new baseline
 *     npm run check:core -- <foundry folder> <dnd5e folder>
 *
 * The baseline only contains hashes. After a change, compare the old and the new method, adopt what is relevant, and
 * then update the baseline.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const BASELINE = join(ROOT, "tools", "core-baseline.json");

/** The methods by source, file, and class. */
const METHODS = {
    foundry: {
        "client/canvas/groups/visibility.mjs": {
            CanvasVisibility: ["testVisibility", "_createVisibilityTestConfig"],
        },
        "client/canvas/perception/detection-mode.mjs": {
            DetectionMode: ["testVisibility", "_canDetect", "_testPoint", "_testLOS", "_testCollision", "_testAngle", "_testRange"],
        },
        "client/canvas/perception/detection-modes/darkvision.mjs": {
            DetectionModeDarkvision: ["_canDetect"],
        },
        "client/canvas/perception/detection-modes/light-perception.mjs": {
            DetectionModeLightPerception: ["_canDetect", "_testPoint"],
        },
        "client/canvas/sources/point-vision-source.mjs": {
            PointVisionSource: ["isBlinded", "lightRadius", "radius", "#updateBlindedState", "_createShapes", "_updateVisionMode",
                "_getPolygonConfiguration", "_createLightPolygon", "_createRestrictedPolygon", "#createConstrainedPolygon"],
        },
        "client/canvas/placeables/token.mjs": {
            Token: ["isVisible", "_isLightSource", "initializeVisionSource", "_getVisionBlindedStates", "_getVisionSourceData",
                "_isVisionSource", "_onApplyStatusEffect", "_renderDetectionFilter", "_draw", "_clear", "_refreshVisibility",
                "_refreshState", "_refreshSize", "_getBorderColor"],
        },
        "client/documents/token.mjs": {
            TokenDocument: ["prepareData", "prepareBaseData", "_prepareDetectionModes", "applyActiveEffects", "hasStatusEffect"],
        },
        "client/documents/actor.mjs": {
            Actor: ["prepareData", "_clearData", "applyActiveEffects"],
        },
        "client/applications/sidebar/tabs/combat-tracker.mjs": {
            CombatTracker: ["_isTokenVisible"],
        },
    },
    dnd5e: {
        "dnd5e.mjs": {
            TokenConfig5e: ["_onRender", "_applySenseSyncNotice"],
            PrototypeTokenConfig5e: ["_onRender"],
            TokenDocument5e: ["_prepareDetectionModes", "_applySenseVision", "computeSenseOverrides", "_onRelatedUpdate"],
        },
    },
};

/**
 * Find the newest folder with the prefix next to this repository.
 * @param {string} prefix
 * @returns {string | undefined}
 */
function findNewest(prefix) {
    const parent = join(ROOT, "..");
    const [name] = readdirSync(parent)
        .filter((folder) => folder.startsWith(prefix) && /^\d+(\.\d+)*$/.test(folder.slice(prefix.length)))
        .sort((a, b) => b.localeCompare(a, "en", { numeric: true }));

    return name && join(parent, name);
}

/**
 * Get the source text of a method. Relies on the consistent indentation of both code bases.
 * @param {string} source
 * @param {string} className
 * @param {string} method
 * @returns {string | null}
 */
function extractMethod(source, className, method) {
    const classStart = source.search(new RegExp(`^(export default )?class ${className}\\b`, "m"));

    if (classStart < 0) {
        return null;
    }

    const body = source.slice(classStart, source.indexOf("\n}\n", classStart) + 1);
    const start = body.search(new RegExp(`^  (static )?(async )?(get )?${method}\\(.*\\{$`, "m"));

    return start < 0 ? null : body.slice(start, body.indexOf("\n  }\n", start));
}

const args = process.argv.slice(2);
const isUpdate = args.includes("--update");
const [foundryPath = findNewest("FoundryVTT-Node-14."), dnd5ePath = findNewest("dnd5e-release-")]
    = args.filter((arg) => !arg.startsWith("--"));
const folders = { foundry: foundryPath, dnd5e: dnd5ePath };
const hashes = {};

for (const [name, files] of Object.entries(METHODS)) {
    if (!folders[name] || !existsSync(folders[name])) {
        console.error(`The ${name} source was not found. Pass the folders of Foundry VTT and D&D 5e as arguments.`);
        process.exit(2);
    }

    console.log(`${name}: ${folders[name]}`);

    for (const [file, classes] of Object.entries(files)) {
        const path = join(folders[name], file);
        const source = existsSync(path) ? readFileSync(path, "utf8").replaceAll("\r\n", "\n") : "";

        for (const [className, methods] of Object.entries(classes)) {
            for (const method of methods) {
                const text = extractMethod(source, className, method);

                hashes[`${name}: ${className}.${method}`] = text && createHash("sha256").update(text).digest("hex").slice(0, 16);
            }
        }
    }
}

const missing = Object.keys(hashes).filter((key) => !hashes[key]);

if (isUpdate) {
    if (missing.length) {
        console.error(`The baseline was not updated. Not found:\n  ${missing.join("\n  ")}`);
        process.exit(1);
    }

    writeFileSync(BASELINE, `${JSON.stringify(hashes, null, 4)}\n`);
    console.log(`Saved the hashes of ${Object.keys(hashes).length} methods.`);
} else {
    const baseline = JSON.parse(readFileSync(BASELINE, "utf8"));
    const changed = Object.keys(hashes).filter((key) => hashes[key] && hashes[key] !== baseline[key]);

    for (const key of changed) {
        console.log(`  changed  ${key}`);
    }

    for (const key of missing) {
        console.log(`  missing  ${key}`);
    }

    if (changed.length || missing.length) {
        process.exitCode = 1;
    } else {
        console.log(`All ${Object.keys(hashes).length} methods are unchanged.`);
    }
}
