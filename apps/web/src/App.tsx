import { useEffect, useMemo, useState } from "react";
import { Bookmark, Map, MapPin, Leaf, Info, X } from "lucide-react";
import type { Filter, Store } from "./types/domain";
import { REGIONS } from "./types/domain";
import { repository, isDemo } from "./services/repository";
import { useAsync } from "./hooks/useAsync";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { filterStores } from "./lib/stores";
import { StoreFilters } from "./components/stores/StoreFilters";
import { StoreList } from "./components/stores/StoreList";
import { StoreDetail } from "./components/stores/StoreDetail";
import { NeighborhoodMap } from "./components/map/NeighborhoodMap";
import {
  MapSkeleton,
  StoreListSkeleton,
  ErrorState,
} from "./components/ui/Skeleton";
import { Modal } from "./components/ui/Modal";
function regionFromUrl() {
  const id = new URLSearchParams(location.search).get("region");
  return REGIONS.some((r) => r.id === id) ? id : null;
}
export default function App() {
  const [regionId, setRegionId] = useState<string | null>(regionFromUrl),
    [filter, setFilter] = useState<Filter>("all"),
    [category, setCategory] = useState("전체"),
    [query, setQuery] = useState(""),
    [selected, setSelected] = useState<Store | null>(null),
    [favorites, setFavorites] = useLocalStorage<string[]>("ons:favorites", []),
    [savedOnly, setSavedOnly] = useState(false),
    [about, setAbout] = useState(false),
    [notice, setNotice] = useState("");
  const boundaries = useAsync(repository.boundaries, []),
    country = useAsync(repository.country, []),
    stores = useAsync(
      (signal) =>
        regionId ? repository.stores(regionId, signal) : Promise.resolve([]),
      [regionId],
    );
  const visible = useMemo(
    () =>
      filterStores(
        stores.data ?? [],
        filter,
        category,
        query,
        savedOnly ? favorites : undefined,
      ),
    [stores.data, filter, category, query, savedOnly, favorites],
  );
  function chooseRegion(id: string | null) {
    setRegionId(id);
    setSelected(null);
    setQuery("");
    setFilter("all");
    setCategory("전체");
    const url = new URL(location.href);
    id ? url.searchParams.set("region", id) : url.searchParams.delete("region");
    url.searchParams.delete("store");
    history.pushState(null, "", url);
  }
  useEffect(() => {
    const pop = () => {
      setRegionId(regionFromUrl());
      setSelected(null);
    };
    addEventListener("popstate", pop);
    return () => removeEventListener("popstate", pop);
  }, []);
  useEffect(() => {
    if (selected && !visible.some((s) => s.id === selected.id))
      setSelected(null);
  }, [visible, selected]);
  function select(s: Store) {
    setSelected(s);
    const url = new URL(location.href);
    url.searchParams.set("store", s.id);
    history.replaceState(null, "", url);
  }
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("store");
    const found = stores.data?.find((s) => s.id === id);
    if (found) setSelected(found);
  }, [stores.data]);
  function favorite(id: string) {
    try {
      setFavorites(
        favorites.includes(id)
          ? favorites.filter((x) => x !== id)
          : [...favorites, id],
      );
    } catch (e) {
      setNotice((e as Error).message);
    }
  }
  const region = REGIONS.find((r) => r.id === regionId);
  const mapError = boundaries.error || country.error;
  return (
    <div className="app">
      <header className="header">
        <button
          className="brand"
          onClick={() => chooseRegion(null)}
          aria-label="우리동네가게 홈"
        >
          <span className="brand-icon">
            <MapPin size={23} strokeWidth={1.8} />
          </span>
          <span>
            우리동네<span className="brand-light">가게</span>
            <small>가까운 곳의 새로운 발견</small>
          </span>
        </button>
        <nav aria-label="주 메뉴">
          <button
            className={!savedOnly ? "nav-active" : ""}
            onClick={() => setSavedOnly(false)}
          >
            <Map size={17} />
            동네 둘러보기
          </button>
          <button
            className={savedOnly ? "nav-active" : ""}
            onClick={() => {
              setSavedOnly(true);
              if (!regionId) chooseRegion(REGIONS[0].id);
            }}
          >
            <Bookmark size={17} />
            저장한 가게<span className="count">{favorites.length}</span>
          </button>
        </nav>
        <button className="about-button" onClick={() => setAbout(true)}>
          <Info size={17} />
          <span>프로젝트 소개</span>
        </button>
      </header>
      <div className="region-bar">
        <span className="region-label">
          <MapPin size={15} />
          오늘은 어느 동네로 갈까요?
        </span>
        <div className="region-presets">
          <button
            className={!regionId ? "active" : ""}
            aria-pressed={!regionId}
            onClick={() => chooseRegion(null)}
          >
            대한민국
          </button>
          {REGIONS.map((r) => (
            <button
              key={r.id}
              className={regionId === r.id ? "active" : ""}
              aria-pressed={regionId === r.id}
              onClick={() => chooseRegion(r.id)}
            >
              {r.name}
            </button>
          ))}
        </div>
        <span className="region-area">경기도 고양시 덕양구</span>
      </div>
      <main className={`workspace ${selected ? "has-detail" : ""}`}>
        <section className="explorer" aria-label="동네 가게 탐색">
          <div className="explorer-heading">
            <span className="eyebrow">NEIGHBORHOOD EXPLORER</span>
            <h1>
              {savedOnly
                ? "저장한 동네의 취향"
                : region
                  ? `${region.name}의 작은 가게들`
                  : "우리 동네를 만나보세요"}
            </h1>
            <p>
              {region?.caption ?? "익숙한 동네에도, 아직 모르는 가게가 있어요."}
            </p>
          </div>
          {isDemo && (
            <div className="demo-banner">
              <span>PREVIEW</span>실제 경계 · 가상 점포 데이터
            </div>
          )}
          {regionId ? (
            <>
              <StoreFilters
                categories={[
                  ...new Set((stores.data ?? []).map((s) => s.category)),
                ].sort((a, b) => a.localeCompare(b, "ko"))}
                filter={filter}
                setFilter={setFilter}
                category={category}
                setCategory={setCategory}
                query={query}
                setQuery={setQuery}
              />
              <div className="list-heading">
                <span>
                  {savedOnly ? "이 동네에 저장한 가게" : "발견한 가게"}{" "}
                  <b>{visible.length}</b>
                </span>
                <small>개인 가게 우선</small>
              </div>
              {stores.loading ? (
                <StoreListSkeleton />
              ) : stores.error ? (
                <ErrorState message={stores.error} retry={stores.retry} />
              ) : (
                <StoreList
                  stores={visible}
                  selectedId={selected?.id}
                  onSelect={select}
                  favorites={favorites}
                  onFavorite={favorite}
                />
              )}
            </>
          ) : (
            <div className="welcome-card">
              <span className="welcome-icon">
                <Leaf size={34} strokeWidth={1.3} />
              </span>
              <h2>
                작은 발견이
                <br />
                동네를 특별하게.
              </h2>
              <p>
                동네를 고르면 그 안의 가게들이
                <br />
                하나씩 모습을 드러냅니다.
              </p>
              <button
                className="primary"
                onClick={() => chooseRegion(REGIONS[0].id)}
              >
                삼송1동 둘러보기
              </button>
              <div className="welcome-stats">
                <span>
                  <b>3</b>둘러볼 동네
                </span>
                <span>
                  <b>SVG</b>직접 그린 지도
                </span>
              </div>
            </div>
          )}
          <div className="explorer-footer">
            <Leaf size={14} />
            동네의 작은 가게를 먼저 발견합니다.
          </div>
        </section>
        <section className="map-container" aria-label="지도">
          {boundaries.loading || country.loading ? (
            <MapSkeleton />
          ) : mapError ? (
            <ErrorState
              message={mapError}
              retry={() => {
                boundaries.retry();
                country.retry();
              }}
            />
          ) : boundaries.data && country.data ? (
            <NeighborhoodMap
              country={country.data}
              boundaries={boundaries.data}
              regionId={regionId}
              stores={visible}
              selected={selected?.id}
              onSelect={select}
              onRegion={chooseRegion}
            />
          ) : null}
        </section>
        {selected && (
          <StoreDetail
            key={selected.id}
            store={selected}
            saved={favorites.includes(selected.id)}
            onFavorite={() => favorite(selected.id)}
            onClose={() => {
              setSelected(null);
              const url = new URL(location.href);
              url.searchParams.delete("store");
              history.replaceState(null, "", url);
            }}
          />
        )}
      </main>
      {notice && (
        <div className="toast" role="alert">
          {notice}
          <button aria-label="알림 닫기" onClick={() => setNotice("")}>
            <X size={16} />
          </button>
        </div>
      )}
      {about && (
        <Modal title="우리동네가게" onClose={() => setAbout(false)}>
          <p>
            도로와 건물 대신, 동네의 모양과 작은 가게에 집중합니다. SVG 지도
            위에서 개인 가게와 체인·직영·가맹점을 나눠 탐색해 보세요.
          </p>
          <p>
            {isDemo
              ? "현재 점포명·주소·분류는 모두 가상 예시입니다. 리뷰·수정 요청·저장은 이 브라우저에만 기록됩니다."
              : "점포와 리뷰는 연결된 서버에서 조회합니다."}
          </p>
          <p>
            행정동 경계: SGIS를 가공한 vuski/admdongkor 2026.10 자료. 전국 개요:
            southkorea-maps의 2013 시도 경계. 최신 행안부 경계로 교체할
            예정입니다.
          </p>
          <a
            href="https://github.com/oksusucha/ons"
            target="_blank"
            rel="noreferrer"
          >
            GitHub에서 프로젝트 보기
          </a>
        </Modal>
      )}
    </div>
  );
}
