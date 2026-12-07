import { useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import type { ChangeRequest } from "../../types/domain";
import { repository, isDemo } from "../../services/repository";
import { Modal } from "../ui/Modal";
export function RequestForm({
  storeId,
  onClose,
}: {
  storeId: string;
  onClose: () => void;
}) {
  const [kind, setKind] = useState<ChangeRequest["kind"]>("correction"),
    [content, setContent] = useState(""),
    [sending, setSending] = useState(false),
    [done, setDone] = useState(false),
    [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    try {
      await repository.request(storeId, kind, content.trim());
      setDone(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSending(false);
    }
  }
  return (
    <Modal title="가게 정보 알려주기" onClose={onClose}>
      {done ? (
        <div className="empty-state">
          <CheckCircle2 size={38} />
          <h3>{isDemo ? "체험 요청을 저장했어요" : "요청이 접수되었어요"}</h3>
          <p>
            {isDemo
              ? "이 브라우저에만 저장됩니다. 운영자에게 전송되지 않습니다."
              : "확인 후 가게 정보에 반영하겠습니다."}
          </p>
          <button className="primary" onClick={onClose}>
            확인
          </button>
        </div>
      ) : (
        <form onSubmit={submit}>
          <label>
            어떤 정보인가요?
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as ChangeRequest["kind"])}
            >
              <option value="correction">주소·층·영업정보 수정</option>
              <option value="classification">직영·가맹·개인 가게 분류</option>
              <option value="closed">폐업·이전 제보</option>
            </select>
          </label>
          <label>
            알려주실 내용
            <textarea
              required
              minLength={5}
              maxLength={2000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="변경된 내용과 확인할 수 있는 근거를 적어주세요."
            />
          </label>
          <p className="subtle">
            {isDemo
              ? "체험 모드에서는 이 브라우저에만 저장됩니다."
              : "요청은 검토 후 반영됩니다."}
          </p>
          {error && (
            <p className="error-text" role="alert">
              {error}
            </p>
          )}
          <button
            className="primary full"
            disabled={sending || content.trim().length < 5}
          >
            {sending ? "저장하는 중…" : "정보 보내기"}
          </button>
        </form>
      )}
    </Modal>
  );
}
