import { useState } from "react";
import {
  X,
  MapPin,
  Layers,
  Phone,
  Clock,
  Bookmark,
  ExternalLink,
  Info,
  Utensils,
  Coffee,
} from "lucide-react";
import type { Store } from "../../types/domain";
import { StoreBadge } from "./StoreBadge";
import { ReviewSection } from "../reviews/ReviewSection";
import { RequestForm } from "../requests/RequestForm";
export function StoreDetail({
  store,
  onClose,
  saved,
  onFavorite,
}: {
  store: Store;
  onClose: () => void;
  saved: boolean;
  onFavorite: () => void;
}) {
  const [requesting, setRequesting] = useState(false);
  return (
    <aside className="detail-panel" aria-label={`${store.name} 상세`}>
      <div className="detail-cover">
        <span className="eyebrow">A LITTLE PLACE IN YOUR NEIGHBORHOOD</span>
        {store.category === "카페" ? (
          <Coffee size={72} strokeWidth={0.8} />
        ) : (
          <Utensils size={72} strokeWidth={0.8} />
        )}
        <button
          className="icon-button"
          aria-label="상세 닫기"
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>
      <div className="detail-content">
        <div className="store-meta">
          {store.category}
          <StoreBadge store={store} />
        </div>
        <div className="detail-title">
          <h2>{store.name}</h2>
          <button
            className={`icon-button ${saved ? "saved" : ""}`}
            aria-label={saved ? "저장 취소" : "가게 저장"}
            aria-pressed={saved}
            onClick={onFavorite}
          >
            <Bookmark size={22} fill={saved ? "currentColor" : "none"} />
          </button>
        </div>
        <p className="description">{store.description}</p>
        {store.demo && (
          <div className="demo-note">
            <Info size={16} />
            가상 점포입니다. 주소와 운영 형태는 예시입니다.
          </div>
        )}
        <dl className="store-info">
          <div>
            <dt>
              <MapPin size={17} />
              주소
            </dt>
            <dd>{store.address}</dd>
          </div>
          <div>
            <dt>
              <Layers size={17} />
              상세 위치
            </dt>
            <dd>
              {[store.building, store.floor, store.unit]
                .filter(Boolean)
                .join(" · ") || "확인되지 않았어요"}
            </dd>
          </div>
          <div>
            <dt>
              <Clock size={17} />
              영업시간
            </dt>
            <dd>{store.hours ?? "아직 확인되지 않았어요"}</dd>
          </div>
          <div>
            <dt>
              <Phone size={17} />
              전화
            </dt>
            <dd>
              {store.phone ? (
                <a href={`tel:${store.phone}`}>{store.phone}</a>
              ) : (
                "아직 확인되지 않았어요"
              )}
            </dd>
          </div>
        </dl>
        {!store.demo && (
          <a
            className="secondary full external"
            href={`https://map.naver.com/p/search/${encodeURIComponent(store.name + " " + store.address)}`}
            target="_blank"
            rel="noreferrer"
          >
            네이버 지도에서 보기
            <ExternalLink size={15} />
          </a>
        )}
        <div className="source-note">
          <span>{store.source}</span>
          <span>
            {store.checkedAt ? `${store.checkedAt} 확인` : "확인일 미등록"}
          </span>
        </div>
        <ReviewSection key={store.id} storeId={store.id} />
        <button className="report-link" onClick={() => setRequesting(true)}>
          정보가 다른가요? 수정 알려주기
        </button>
      </div>
      {requesting && (
        <RequestForm storeId={store.id} onClose={() => setRequesting(false)} />
      )}
    </aside>
  );
}
