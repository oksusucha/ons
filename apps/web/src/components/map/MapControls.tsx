import { Minus, Plus, RotateCcw, Mountain } from "lucide-react";
export function MapControls({
  angle,
  setAngle,
  onZoom,
  onReset,
  art,
  setArt,
}: {
  angle: number;
  setAngle: (v: number) => void;
  onZoom: (v: number) => void;
  onReset: () => void;
  art: boolean;
  setArt: (v: boolean) => void;
}) {
  return (
    <>
      <div className="map-zoom">
        <button aria-label="확대" onClick={() => onZoom(1.25)}>
          <Plus size={19} />
        </button>
        <button aria-label="축소" onClick={() => onZoom(0.8)}>
          <Minus size={19} />
        </button>
        <button aria-label="지도 위치 초기화" onClick={onReset}>
          <RotateCcw size={17} />
        </button>
      </div>
      <div className="map-settings">
        <label>
          <span>보는 각도</span>
          <input
            aria-label="지도 보는 각도"
            type="range"
            min="75"
            max="90"
            value={angle}
            onChange={(e) => setAngle(Number(e.target.value))}
          />
          <b>{angle}°</b>
        </label>
        <button
          className={art ? "active" : ""}
          aria-pressed={art}
          onClick={() => setArt(!art)}
        >
          <Mountain size={17} />
          수묵 풍경
        </button>
      </div>
    </>
  );
}
