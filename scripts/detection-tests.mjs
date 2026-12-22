/**
 * @typedef {object} DetectionTest
 * @property {foundry.canvas.perception.DetectionMode} detectionMode
 * @property {foundry.canvas.sources.PointVisionSource} visionSource
 * @property {{ range: number; enabled: boolean }} mode
 * @property {number} rank    Important first, then precise, then the token's primary detection mode.
 * @property {number} sort
 */

/**
 * The sorted detection tests of vision sources keyed by the detection modes of the source's token.
 * @type {WeakMap<object, { visionSource: foundry.canvas.sources.PointVisionSource; primary: string; tests: DetectionTest[]; preciseSightTests: DetectionTest[] }>}
 */
const DETECTION_TESTS = new WeakMap();

/**
 * Invalidate the cached detection tests of the given detection modes.
 * Must be called whenever the detection modes are modified in place.
 * @param {object} detectionModes
 */
export function invalidateDetectionTests(detectionModes) {
    DETECTION_TESTS.delete(detectionModes);
}

/**
 * @param {DetectionTest} test1
 * @param {DetectionTest} test2
 * @returns {number}
 */
export function compareDetectionTests(test1, test2) {
    return test1.rank - test2.rank || test1.sort - test2.sort;
}

/**
 * Get the cached detection tests of the vision source.
 * @param {foundry.canvas.sources.PointVisionSource} visionSource
 * @returns {{ tests: DetectionTest[]; preciseSightTests: DetectionTest[] }}
 */
function getCachedTests(visionSource) {
    const document = visionSource.object.document;
    const detectionModes = document.detectionModes;
    const primary = document.sight.detectionMode;
    const cached = DETECTION_TESTS.get(detectionModes);

    if (cached && cached.visionSource === visionSource && cached.primary === primary) {
        return cached;
    }

    const tests = [];

    for (const [id, mode] of document._getDetectionModes()) {
        const detectionMode = CONFIG.Canvas.detectionModes[id];

        if (!detectionMode) {
            continue;
        }

        tests.push({
            detectionMode,
            visionSource,
            mode,
            rank: (detectionMode.important ? 0 : 4) + (detectionMode.imprecise ? 2 : 0) + (detectionMode.id === primary ? 0 : 1),
            sort: detectionMode.sort ?? 0,
        });
    }

    tests.sort(compareDetectionTests);

    const { SIGHT } = foundry.canvas.perception.DetectionMode.DETECTION_TYPES;
    const preciseSightTests = tests.filter(({ detectionMode }) => detectionMode.type === SIGHT && !detectionMode.imprecise);
    const entry = { visionSource, primary, tests, preciseSightTests };

    DETECTION_TESTS.set(detectionModes, entry);

    return entry;
}

/**
 * Get the sorted detection tests of the vision source.
 * @param {foundry.canvas.sources.PointVisionSource} visionSource
 * @returns {DetectionTest[]}
 */
export function getDetectionTests(visionSource) {
    return getCachedTests(visionSource).tests;
}

/**
 * Get the sorted detection tests of the vision source that see the target precisely.
 * @param {foundry.canvas.sources.PointVisionSource} visionSource
 * @returns {DetectionTest[]}
 */
export function getPreciseSightTests(visionSource) {
    return getCachedTests(visionSource).preciseSightTests;
}
