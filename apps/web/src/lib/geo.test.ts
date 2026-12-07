import { it, expect } from "vitest";
import {
  project,
  cameraFor,
  screenPoint,
  groupAtCoordinates,
  pathOf,
} from "./geo";
import type { GeoFeature } from "../types/domain";
const f: GeoFeature = {
  type: "Feature",
  properties: {},
  geometry: {
    type: "Polygon",
    coordinates: [
      [
        [126.9, 37.6],
        [126.92, 37.6],
        [126.92, 37.62],
        [126.9, 37.62],
        [126.9, 37.6],
      ],
    ],
  },
};
it("경계 중심과 점포가 같은 화면 좌표 변환을 사용한다", () => {
  const c = cameraFor([f]);
  const a = screenPoint(project(126.9, 37.6), c),
    b = screenPoint(project(126.92, 37.62), c);
  expect((a[0] + b[0]) / 2).toBeCloseTo(500);
  expect((a[1] + b[1]) / 2).toBeCloseTo(340);
  expect(pathOf(f)).toMatch(/^M/);
});
it("동일 좌표의 층별 점포만 묶는다", () =>
  expect(
    groupAtCoordinates([
      { longitude: 126.9, latitude: 37.6 },
      { longitude: 126.9, latitude: 37.6 },
      { longitude: 126.91, latitude: 37.6 },
    ]).map((a) => a.length),
  ).toEqual([2, 1]));
