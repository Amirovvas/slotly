"use client";

import { useSyncExternalStore } from "react";

const KEY = "slotly.selectedBusinessId";
const EVENT = "slotly:selected-business";

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(EVENT, onChange);
  };
}

const read = () => {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export function useSelectedBusinessId() {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function selectBusiness(businessId: string) {
  try {
    window.localStorage.setItem(KEY, businessId);
  } catch {
  }
  window.dispatchEvent(new Event(EVENT));
}
