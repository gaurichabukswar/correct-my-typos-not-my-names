import { useEffect, useState } from 'react';
import { getLlmStatus, onLlmStatus, refreshLlmStatus } from './engine/llm.js';

let requested = false;
export function useLlmStatus() {
  const [st, setSt] = useState(getLlmStatus);
  useEffect(() => {
    const off = onLlmStatus(setSt);
    if (!requested) {
      requested = true;
      refreshLlmStatus();
    }
    return off;
  }, []);
  return st;
}
