import type {
  Store,
  Review,
  ChangeRequest,
  GeoCollection,
} from "../types/domain";
const env = (import.meta as unknown as { env: Record<string, string> }).env;
export const isDemo = env.VITE_DATA_MODE !== "api";
const base = (env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
async function json<T>(
  url: string,
  signal?: AbortSignal,
  body?: unknown,
): Promise<T> {
  const r = await fetch(url, {
    signal,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    method: body ? "POST" : "GET",
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok)
    throw new Error(
      r.status === 429
        ? "요청이 많습니다. 잠시 후 다시 시도해 주세요."
        : `정보를 불러오지 못했습니다 (${r.status}).`,
    );
  return r.json();
}
function readLocal<T>(key: string): T[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function append<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify([value, ...readLocal<T>(key)]));
  } catch {
    throw new Error("저장하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.");
  }
}
export const repository = {
  boundaries: (signal: AbortSignal) =>
    json<GeoCollection>("/data/goyang.geojson", signal),
  country: (signal: AbortSignal) =>
    json<GeoCollection>("/data/korea.geojson", signal),
  stores: (regionId: string, signal: AbortSignal) =>
    isDemo
      ? json<Store[]>("/data/stores.demo.json", signal).then((s) =>
          s.filter((x) => x.regionId === regionId),
        )
      : json<Store[]>(`${base}/api/regions/${regionId}/stores`, signal),
  reviews: (storeId: string, signal: AbortSignal) =>
    isDemo
      ? Promise.resolve(
          readLocal<Review>("ons:reviews").filter((r) => r.storeId === storeId),
        )
      : json<Review[]>(`${base}/api/stores/${storeId}/reviews`, signal),
  async addReview(storeId: string, nickname: string, content: string) {
    if (!isDemo)
      return json<Review>(`${base}/api/stores/${storeId}/reviews`, undefined, {
        nickname,
        content,
      });
    const review: Review = {
      id: crypto.randomUUID(),
      storeId,
      nickname,
      content,
      createdAt: new Date().toISOString(),
    };
    append("ons:reviews", review);
    return review;
  },
  async request(storeId: string, kind: ChangeRequest["kind"], content: string) {
    if (!isDemo)
      return json<ChangeRequest>(
        `${base}/api/stores/${storeId}/requests`,
        undefined,
        { kind, content },
      );
    const request: ChangeRequest = {
      id: crypto.randomUUID(),
      storeId,
      kind,
      content,
      createdAt: new Date().toISOString(),
      status: "pending",
    };
    append("ons:requests", request);
    return request;
  },
};
