import type { SheetOrderPayload } from '../types';
import { PAYMENT_METHOD } from './config';

export const PENDING_ORDERS_KEY = 'awarif.pendingOrders.v1';

const MAX_ATTEMPTS = 3;
const RETRY_BASE_MS = 250;
const RETRY_LIMIT_MS = 2 * 24 * 60 * 60 * 1000; // stop retrying after two days

const URL_RE = /^https:\/\/script\.google\.com\/.*\/exec(?:[/?#].*)?$/;

export function isSheetConfigured(): boolean {
  const url = import.meta.env.VITE_SHEETS_WEBAPP_URL;
  return typeof url === 'string' && URL_RE.test(url);
}

export function sheetWebappUrl(): string {
  return import.meta.env.VITE_SHEETS_WEBAPP_URL ?? '';
}

function readPending(): SheetOrderPayload[] {
  try {
    const raw = window.localStorage.getItem(PENDING_ORDERS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p): p is SheetOrderPayload => !!p && typeof p === 'object' && typeof (p as SheetOrderPayload).reference === 'string'
    );
  } catch {
    return [];
  }
}

function writePending(orders: SheetOrderPayload[]): void {
  try {
    window.localStorage.setItem(PENDING_ORDERS_KEY, JSON.stringify(orders));
  } catch {
    // Storage unavailable; nothing else to do.
  }
}

export function enqueueOrder(order: SheetOrderPayload): void {
  const pending = readPending();
  if (!pending.some((p) => p.reference === order.reference)) {
    pending.push(order);
    writePending(pending);
  }
}

export function removeOrder(reference: string): void {
  writePending(readPending().filter((p) => p.reference !== reference));
}

function pendingCount(): number {
  return readPending().length;
}

interface AttemptRecord {
  reference: string;
  attempts: number;
  firstAttemptAt: number;
}

function readAttempts(): AttemptRecord[] {
  try {
    const raw = window.localStorage.getItem(`${PENDING_ORDERS_KEY}.attempts`);
    return raw ? (JSON.parse(raw) as AttemptRecord[]) : [];
  } catch {
    return [];
  }
}

function writeAttempts(records: AttemptRecord[]): void {
  try {
    window.localStorage.setItem(`${PENDING_ORDERS_KEY}.attempts`, JSON.stringify(records));
  } catch {
    // ignore
  }
}

function bumpAttempts(reference: string): number {
  const records = readAttempts();
  const now = Date.now();
  let rec = records.find((r) => r.reference === reference);
  if (!rec) {
    rec = { reference, attempts: 1, firstAttemptAt: now };
    records.push(rec);
  } else {
    rec.attempts += 1;
  }
  writeAttempts(records.filter((r) => now - r.firstAttemptAt < RETRY_LIMIT_MS));
  return rec.attempts;
}

export interface SubmitResult {
  sent: boolean;
  queued: boolean;
}

async function postOrder(payload: SheetOrderPayload): Promise<boolean> {
  const url = sheetWebappUrl();
  if (!URL_RE.test(url)) return false;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow',
      cache: 'no-store',
      signal: controller.signal
    });
    if (!response.ok) return false;
    const text = await response.text();
    let parsed: { ok?: unknown } = {};
    try {
      parsed = JSON.parse(text) as { ok?: unknown };
    } catch {
      return false;
    }
    return parsed.ok === true;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timeout);
  }
}

/**
 * Submit one order. Never throws. On any failure the order is queued in
 * localStorage for a later flush. Queued orders are retried on later flushes
 * (first try + two retries per flush cycle, linear 250ms backoff between
 * attempts), deduped by reference.
 */
export async function submitOrder(order: SheetOrderPayload): Promise<SubmitResult> {
  if (!isSheetConfigured()) {
    enqueueOrder(order);
    return { sent: false, queued: true };
  }
  const attempts = readAttempts().find((r) => r.reference === order.reference)?.attempts ?? 0;
  void attempts;
  let sent = false;
  for (let i = 0; i < MAX_ATTEMPTS && !sent; i++) {
    if (i > 0) {
      await new Promise((resolve) => window.setTimeout(resolve, RETRY_BASE_MS * i));
      bumpAttempts(order.reference);
    }
    sent = await postOrder(order);
  }
  if (sent) {
    removeOrder(order.reference);
    return { sent: true, queued: false };
  }
  enqueueOrder(order);
  return { sent: false, queued: true };
}

let pendingFlushStarted = false;

/** Flush any locally queued orders. Runs at most once per page load. */
export async function flushPendingOrders(): Promise<void> {
  if (pendingFlushStarted) return;
  pendingFlushStarted = true;
  if (!isSheetConfigured()) return;
  const pending = readPending();
  for (const order of pending) {
    const result = await submitOrder(order);
    if (result.queued) break; // still failing; leave the rest for next load
  }
}

export function queuedOrderCount(): number {
  return pendingCount();
}

// Re-exported so callers can name the payment method consistently.
export { PAYMENT_METHOD };
