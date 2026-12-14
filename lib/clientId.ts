// A random id kept in this browser. It links saved scans to this browser without any login.

import { isClientId } from "./history";

const KEY = "shortlist-client-id";
let memoryId: string | null = null; // used when the browser blocks storage

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function getClientId(): string {
  try {
    const saved = window.localStorage.getItem(KEY);
    if (isClientId(saved)) return saved;
    const id = makeId();
    window.localStorage.setItem(KEY, id);
    return id;
  } catch {
    if (!memoryId) memoryId = makeId();
    return memoryId;
  }
}