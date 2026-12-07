import { Search, SlidersHorizontal } from "lucide-react";
import type { Filter } from "../../types/domain";
const filters: [Filter, string][] = [
  ["all", "전체"],
  ["independent", "개인 가게"],
  ["chain", "체인점"],
  ["direct", "직영점"],
  ["franchise", "가맹점"],
  ["unknown", "미확인"],
];
export function StoreFilters({
  filter,
  setFilter,
  category,
  setCategory,
  query,
  setQuery,
}: {
  filter: Filter;
  setFilter: (f: Filter) => void;
  category: string;
  setCategory: (s: string) => void;
  query: string;
  setQuery: (s: string) => void;
}) {
  return (
    <div className="filters">
      <label className="search-box">
        <Search size={18} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="가게 이름, 음식으로 찾기"
          aria-label="가게 검색"
        />
        {query && (
          <button onClick={() => setQuery("")} aria-label="검색어 지우기">
            ×
          </button>
        )}
      </label>
      <div className="filter-label">
        <SlidersHorizontal size={14} />
        <span>가게 형태</span>
      </div>
      <div className="filter-chips" aria-label="가게 형태 필터">
        {filters.map(([id, label]) => (
          <button
            key={id}
            aria-pressed={filter === id}
            className={filter === id ? "active" : ""}
            onClick={() => setFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="categories" aria-label="음식 종류">
        {[
          "전체",
          "한식",
          "일식",
          "양식",
          "카페",
          "베이커리",
          "분식",
          "치킨",
        ].map((c) => (
          <button
            aria-pressed={category === c}
            className={category === c ? "active" : ""}
            key={c}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}
