import type { Filter, Store } from "../types/domain";
export function filterStores(
  stores: Store[],
  filter: Filter,
  category: string,
  query: string,
  favorites?: string[],
) {
  return stores
    .filter(
      (s) =>
        (filter === "all" ||
          (filter === "independent" && s.chainStatus === "independent") ||
          (filter === "chain" && s.chainStatus === "chain") ||
          (filter === "direct" &&
            s.chainStatus === "chain" &&
            s.operation === "direct") ||
          (filter === "franchise" &&
            s.chainStatus === "chain" &&
            s.operation === "franchise") ||
          (filter === "unknown" && s.chainStatus === "unknown")) &&
        (category === "전체" || s.category === category) &&
        (!favorites || favorites.includes(s.id)) &&
        `${s.name} ${s.category} ${s.address}`.includes(query.trim()),
    )
    .sort(
      (a, b) =>
        Number(b.chainStatus === "independent") -
          Number(a.chainStatus === "independent") ||
        a.name.localeCompare(b.name, "ko"),
    );
}
export function operationLabel(s: Store) {
  return s.chainStatus === "independent"
    ? "개인 가게"
    : s.chainStatus === "unknown"
      ? "분류 미확인"
      : s.operation === "direct"
        ? "직영점"
        : s.operation === "franchise"
          ? "가맹점"
          : "체인 · 운영 미확인";
}
