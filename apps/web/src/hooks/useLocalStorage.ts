import { useState } from "react";
export function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? (JSON.parse(saved) as T) : initial;
    } catch {
      return initial;
    }
  });
  function update(next: T) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      throw new Error(
        "브라우저에 저장할 수 없습니다. 저장 공간과 설정을 확인해 주세요.",
      );
    }
    setValue(next);
  }
  return [value, update] as const;
}
