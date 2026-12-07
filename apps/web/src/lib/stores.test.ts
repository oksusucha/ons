import { describe, it, expect } from "vitest";
import { filterStores, operationLabel } from "./stores";
import type { Store } from "../types/domain";
const make = (
  id: string,
  chainStatus: Store["chainStatus"],
  operation: Store["operation"] = "unknown",
) =>
  ({
    id,
    chainStatus,
    operation,
    name: id,
    category: "카페",
    address: "삼송",
    regionId: "1",
    building: null,
    floor: null,
    unit: null,
    longitude: 126.9,
    latitude: 37.6,
    brand: null,
    phone: null,
    hours: null,
    description: "",
    source: "test",
    checkedAt: null,
    demo: true,
  }) satisfies Store;
describe("체인/운영 형태 필터", () => {
  const stores = [
    make("미확인", "unknown"),
    make("브랜드미확인운영", "chain"),
    make("가맹", "chain", "franchise"),
    make("직영", "chain", "direct"),
    make("개인", "independent"),
  ];
  it("미확인을 개인 가게로 취급하지 않는다", () =>
    expect(
      filterStores(stores, "independent", "전체", "").map((s) => s.id),
    ).toEqual(["개인"]));
  it("체인 전체에는 운영 형태 미확인도 포함한다", () =>
    expect(filterStores(stores, "chain", "전체", "")).toHaveLength(3));
  it("가맹/직영을 따로 조회한다", () => {
    expect(filterStores(stores, "direct", "전체", "")[0].id).toBe("직영");
    expect(filterStores(stores, "franchise", "전체", "")[0].id).toBe("가맹");
  });
  it("개인 가게 우선 정렬과 저장 필터를 결합한다", () => {
    expect(filterStores(stores, "all", "전체", "")[0].id).toBe("개인");
    expect(filterStores(stores, "all", "전체", "", ["직영"])).toHaveLength(1);
  });
  it("운영 형태를 모르면 임의로 가맹이라 표시하지 않는다", () =>
    expect(operationLabel(stores[1])).toBe("체인 · 운영 미확인"));
});
