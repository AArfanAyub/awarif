import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

const CODE_PATH = join(process.cwd(), 'google-apps-script', 'Code.gs');
const source = readFileSync(CODE_PATH, 'utf8');

function makeSandbox() {
  const spreadsheets: Record<string, {
    sheets: Record<string, { rows: unknown[][]; name: string }>;
  }> = {};
  const activeSpreadsheet = {
    getSheetByName(name: string) {
      return activeSpreadsheet.__sheets[name] ?? null;
    },
    insertSheet(name: string) {
      activeSpreadsheet.__sheets[name] = { name, __lastRow: 0, __values: [] as unknown[][], getLastRow() { return this.__lastRow; }, getLastColumn() { return this.__cols ?? 0; }, getRange: function () { return this.__range ?? null; }, appendRow: function (row: unknown[]) { this.__values.push(row); this.__lastRow = this.__values.length; }, __sheetName: name };
      return activeSpreadsheet.__sheets[name];
    },
    __sheets: {} as Record<string, any>
  };

  function makeSheet(name: string) {
    const sheet: any = {
      name,
      __rows: [] as unknown[][],
      getLastRow() {
        return this.__rows.length;
      },
      getLastColumn() {
        return this.__rows.length > 0 ? (this.__rows[0] as unknown[]).length : 0;
      },
      getRange(row: number, col: number, numRows?: number, numCols?: number) {
        const self = this;
        return {
          getValues() {
            const out: unknown[][] = [];
            for (let r = 0; r < (numRows ?? 1); r++) {
              const src = self.__rows[row - 1 + r] ?? [];
              const line: unknown[] = [];
              for (let c = 0; c < (numCols ?? 1); c++) line.push(src[col - 1 + c] ?? '');
              out.push(line);
            }
            return out;
          },
          setValues(values: unknown[][]) {
            for (let r = 0; r < values.length; r++) {
              while (self.__rows.length < row + r) self.__rows.push([]);
              self.__rows[row - 1 + r] = [...values[r]];
            }
          }
        };
      },
      appendRow(row: unknown[]) {
        this.__rows.push([...row]);
      },
      insertRowBefore(_row: number) {
        this.__rows.unshift([]);
      }
    };
    return sheet;
  }

  const cacheStore: Record<string, string> = {};
  const mockCache = {
    get(key: string) {
      return Object.prototype.hasOwnProperty.call(cacheStore, key) ? cacheStore[key] : null;
    },
    put(key: string, value: string) {
      cacheStore[key] = value;
      return null;
    }
  };

  let lockHeld = false;
  let waitLockCalls = 0;
  let releaseCalls = 0;
  const mockLock = {
    waitLock(_ms: number) {
      waitLockCalls += 1;
      if (lockHeld) throw new Error('lock conflict');
      lockHeld = true;
    },
    releaseLock() {
      if (lockHeld) releaseCalls += 1;
      lockHeld = false;
    },
    __stats: { get waitLockCalls() { return waitLockCalls; }, get releaseCalls() { return releaseCalls; }, get held() { return lockHeld; } }
  };

  const sandbox: any = {
    SpreadsheetApp: {
      getActiveSpreadsheet() {
        return activeSpreadsheet;
      }
    },
    CacheService: {
      getScriptCache() {
        return mockCache;
      }
    },
    LockService: {
      getScriptLock() {
        return mockLock;
      }
    },
    ContentService: {
      MimeType: { JSON: 'JSON' },
      createTextOutput(text: string) {
        return { __text: text, setMimeType() { return this; }, getContent() { return this.__text; } };
      }
    },
    Utilities: {},
    console,
    Date,
    JSON,
    Math,
    Object,
    String,
    Number,
    parseInt,
    isFinite,
    Array,
    RegExp
  };
  sandbox.makeSheet = makeSheet;
  sandbox.mockLock = mockLock;
  sandbox.activeSpreadsheet = activeSpreadsheet;
  return { sandbox, activeSpreadsheet, makeSheet, cacheStore, mockLock };
}

function loadScript(sandbox: any) {
  const context = vm.createContext(sandbox);
  vm.runInContext(source, context);
  return context;
}

function doPost(sandbox: any, body: unknown, raw = true) {
  const context = loadScript(sandbox);
  const e = {
    postData: { contents: raw ? JSON.stringify(body) : (body as string) }
  };
  const result = vm.runInContext('doPost', context)(e);
  return JSON.parse(result.getContent());
}

function seedSheets(sandbox: any) {
  const orders = sandbox.makeSheet('Orders');
  sandbox.activeSpreadsheet.__sheets['Orders'] = orders;
  const audit = sandbox.makeSheet('Audit');
  sandbox.activeSpreadsheet.__sheets['Audit'] = audit;
  return { orders, audit };
}

function validOrder(overrides: Record<string, unknown> = {}) {
  return {
    reference: 'AWARIF-20261201-AAAAA',
    name: 'Test Buyer',
    phone: '012-345 6789',
    email: 'buyer@gmail.com',
    fulfillment: 'delivery',
    address: '12 Jalan Test, 43000 Kajang, Selangor',
    shippingRegion: 'west',
    paymentMethod: "Touch 'n Go eWallet (DuitNow QR)",
    lines: [{ slug: 'aura-kasturi-raudah', quantity: 2 }],
    ...overrides
  };
}

const REJECT_BODY = { ok: false, error: 'Order could not be accepted.' };

describe('Apps Script harness', () => {
  it('doGet reports the service and 13 columns', () => {
    const { sandbox } = makeSandbox();
    const context = loadScript(sandbox);
    const result = vm.runInContext('doGet', context)({});
    const parsed = JSON.parse(result.getContent());
    expect(parsed).toEqual({ ok: true, service: 'AWARIF order log', columns: 13 });
  });

  it('recomputes west postage RM7 server-side (2 oils = 28 + 7 = 35)', () => {
    const { sandbox } = makeSandbox();
    const { orders } = seedSheets(sandbox);
    const res = doPost(sandbox, validOrder());
    expect(res.ok).toBe(true);
    expect(orders.__rows).toHaveLength(2);
    expect(orders.__rows[1][7]).toBe(7);
    expect(orders.__rows[1][10]).toBe(35);
  });

  it('recomputes east postage RM10 server-side (28 + 10 = 38)', () => {
    const { sandbox } = makeSandbox();
    const { orders } = seedSheets(sandbox);
    const res = doPost(sandbox, validOrder({ shippingRegion: 'east' }));
    expect(res.ok).toBe(true);
    expect(orders.__rows[1][7]).toBe(10);
    expect(orders.__rows[1][10]).toBe(38);
  });

  it('ignores a forged client shipping cost of 9999', () => {
    const { sandbox } = makeSandbox();
    const { orders } = seedSheets(sandbox);
    const res = doPost(sandbox, validOrder({ shippingCost: 9999, totalMYR: 10027 }));
    expect(res.ok).toBe(true);
    expect(orders.__rows[1][7]).toBe(7);
    expect(orders.__rows[1][10]).toBe(35);
  });

  it('ignores a forged client shipping cost of 0', () => {
    const { sandbox } = makeSandbox();
    const { orders } = seedSheets(sandbox);
    const res = doPost(sandbox, validOrder({ shippingCost: 0, totalMYR: 28 }));
    expect(res.ok).toBe(true);
    expect(orders.__rows[1][7]).toBe(7);
    expect(orders.__rows[1][10]).toBe(35);
  });

  it('recomputes per-product prices: inhaler 2 units pickup = 20', () => {
    const { sandbox } = makeSandbox();
    const { orders } = seedSheets(sandbox);
    const res = doPost(
      sandbox,
      validOrder({
        fulfillment: 'pickup',
        shippingRegion: undefined,
        address: undefined,
        lines: [{ slug: 'aromastick-bidara-fresh', quantity: 2 }]
      })
    );
    expect(res.ok).toBe(true);
    expect(orders.__rows[1][7]).toBe(0);
    expect(orders.__rows[1][10]).toBe(20);
    expect(orders.__rows[1][6]).toBe('Self-pickup');
  });

  it('rejects delivery without an address', () => {
    const { sandbox } = makeSandbox();
    seedSheets(sandbox);
    const res = doPost(sandbox, validOrder({ address: 'short' }));
    expect(res).toEqual(REJECT_BODY);
  });

  it('rejects an invalid shipping region', () => {
    const { sandbox } = makeSandbox();
    seedSheets(sandbox);
    const res = doPost(sandbox, validOrder({ shippingRegion: 'north' }));
    expect(res).toEqual(REJECT_BODY);
  });

  it('rejects a bogus fulfillment value', () => {
    const { sandbox } = makeSandbox();
    seedSheets(sandbox);
    const res = doPost(sandbox, validOrder({ fulfillment: 'teleport' }));
    expect(res).toEqual(REJECT_BODY);
  });

  it('accepts pickup with no address, cost 0 and label Self-pickup', () => {
    const { sandbox } = makeSandbox();
    const { orders } = seedSheets(sandbox);
    const res = doPost(
      sandbox,
      validOrder({ fulfillment: 'pickup', shippingRegion: undefined, address: undefined })
    );
    expect(res.ok).toBe(true);
    expect(orders.__rows[1][5]).toBe('');
    expect(orders.__rows[1][6]).toBe('Self-pickup');
    expect(orders.__rows[1][7]).toBe(0);
    expect(orders.__rows[1][10]).toBe(28);
  });

  it('pickup with malicious client values still ignores them', () => {
    const { sandbox } = makeSandbox();
    const { orders } = seedSheets(sandbox);
    const res = doPost(
      sandbox,
      validOrder({
        fulfillment: 'pickup',
        shippingRegion: 'east',
        address: '999 Jalan Forged, 50000 Kuala Lumpur',
        shippingCost: 10,
        totalMYR: 48
      })
    );
    expect(res.ok).toBe(true);
    expect(orders.__rows[1][5]).toBe('');
    expect(orders.__rows[1][6]).toBe('Self-pickup');
    expect(orders.__rows[1][7]).toBe(0);
    expect(orders.__rows[1][10]).toBe(28);
  });

  it('logs legacy payloads without lines using the items string', () => {
    const { sandbox } = makeSandbox();
    const { orders } = seedSheets(sandbox);
    const res = doPost(
      sandbox,
      {
        reference: 'AWARIF-20261201-BBBBB',
        name: 'Legacy Buyer',
        phone: '012-345 6789',
        email: 'legacy@gmail.com',
        items: 'Aura Kasturi Putih x3'
      }
    );
    expect(res.ok).toBe(true);
    expect(orders.__rows[1][8]).toBe('Aura Kasturi Putih x3');
    expect(orders.__rows[1][9]).toBe(3);
    expect(orders.__rows[1][10]).toBe(42); // 3 x 14, legacy zero postage
    expect(orders.__rows[1][6]).toBe('Legacy (no postage)');
  });

  it('acknowledges a replayed reference without a duplicate row and releases the lock', () => {
    const { sandbox } = makeSandbox();
    const { orders, audit } = seedSheets(sandbox);
    const first = doPost(sandbox, validOrder());
    expect(first.ok).toBe(true);
    const second = doPost(sandbox, validOrder());
    expect(second).toEqual({ ok: true, reference: 'AWARIF-20261201-AAAAA' });
    expect(orders.__rows).toHaveLength(2);
    expect(audit.__rows).toHaveLength(2);
    expect(sandbox.mockLock.__stats.releaseCalls).toBeGreaterThanOrEqual(2);
    expect(sandbox.mockLock.__stats.held).toBe(false);
  });

  it('neutralises formula injection in text fields', () => {
    const { sandbox } = makeSandbox();
    const { orders } = seedSheets(sandbox);
    const res = doPost(
      sandbox,
      validOrder({ name: '=SUM(A1:A9)', address: '+60123456789 poison, 43000 Kajang' })
    );
    expect(res.ok).toBe(true);
    const nameCell = orders.__rows[1][2];
    const addressCell = orders.__rows[1][5];
    expect(String(nameCell).startsWith("'=")).toBe(true);
    expect(String(addressCell).startsWith("'+")).toBe(true);
    expect(String(addressCell)).not.toMatch(/[\u0000-\u001F\u007F-\u009F]/);
  });

  it('rejects the 31st accepted order in the hour window', () => {
    const { sandbox } = makeSandbox();
    seedSheets(sandbox);
    let last: unknown;
    for (let i = 0; i < 31; i++) {
      const order = validOrder({ reference: `AWARIF-20261201-${String(i).padStart(5, '0').replace(/0/g, 'A').slice(0, 5)}` });
      last = doPost(sandbox, order);
    }
    expect(last).toEqual(REJECT_BODY);
  });

  it('returns the generic rejection body on every failure path', () => {
    const cases: Array<Record<string, unknown> | string> = [
      validOrder({ reference: 'WRONG-REF' }),
      validOrder({ name: 'A' }),
      validOrder({ phone: '123' }),
      validOrder({ email: 'not-an-email' }),
      validOrder({ lines: [] }),
      validOrder({ lines: [{ slug: 'not-a-slug', quantity: 1 }] }),
      validOrder({ lines: [{ slug: 'aura-kasturi-raudah', quantity: 0 }] }),
      validOrder({ lines: [{ slug: 'aura-kasturi-raudah', quantity: 1 }, { slug: 'aura-kasturi-raudah', quantity: 1 }] }),
      'not json at all'
    ];
    for (const body of cases) {
      const { sandbox } = makeSandbox();
      seedSheets(sandbox);
      const res = doPost(sandbox, body);
      expect(res).toEqual(REJECT_BODY);
    }
  });

  it('rejects oversized and non-object bodies', () => {
    const { sandbox } = makeSandbox();
    seedSheets(sandbox);
    const big = 'x'.repeat(8193);
    expect(doPost(sandbox, big)).toEqual(REJECT_BODY);
    const { sandbox: s2 } = makeSandbox();
    seedSheets(s2);
    expect(doPost(s2, JSON.stringify([1, 2, 3]))).toEqual(REJECT_BODY);
  });
});
