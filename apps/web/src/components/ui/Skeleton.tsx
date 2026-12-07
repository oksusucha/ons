export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}
export function StoreListSkeleton() {
  return (
    <div aria-busy="true" aria-label="가게 목록 불러오는 중">
      {[0, 1, 2, 3].map((i) => (
        <div className="store-skeleton" key={i}>
          <Skeleton className="thumb" />
          <div>
            <Skeleton className="line short" />
            <Skeleton className="line" />
            <Skeleton className="line small" />
          </div>
        </div>
      ))}
    </div>
  );
}
export function MapSkeleton() {
  return (
    <div className="map-skeleton" aria-busy="true" role="status">
      <Skeleton className="map-blob" />
      <span>동네의 모양을 불러오고 있어요</span>
    </div>
  );
}
export function ErrorState({
  message,
  retry,
}: {
  message: string;
  retry: () => void;
}) {
  return (
    <div className="empty-state" role="alert">
      <b>잠시 연결이 끊겼어요</b>
      <p>{message}</p>
      <button className="secondary" onClick={retry}>
        다시 불러오기
      </button>
    </div>
  );
}
