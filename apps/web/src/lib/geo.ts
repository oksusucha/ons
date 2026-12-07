import type { GeoFeature } from "../types/domain";
export type Point = [number, number];
// All boundaries and store coordinates pass through the same Web Mercator projection.
export function project(longitude: number, latitude: number): Point {
  const r = Math.PI / 180;
  return [
    longitude * r * 6378.137,
    -Math.log(
      Math.tan(Math.PI / 4 + (Math.max(-85, Math.min(85, latitude)) * r) / 2),
    ) * 6378.137,
  ];
}
export function polygons(feature: GeoFeature): number[][][][] {
  return feature.geometry.type === "Polygon"
    ? [feature.geometry.coordinates as number[][][]]
    : (feature.geometry.coordinates as number[][][][]);
}
export function pathOf(feature: GeoFeature) {
  return polygons(feature)
    .map((polygon) =>
      polygon
        .map(
          (ring) =>
            ring
              .map(
                (p, i) =>
                  `${i ? "L" : "M"}${project(p[0], p[1])
                    .map((n) => n.toFixed(4))
                    .join(",")}`,
              )
              .join("") + "Z",
        )
        .join(""),
    )
    .join("");
}
export function boundsOf(
  features: GeoFeature[],
): [number, number, number, number] {
  const pts = features.flatMap((f) =>
    polygons(f).flatMap((p) =>
      p.flatMap((r) => r.map((c) => project(c[0], c[1]))),
    ),
  );
  return [
    Math.min(...pts.map((p) => p[0])),
    Math.min(...pts.map((p) => p[1])),
    Math.max(...pts.map((p) => p[0])),
    Math.max(...pts.map((p) => p[1])),
  ];
}
export function cameraFor(features: GeoFeature[], width = 1000, height = 680) {
  const [x, y, x2, y2] = boundsOf(features);
  const k = Math.min(
    (width * 0.73) / Math.max(0.001, x2 - x),
    (height * 0.72) / Math.max(0.001, y2 - y),
  );
  return {
    k,
    x: width / 2 - ((x + x2) / 2) * k,
    y: height / 2 - ((y + y2) / 2) * k,
  };
}
export function screenPoint(
  p: Point,
  c: { x: number; y: number; k: number },
): Point {
  return [p[0] * c.k + c.x, p[1] * c.k + c.y];
}
export function groupAtCoordinates<
  T extends { longitude: number; latitude: number },
>(stores: T[]) {
  const groups = new Map<string, T[]>();
  stores.forEach((s) => {
    const key = `${s.longitude.toFixed(6)},${s.latitude.toFixed(6)}`;
    groups.set(key, [...(groups.get(key) ?? []), s]);
  });
  return [...groups.values()];
}
