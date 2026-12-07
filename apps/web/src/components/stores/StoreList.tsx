import { Bookmark, Coffee, Utensils, MapPin, Search } from "lucide-react";
import type { Store } from "../../types/domain";
import { StoreBadge } from "./StoreBadge";
export function StoreList({
  stores,
  selectedId,
  onSelect,
  favorites,
  onFavorite,
}: {
  stores: Store[];
  selectedId?: string;
  onSelect: (s: Store) => void;
  favorites: string[];
  onFavorite: (id: string) => void;
}) {
  if (!stores.length)
    return (
      <div className="empty-state">
        <Search size={30} />
        <b>조건에 맞는 가게가 없어요</b>
        <p>다른 필터를 선택하거나 검색어를 바꿔보세요.</p>
      </div>
    );
  return (
    <div className="store-list">
      {stores.map((s) => (
        <article
          key={s.id}
          className={`store-card ${selectedId === s.id ? "selected" : ""}`}
        >
          <button className="store-main" onClick={() => onSelect(s)}>
            <span
              className={`store-art art-${s.category === "카페" ? "cafe" : s.category === "베이커리" ? "bakery" : "food"}`}
            >
              {s.category === "카페" ? (
                <Coffee size={28} strokeWidth={1.4} />
              ) : (
                <Utensils size={27} strokeWidth={1.4} />
              )}
            </span>
            <span className="store-copy">
              <span className="store-meta">
                {s.category}
                <StoreBadge store={s} />
              </span>
              <strong>{s.name}</strong>
              <span className="store-address">
                <MapPin size={12} />
                {s.floor ?? "층 미확인"} · {s.building ?? "건물 미확인"}
              </span>
            </span>
          </button>
          <button
            className={`favorite icon-button ${favorites.includes(s.id) ? "saved" : ""}`}
            aria-label={`${s.name} ${favorites.includes(s.id) ? "저장 취소" : "저장"}`}
            aria-pressed={favorites.includes(s.id)}
            onClick={() => onFavorite(s.id)}
          >
            <Bookmark
              size={18}
              fill={favorites.includes(s.id) ? "currentColor" : "none"}
            />
          </button>
        </article>
      ))}
    </div>
  );
}
