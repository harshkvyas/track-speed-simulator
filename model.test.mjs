import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { baseline, prepareCircuit, simulate } from "./site/model.mjs";

for (const id of ["monza", "silverstone", "suzuka"]) {
  test(`${id} closes the lap and respects acceleration, braking and grip limits`, async () => {
    const { features: [feature] } = JSON.parse(await readFile(new URL(`./site/data/${id}.geojson`, import.meta.url)));
    const points = prepareCircuit(feature);
    const lap = simulate(points);
    assert.ok(Math.abs(lap.length - feature.properties.length) < feature.properties.length * .08);
    assert.ok(lap.seconds > 60 && lap.seconds < 240);
    assert.equal(lap.samples.at(-1).kph, lap.samples[0].kph);
    points.forEach(({ ds, curvature }, i) => {
      const speed = lap.samples[i].kph / 3.6;
      const next = lap.samples[i + 1].kph / 3.6;
      assert.ok(speed ** 2 * curvature <= baseline.gripG * 9.80665 + 1e-8);
      assert.ok(next ** 2 - speed ** 2 <= 2 * baseline.acceleration * ds + 1e-8);
      assert.ok(speed ** 2 - next ** 2 <= 2 * baseline.braking * ds + 1e-8);
    });
    assert.ok(simulate(points, { ...baseline, gripG: .8 }).seconds > lap.seconds);
    assert.ok(simulate(points, { ...baseline, topKph: 100 }).peakKph <= 100);
  });
}
