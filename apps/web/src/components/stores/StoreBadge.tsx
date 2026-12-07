import type { Store } from "../../types/domain";
import { operationLabel } from "../../lib/stores";
export function StoreBadge({ store }: { store: Store }) {
  return (
    <span className={`badge badge-${store.chainStatus}`}>
      {operationLabel(store)}
    </span>
  );
}
