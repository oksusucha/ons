import { Component, type ReactNode } from "react";
export class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <main className="empty-state" role="alert">
          <h1>화면을 표시하지 못했어요</h1>
          <p>
            새로고침 후 다시 시도해 주세요. 저장된 리뷰와 즐겨찾기는 유지됩니다.
          </p>
          <button className="primary" onClick={() => location.reload()}>
            새로고침
          </button>
        </main>
      );
    return this.props.children;
  }
}
