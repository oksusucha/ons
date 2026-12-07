import { useState, type FormEvent } from "react";
import { MessageSquare, PenLine } from "lucide-react";
import { useAsync } from "../../hooks/useAsync";
import { repository, isDemo } from "../../services/repository";
import { Modal } from "../ui/Modal";
import { ErrorState, Skeleton } from "../ui/Skeleton";
export function ReviewSection({ storeId }: { storeId: string }) {
  const result = useAsync((s) => repository.reviews(storeId, s), [storeId]);
  const [writing, setWriting] = useState(false),
    [nickname, setNickname] = useState(""),
    [content, setContent] = useState(""),
    [sending, setSending] = useState(false),
    [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setError("");
    try {
      await repository.addReview(storeId, nickname.trim(), content.trim());
      setContent("");
      setWriting(false);
      result.retry();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSending(false);
    }
  }
  return (
    <section className="review-section">
      <div className="section-heading">
        <h3>
          동네의 이야기 <span>{result.data?.length ?? 0}</span>
        </h3>
        <button onClick={() => setWriting(true)}>
          <PenLine size={14} />
          리뷰 쓰기
        </button>
      </div>
      {isDemo && (
        <p className="subtle">체험 리뷰는 이 브라우저에만 저장됩니다.</p>
      )}
      {result.loading ? (
        <>
          <Skeleton className="line" />
          <Skeleton className="line short" />
        </>
      ) : result.error ? (
        <ErrorState message={result.error} retry={result.retry} />
      ) : result.data?.length ? (
        result.data.map((r) => (
          <article className="review" key={r.id}>
            <div>
              <strong>{r.nickname}</strong>
              <time>{new Date(r.createdAt).toLocaleDateString("ko-KR")}</time>
            </div>
            <p>{r.content}</p>
          </article>
        ))
      ) : (
        <div className="review-empty">
          <MessageSquare size={22} />
          <p>이 가게의 첫 이야기를 남겨주세요.</p>
        </div>
      )}
      {writing && (
        <Modal title="가게 이야기 남기기" onClose={() => setWriting(false)}>
          <form onSubmit={submit}>
            <label>
              닉네임
              <input
                required
                maxLength={30}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="동네 이웃"
              />
            </label>
            <label>
              방문 이야기
              <textarea
                required
                minLength={5}
                maxLength={2000}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="어떤 점이 좋았나요? 방문 경험을 들려주세요."
              />
            </label>
            <p className="subtle">
              {isDemo
                ? "체험용입니다. 다른 사용자에게 공유되지 않습니다."
                : "공개되는 리뷰입니다. 개인정보를 적지 마세요."}
            </p>
            {error && (
              <p role="alert" className="error-text">
                {error}
              </p>
            )}
            <button
              className="primary full"
              disabled={
                sending || content.trim().length < 5 || !nickname.trim()
              }
            >
              {sending ? "저장하는 중…" : "이야기 등록"}
            </button>
          </form>
        </Modal>
      )}
    </section>
  );
}
