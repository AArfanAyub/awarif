/**
 * AWARIF order log — Google Apps Script Web App.
 *
 * NOTE FOR MAINTAINERS: client-side copies of the catalogue, per-slug prices,
 * shipping table and payment label live in src/lib/config.ts. Keep the two
 * files in sync; the server values below are authoritative and client values
 * are never trusted.
 */

var SHEET_NAME = 'Orders';
var AUDIT_SHEET_NAME = 'Audit';
var DEFAULT_UNIT_PRICE_MYR = 14;
var PRICES_BY_SLUG = {
  'aura-kasturi-raudah': 14,
  'aura-kasturi-gaharu': 14,
  'aura-kasturi-putih': 14,
  'aura-kasturi-hitam': 14,
  'aura-kasturi-kijang-asli': 14,
  'aromaterapi-bidara-fresh': 14,
  'aromastick-bidara-fresh': 10
};
var PAYMENT_METHOD = "Touch 'n Go eWallet (DuitNow QR)";
var FIXED_STATUS = 'Pending verification';
var MAX_BODY_BYTES = 8192;
var MAX_LINES = 7;
var MIN_QTY = 1;
var MAX_QTY_PER_LINE = 99;
var NAME_MAX = 80;
var PHONE_MAX = 16;
var EMAIL_MAX = 120;
var ADDRESS_MIN = 10;
var ADDRESS_MAX = 300;
var SHIPPING = {
  west: { label: 'West Malaysia (Semenanjung)', cost: 7 },
  east: { label: 'East Malaysia (Sabah & Sarawak)', cost: 10 }
};
var LEGACY_SHIPPING_LABEL = 'Legacy (no postage)';
var PICKUP_LABEL = 'Self-pickup';
var REF_RE = /^AWARIF-(\d{8})-([A-Z0-9]{5})$/;
var PHONE_RE = /^(?:\+60|0)1\d[\s-]?\d{3}[\s-]?\d{4}$/;
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var CTRL_RE = /[\u0000-\u001F\u007F-\u009F]/;
var CATALOG = {
  'aura-kasturi-raudah': 'Aura Kasturi Raudah',
  'aura-kasturi-gaharu': 'Aura Kasturi Gaharu',
  'aura-kasturi-putih': 'Aura Kasturi Putih',
  'aura-kasturi-hitam': 'Aura Kasturi Hitam',
  'aura-kasturi-kijang-asli': 'Aura Kasturi Kijang Asli',
  'aromaterapi-bidara-fresh': 'Aromaterapi Bidara Fresh',
  'aromastick-bidara-fresh': 'Aromastick Bidara Fresh (Inhaler)'
};
var NAME_TO_SLUG = (function () {
  var map = {};
  for (var slug in CATALOG) {
    if (Object.prototype.hasOwnProperty.call(CATALOG, slug)) {
      map[CATALOG[slug]] = slug;
    }
  }
  return map;
})();
var RATE_WINDOW_MS = 60 * 60 * 1000;
var RATE_MAX_ACCEPTED = 30;
var HEADERS = [
  'Timestamp', 'Reference', 'Name', 'Phone', 'Email', 'Address', 'Shipping Region',
  'Shipping Cost (MYR)', 'Items', 'Total Units', 'Total (MYR)', 'Payment Method', 'Status'
];
var AUDIT_HEADERS = ['Timestamp', 'Reference', 'Units', 'Total (MYR)'];

function jsonOutput(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function reject() {
  return jsonOutput({ ok: false, error: 'Order could not be accepted.' });
}

function isPlainObject(value) {
  return Object.prototype.toString.call(value) === '[object Object]';
}

function safeCell(value) {
  var s = String(value == null ? '' : value).replace(CTRL_RE, ' ');
  if (/^[=+\-@]/.test(s)) {
    s = "'" + s;
  }
  return s;
}

function validateText(value, max, minTwo) {
  if (typeof value !== 'string') return null;
  var trimmed = value.trim();
  if (CTRL_RE.test(trimmed)) return null;
  if (minTwo) {
    if (trimmed.length < 2 || trimmed.length > max) return null;
  } else {
    if (trimmed.length < 1 || trimmed.length > max) return null;
  }
  return trimmed;
}

function validateAddress(value) {
  if (typeof value !== 'string') return null;
  var trimmed = value.trim();
  if (trimmed.length < ADDRESS_MIN || trimmed.length > ADDRESS_MAX) return null;
  if (CTRL_RE.test(trimmed)) return null;
  return trimmed;
}

function isCalendarValidDateStamp(stamp) {
  var y = parseInt(stamp.slice(0, 4), 10);
  var m = parseInt(stamp.slice(4, 6), 10);
  var d = parseInt(stamp.slice(6, 8), 10);
  var dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function unitPriceForSlug(slug) {
  if (Object.prototype.hasOwnProperty.call(PRICES_BY_SLUG, slug)) {
    return PRICES_BY_SLUG[slug];
  }
  return DEFAULT_UNIT_PRICE_MYR;
}

function isValidLine(line) {
  if (!isPlainObject(line)) return false;
  var slug = line.slug;
  if (typeof slug !== 'string' || !Object.prototype.hasOwnProperty.call(CATALOG, slug)) return false;
  var q = line.quantity;
  if (typeof q !== 'number' || !isFinite(q) || Math.floor(q) !== q) return false;
  if (q < MIN_QTY || q > MAX_QTY_PER_LINE) return false;
  return true;
}

function resolveLines(order) {
  var lines = [];
  var seen = {};
  var units = 0;
  var subtotal = 0;

  if (order.lines !== undefined && order.lines !== null) {
    if (!Array.isArray(order.lines) || order.lines.length < 1 || order.lines.length > MAX_LINES) {
      return null;
    }
    for (var i = 0; i < order.lines.length; i++) {
      var line = order.lines[i];
      if (!isValidLine(line)) return null;
      if (seen[line.slug]) return null;
      seen[line.slug] = true;
      var price = unitPriceForSlug(line.slug);
      var lineTotal = price * line.quantity;
      units += line.quantity;
      subtotal += lineTotal;
      lines.push({ slug: line.slug, name: CATALOG[line.slug], quantity: line.quantity });
    }
  } else if (typeof order.items === 'string' && order.items.length > 0) {
    var parts = order.items.split('; ');
    for (var j = 0; j < parts.length; j++) {
      var m = /^(.+) x(\d{1,2})$/.exec(parts[j]);
      if (!m) return null;
      var name = m[1];
      if (!Object.prototype.hasOwnProperty.call(NAME_TO_SLUG, name)) return null;
      var slug2 = NAME_TO_SLUG[name];
      if (seen[slug2]) return null;
      seen[slug2] = true;
      var q2 = parseInt(m[2], 10);
      if (q2 < MIN_QTY || q2 > MAX_QTY_PER_LINE) return null;
      var price2 = unitPriceForSlug(slug2);
      units += q2;
      subtotal += price2 * q2;
      lines.push({ slug: slug2, name: name, quantity: q2 });
    }
  } else {
    return null;
  }

  var canonicalItems = lines.map(function (l) {
    return l.name + ' x' + l.quantity;
  }).join('; ');

  return {
    lines: lines,
    items: canonicalItems,
    units: units,
    itemsSubtotal: subtotal
  };
}

function getOrCreateSheet(spreadsheet, name, headers) {
  var sheet = spreadsheet.getSheetByName(name);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(name);
  }
  var lastCol = sheet.getLastColumn();
  if (lastCol === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  } else {
    var current = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    var same = current.length === headers.length;
    if (same) {
      for (var i = 0; i < headers.length; i++) {
        if (current[i] !== headers[i]) { same = false; break; }
      }
    }
    if (!same) {
      sheet.insertRowBefore(1);
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }
  }
  return sheet;
}

function doGet() {
  return jsonOutput({ ok: true, service: 'AWARIF order log', columns: 13 });
}

function doPost(e) {
  if (!e || !e.postData || typeof e.postData.contents !== 'string') return reject();
  var contents = e.postData.contents;
  if (contents.length === 0 || contents.length > MAX_BODY_BYTES) return reject();

  var order;
  try {
    order = JSON.parse(contents);
  } catch (err) {
    return reject();
  }
  if (!isPlainObject(order)) return reject();

  // 2. Reference
  if (typeof order.reference !== 'string' || !REF_RE.test(order.reference)) return reject();
  var refMatch = REF_RE.exec(order.reference);
  if (!isCalendarValidDateStamp(refMatch[1])) return reject();

  // 3. Name
  var name = validateText(order.name, NAME_MAX, true);
  if (name === null) return reject();

  // 4. Phone
  var phone = validateText(order.phone, PHONE_MAX, false);
  if (phone === null || !PHONE_RE.test(phone)) return reject();

  // 5. Email
  var email = validateText(order.email, EMAIL_MAX, false);
  if (email === null || !EMAIL_RE.test(email)) return reject();

  // 6. Fulfillment / shipping
  var hasFulfillment = order.fulfillment !== undefined && order.fulfillment !== null && order.fulfillment !== '';
  var hasShippingRegion = order.shippingRegion !== undefined && order.shippingRegion !== null && order.shippingRegion !== '';
  var isLegacyOrder = !hasFulfillment && !hasShippingRegion;

  var fulfillment = hasFulfillment ? order.fulfillment : 'delivery';
  if (fulfillment !== 'delivery' && fulfillment !== 'pickup') return reject();

  var address = '';
  var shippingRegion = '';
  var shippingLabel = '';
  var shippingCost = 0;

  if (isLegacyOrder) {
    shippingLabel = LEGACY_SHIPPING_LABEL;
    shippingCost = 0;
  } else if (fulfillment === 'pickup') {
    address = '';
    shippingRegion = 'pickup';
    shippingLabel = PICKUP_LABEL;
    shippingCost = 0;
  } else {
    if (!hasShippingRegion) return reject();
    shippingRegion = order.shippingRegion;
    if (shippingRegion !== 'west' && shippingRegion !== 'east') return reject();
    address = validateAddress(order.address);
    if (address === null) return reject();
    shippingLabel = SHIPPING[shippingRegion].label;
    shippingCost = SHIPPING[shippingRegion].cost;
  }

  // 7. Payment method
  if (order.paymentMethod !== undefined && order.paymentMethod !== null && order.paymentMethod !== '') {
    if (order.paymentMethod !== PAYMENT_METHOD) return reject();
  } else if (!isLegacyOrder) {
    return reject();
  }

  // 8. Lines (must resolve before touching the sheet or lock)
  var resolved = resolveLines(order);
  if (resolved === null) return reject();
  var totalMYR = resolved.itemsSubtotal + shippingCost;

  // 9. Lock
  var lock = LockService.getScriptLock();
  var acquired = false;
  try {
    lock.waitLock(15000);
    acquired = true;

    var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    var auditSheet = getOrCreateSheet(spreadsheet, AUDIT_SHEET_NAME, AUDIT_HEADERS);

    // Dedup: read Audit column B from row 2 down.
    var lastRow = auditSheet.getLastRow();
    var existingRefs = {};
    if (lastRow >= 2) {
      var refColumn = auditSheet.getRange(2, 2, lastRow - 1, 1).getValues();
      for (var r = 0; r < refColumn.length; r++) {
        existingRefs[String(refColumn[r][0])] = true;
      }
    }
    if (existingRefs[order.reference]) {
      return jsonOutput({ ok: true, reference: order.reference });
    }

    // Rate limit: global counter of accepted orders per hour window.
    var cache = CacheService.getScriptCache();
    var rateKey = 'awarif.accepted.' + Math.floor(Date.now() / RATE_WINDOW_MS);
    var countRaw = cache.get(rateKey);
    var count = countRaw === null ? 0 : parseInt(countRaw, 10);
    if (count >= RATE_MAX_ACCEPTED) return reject();

    var ordersSheet = getOrCreateSheet(spreadsheet, SHEET_NAME, HEADERS);
    var serverNowIso = new Date().toISOString();
    ordersSheet.appendRow([
      serverNowIso,
      order.reference,
      safeCell(name),
      safeCell(phone),
      safeCell(email),
      safeCell(address),
      safeCell(shippingLabel),
      shippingCost,
      safeCell(resolved.items),
      resolved.units,
      totalMYR,
      safeCell(PAYMENT_METHOD),
      FIXED_STATUS
    ]);
    auditSheet.appendRow([serverNowIso, order.reference, resolved.units, totalMYR]);
    cache.put(rateKey, String(count + 1), 3600);

    return jsonOutput({ ok: true, reference: order.reference });
  } catch (err) {
    return reject();
  } finally {
    if (acquired) {
      lock.releaseLock();
    }
  }
}
