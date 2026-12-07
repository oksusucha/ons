import { useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Compass, Leaf } from "lucide-react";
import type { GeoCollection, GeoFeature, Store } from "../../types/domain";
import { REGIONS } from "../../types/domain";
import {
  boundsOf,
  cameraFor,
  groupAtCoordinates,
  pathOf,
  project,
  screenPoint,
} from "../../lib/geo";
import { InkLandmark } from "./InkLandmark";
import { MapControls } from "./MapControls";
interface Camera {
  x: number;
  y: number;
  k: number;
}
function useCamera(target: Camera) {
  const [camera, setCamera] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    const start = current.current;
    const began = performance.now();
    let frame = 0;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function update(now: number) {
      const t = reduce ? 1 : Math.min(1, (now - began) / 850);
      const ease = 1 - Math.pow(1 - t, 4);
      const c = {
        x: start.x + (target.x - start.x) * ease,
        y: start.y + (target.y - start.y) * ease,
        k: start.k + (target.k - start.k) * ease,
      };
      current.current = c;
      setCamera(c);
      if (t < 1) frame = requestAnimationFrame(update);
    }
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [target.x, target.y, target.k]);
  return camera;
}
export function NeighborhoodMap({
  country,
  boundaries,
  regionId,
  stores,
  selected,
  onSelect,
  onRegion,
}: {
  country: GeoCollection;
  boundaries: GeoCollection;
  regionId: string | null;
  stores: Store[];
  selected: string | undefined;
  onSelect: (s: Store) => void;
  onRegion: (id: string | null) => void;
}) {
  const [angle, setAngle] = useState(78),
    [zoom, setZoom] = useState(1),
    [pan, setPan] = useState({ x: 0, y: 0 }),
    [art, setArt] = useState(false),
    [group, setGroup] = useState<Store[] | null>(null);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(
    null,
  );
  const feature = boundaries.features.find(
    (f) => f.properties.adm_cd2 === regionId,
  );
  const target = useMemo(() => {
    const c = cameraFor(feature ? [feature] : country.features);
    return {
      k: c.k * zoom,
      x: 500 + (c.x - 500) * zoom + pan.x,
      y: 340 + (c.y - 340) * zoom + pan.y,
    };
  }, [feature, country, zoom, pan]);
  const camera = useCamera(target);
  const paths = useMemo(
    () =>
      new Map(
        [...country.features, ...boundaries.features].map((f) => [
          f,
          pathOf(f),
        ]),
      ),
    [country, boundaries],
  );
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setGroup(null);
  }, [regionId]);
  useEffect(() => {
    setGroup(null);
  }, [stores]);
  const selectedRegion = REGIONS.find((r) => r.id === regionId);
  const clustered = groupAtCoordinates(stores);
  const [x, y, x2, y2] = feature ? boundsOf([feature]) : [0, 0, 0, 0];
  const artPoint = screenPoint([(x + x2) / 2, y + (y2 - y) * 0.23], camera);
  function regionLabel(f: GeoFeature) {
    const b = boundsOf([f]);
    return screenPoint([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], camera);
  }
  return (
    <div className={`map-stage ${regionId ? "is-local" : ""}`}>
      <div className="map-caption">
        <span className="eyebrow">YOUR NEIGHBORHOOD, A LITTLE CLOSER</span>
        <h2>
          {selectedRegion ? selectedRegion.name : "가까운 곳에, 새로운 발견."}
        </h2>
        <p>
          {selectedRegion
            ? "작은 가게들이 모여 만드는 동네의 취향"
            : "위의 동네를 선택하고 작은 가게들을 만나보세요."}
        </p>
      </div>
      <div className="compass">
        <Compass size={24} strokeWidth={1} />
        <span>N</span>
      </div>
      <div className="map-perspective">
        <div
          className="map-plane"
          style={{ transform: `rotateX(${90 - angle}deg)` }}
        >
          <svg
            viewBox="0 0 1000 680"
            className="map-svg"
            role="group"
            aria-label={
              selectedRegion
                ? `${selectedRegion.name} 행정동 지도와 음식점`
                : "대한민국 지도"
            }
            onPointerDown={(e) => {
              if (
                e.target !== e.currentTarget &&
                !(e.target as Element).classList.contains("map-background")
              )
                return;
              drag.current = {
                x: e.clientX,
                y: e.clientY,
                px: pan.x,
                py: pan.y,
              };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!drag.current) return;
              const w = e.currentTarget.getBoundingClientRect().width;
              setPan({
                x: drag.current.px + ((e.clientX - drag.current.x) * 1000) / w,
                y: drag.current.py + ((e.clientY - drag.current.y) * 1000) / w,
              });
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
          >
            <defs>
              <filter
                id="region-shadow"
                x="-40%"
                y="-40%"
                width="180%"
                height="200%"
              >
                <feDropShadow
                  dx="0"
                  dy="16"
                  stdDeviation="12"
                  floodColor="#264535"
                  floodOpacity=".18"
                />
              </filter>
              <pattern
                id="map-grain"
                width="9"
                height="9"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="1" cy="1" r=".4" fill="#244f3e" opacity=".08" />
              </pattern>
            </defs>
            <rect
              width="1000"
              height="680"
              fill="transparent"
              className="map-background"
            />
            <g
              transform={`translate(${camera.x} ${camera.y}) scale(${camera.k})`}
              className={feature ? "country-muted" : "country-shapes"}
            >
              {country.features.map((f, i) => (
                <path
                  key={i}
                  d={paths.get(f)}
                  fill={
                    feature
                      ? "#e2e9e1"
                      : ["#d6e4d5", "#cbdccf", "#e0e8d8", "#d2dfcf"][i % 4]
                  }
                  stroke="#f5f7f3"
                  strokeWidth="1.4"
                  vectorEffect="non-scaling-stroke"
                  fillRule="evenodd"
                />
              ))}
            </g>
            {feature && (
              <>
                <g
                  transform={`translate(${camera.x} ${camera.y}) scale(${camera.k})`}
                  className="neighbors"
                >
                  {boundaries.features
                    .filter((f) => f !== feature)
                    .map((f) => (
                      <path
                        key={f.properties.adm_cd2}
                        d={paths.get(f)}
                        fill="#dce4d9"
                        stroke="#f5f7f3"
                        strokeWidth="1"
                        vectorEffect="non-scaling-stroke"
                        fillRule="evenodd"
                      />
                    ))}
                </g>
                {boundaries.features
                  .filter((f) => f !== feature)
                  .map((f) => {
                    const [lx, ly] = regionLabel(f);
                    return lx > 30 && lx < 970 && ly > 80 && ly < 620 ? (
                      <text
                        key={f.properties.adm_cd2}
                        x={lx}
                        y={ly}
                        textAnchor="middle"
                        className="neighbor-label"
                      >
                        {f.properties.adm_nm.split(" ").at(-1)}
                      </text>
                    ) : null;
                  })}
                <g
                  className="lifted-region"
                  style={{ filter: "url(#region-shadow)" }}
                >
                  <g transform="translate(0 -13)">
                    <g
                      transform={`translate(${camera.x} ${camera.y}) scale(${camera.k})`}
                    >
                      <path
                        d={paths.get(feature)}
                        fill="#6d9575"
                        transform={`translate(0 ${7 / camera.k})`}
                        fillRule="evenodd"
                      />
                      <path
                        d={paths.get(feature)}
                        fill="#c6dcc0"
                        stroke="#678967"
                        strokeWidth="1.8"
                        vectorEffect="non-scaling-stroke"
                        fillRule="evenodd"
                      />
                      <path
                        d={paths.get(feature)}
                        fill="url(#map-grain)"
                        fillRule="evenodd"
                      />
                    </g>
                    {art && <InkLandmark x={artPoint[0]} y={artPoint[1]} />}
                    {clustered.map((items) => {
                      const s = items[0];
                      const [mx, my] = screenPoint(
                        project(s.longitude, s.latitude),
                        camera,
                      );
                      const active = items.some((s) => s.id === selected);
                      return (
                        <g
                          key={s.id}
                          className={`store-pin ${active ? "active" : ""} ${s.chainStatus}`}
                          transform={`translate(${mx} ${my})`}
                          role="button"
                          tabIndex={0}
                          aria-label={
                            items.length > 1
                              ? `같은 위치의 가게 ${items.length}곳`
                              : s.name
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              items.length > 1 ? setGroup(items) : onSelect(s);
                            }
                          }}
                          onClick={() =>
                            items.length > 1 ? setGroup(items) : onSelect(s)
                          }
                        >
                          <circle r={active ? 23 : 19} className="pin-halo" />
                          <path
                            d="M0 5 C-3 0-13-9-13-17 A13 13 0 1 1 13-17 C13-9 3 0 0 5Z"
                            className="pin-body"
                          />
                          <text
                            textAnchor="middle"
                            y="-12"
                            className="pin-symbol"
                          >
                            {items.length > 1
                              ? items.length
                              : s.category === "카페"
                                ? "☕"
                                : "•"}
                          </text>
                          {(active || zoom > 1.3) && (
                            <g>
                              <rect
                                x="-56"
                                y="12"
                                width="112"
                                height="27"
                                rx="9"
                                fill="white"
                              />
                              <text
                                textAnchor="middle"
                                y="30"
                                className="pin-name"
                              >
                                {s.name}
                              </text>
                            </g>
                          )}
                        </g>
                      );
                    })}
                  </g>
                </g>
              </>
            )}
            {!feature && (
              <>
                <text x="690" y="370" className="sea-label">
                  동해
                </text>
                <text x="300" y="460" className="sea-label">
                  서해
                </text>
                {[
                  ["서울", 126.978, 37.566],
                  ["부산", 129.0756, 35.1796],
                  ["제주", 126.53, 33.38],
                ].map(([name, lng, lat]) => {
                  const [lx, ly] = screenPoint(
                    project(Number(lng), Number(lat)),
                    camera,
                  );
                  return (
                    <text key={name} x={lx} y={ly} className="city-label">
                      {name}
                    </text>
                  );
                })}
                <g
                  transform={`translate(${screenPoint(project(126.91, 37.66), camera).join(" ")})`}
                  role="button"
                  tabIndex={0}
                  aria-label="삼송1동 둘러보기"
                  onClick={() => onRegion(REGIONS[0].id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") onRegion(REGIONS[0].id);
                  }}
                  className="national-pin"
                >
                  <circle r="19" fill="#164e38" />
                  <circle r="7" fill="white" />
                  <rect
                    x="27"
                    y="-22"
                    width="156"
                    height="44"
                    rx="12"
                    fill="white"
                  />
                  <text
                    x="43"
                    y="5"
                    fill="#214c39"
                    fontSize="15"
                    fontWeight="700"
                  >
                    고양의 동네 만나기
                  </text>
                </g>
              </>
            )}
          </svg>
        </div>
      </div>
      {group && (
        <div className="coordinate-group">
          <div>
            <b>같은 위치의 가게 {group.length}곳</b>
            <button onClick={() => setGroup(null)} aria-label="묶음 닫기">
              ×
            </button>
          </div>
          {group.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                onSelect(s);
                setGroup(null);
              }}
            >
              <span>{s.name}</span>
              <small>{s.floor ?? "층 미확인"}</small>
            </button>
          ))}
        </div>
      )}
      <MapControls
        angle={angle}
        setAngle={setAngle}
        onZoom={(factor) =>
          setZoom((z) => Math.max(0.6, Math.min(3, z * factor)))
        }
        onReset={() => {
          setZoom(1);
          setPan({ x: 0, y: 0 });
        }}
        art={art}
        setArt={setArt}
      />
      <div className="map-legend">
        <span>
          <i className="legend-independent" />
          개인 가게
        </span>
        <span>
          <i className="legend-chain" />
          체인점
        </span>
        <span>
          <i className="legend-unknown" />
          미확인
        </span>
      </div>
      <div className="map-bottom-note">
        <Leaf size={14} />
        {feature
          ? "가게를 눌러 동네의 이야기를 만나보세요"
          : "동네의 모양을 따라, 나만의 가게를 발견하세요"}
      </div>
      <div className="map-source">
        경계: SGIS 기반 vuski/admdongkor (2026.10 가공본) · 전국 개요:
        southkorea-maps (2013)
        <br />
        화면 검증용 경계 · 최신 행안부 원본 대조 전
      </div>
      {feature && (
        <button className="back-country" onClick={() => onRegion(null)}>
          <MapPin size={15} />
          대한민국 전체 보기
        </button>
      )}
    </div>
  );
}
