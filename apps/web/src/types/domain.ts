export type ChainStatus = "independent" | "chain" | "unknown";
export type Operation = "direct" | "franchise" | "unknown";
export type Filter =
  "all" | "independent" | "chain" | "direct" | "franchise" | "unknown";
export interface Store {
  id: string;
  regionId: string;
  name: string;
  category: string;
  address: string;
  building: string | null;
  floor: string | null;
  unit: string | null;
  longitude: number;
  latitude: number;
  chainStatus: ChainStatus;
  operation: Operation;
  brand: string | null;
  phone: string | null;
  hours: string | null;
  description: string;
  source: string;
  checkedAt: string | null;
  demo: boolean;
}
export interface Review {
  id: string;
  storeId: string;
  nickname: string;
  content: string;
  createdAt: string;
}
export interface ChangeRequest {
  id: string;
  storeId: string;
  kind: "correction" | "closed" | "classification";
  content: string;
  createdAt: string;
  status: "pending";
}
export interface Region {
  id: string;
  name: string;
  caption: string;
}
export interface GeoFeature {
  type: "Feature";
  properties: Record<string, string>;
  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: number[][][] | number[][][][];
  };
}
export interface GeoCollection {
  type: "FeatureCollection";
  features: GeoFeature[];
}
export const REGIONS: Region[] = [
  { id: "4128157600", name: "삼송1동", caption: "골목마다 새로운 발견" },
  { id: "4128157700", name: "삼송2동", caption: "일상 가까이, 작은 취향" },
  { id: "4128152000", name: "원신동", caption: "느긋하게 머무는 동네" },
];
