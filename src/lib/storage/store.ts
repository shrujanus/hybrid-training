"use client";

import { emptyState, STORAGE_KEY, type AppState } from "./types";

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

export function loadState(): AppState {
  if (!canUseStorage()) return emptyState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    return { ...emptyState(), ...JSON.parse(raw) } as AppState;
  } catch {
    return emptyState();
  }
}

export function saveState(state: AppState): void {
  if (!canUseStorage()) return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function updateState(mutator: (prev: AppState) => AppState): AppState {
  const next = mutator(loadState());
  saveState(next);
  return next;
}

export function exportBackup(): string {
  return JSON.stringify(loadState(), null, 2);
}

export function importBackup(json: string): AppState {
  const parsed = JSON.parse(json) as AppState;
  const next = { ...emptyState(), ...parsed };
  saveState(next);
  return next;
}

export function clearAll(): void {
  if (!canUseStorage()) return;
  localStorage.removeItem(STORAGE_KEY);
}
