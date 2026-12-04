/**
 * AWARIF ERP — Google Apps Script module.
 *
 * Paste this into a SECOND script file in the same Apps Script project that
 * already contains Code.gs (the order-intake Web App). Code.gs writes orders
 * into the "Orders" tab; this module reads that tab and adds inventory,
 * customers, expenses, settings and a dashboard UI.
 *
 * Do not rename the functions here that Code.gs does not define; both files
 * share one global namespace, so avoid duplicating helper names from Code.gs.
 */

var ERP = ERP || {};

ERP.STATUS_LIST = ['Pending verification', 'Verified', 'Shipped', 'Completed', 'Cancelled'];

ERP.ORDERS_HEADERS = [
  'Timestamp', 'Reference', 'Name', 'Phone', 'Email', 'Address', 'Shipping Region',
  'Shipping Cost (MYR)', 'Items', 'Total Units', 'Total (MYR)', 'Payment Method', 'Status'
];

ERP.INVENTORY_HEADERS = ['SKU/Slug', 'Product', 'Unit Price (MYR)', 'Stock On Hand', 'Restock Alert At', 'Notes'];
ERP.EXPENSES_HEADERS = ['Date', 'Category', 'Description', 'Amount (MYR)'];
ERP.SETTINGS_HEADERS = ['Key', 'Value'];

ERP.CATALOG = {
  'aura-kasturi-raudah': 'Aura Kasturi Raudah',
  'aura-kasturi-gaharu': 'Aura Kasturi Gaharu',
  'aura-kasturi-putih': 'Aura Kasturi Putih',
  'aura-kasturi-hitam': 'Aura Kasturi Hitam',
  'aura-kasturi-kijang-asli': 'Aura Kasturi Kijang Asli',
  'aromaterapi-bidara-fresh': 'Aromaterapi Bidara Fresh',
  'aromastick-bidara-fresh': 'Aromastick Bidara Fresh (Inhaler)'
};

ERP.DEFAULT_SETTINGS = {
  'Business name': 'AWARIF',
  'Seller WhatsApp number': '',
  'Cost per kasturi oil (MYR)': '5.5',
  'Cost per bidara oil (MYR)': '7',
  'Cost per inhaler (MYR)': '5'
};

// Server-owned per-slug cost fallbacks, used when a Settings key is missing.
ERP.DEFAULT_COSTS = {
  kasturiOil: 5.5,
  bidaraOil: 7,
  inhaler: 5
};

ERP.DEFAULT_STOCK = 50;
ERP.DEFAULT_ALERT = 5;

ERP.costForSlug = function (settings, slug) {
  var map = ERP.DEFAULT_COSTS;
  if (slug === 'aromastick-bidara-fresh') {
    return Number(settings['Cost per inhaler (MYR)']) || map.inhaler;
  }
  if (slug === 'aromaterapi-bidara-fresh') {
    return Number(settings['Cost per bidara oil (MYR)']) || map.bidaraOil;
  }
  return Number(settings['Cost per kasturi oil (MYR)']) || map.kasturiOil;
};

/* ---------------------------------------------------------------- menu ---- */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('AWARIF ERP')
    .addItem('Open dashboard', 'showDashboard')
    .addItem('Recalculate reports', 'erpRecalculate')
    .addItem('Setup / repair sheets', 'erpSetupSheets')
    .addToUi();
}

function showDashboard() {
  var html = HtmlService.createHtmlOutputFromFile('ERPDashboard')
    .setWidth(1100)
    .setHeight(750);
  SpreadsheetApp.getUi().showModalDialog(html, 'AWARIF ERP');
}

function erpRecalculate() {
  var result = ERP.withUiGuard(function () {
    ERP.ensureSetup();
    ERP.getDashboardData();
    return true;
  });
  ERP.uiToast(
    result.ok ? 'Reports recalculated.' : 'Recalculate failed: ' + result.error
  );
}

function erpSetupSheets() {
  var result = ERP.withUiGuard(function () {
    ERP.ensureSetup();
    return true;
  });
  ERP.uiToast(
    result.ok ? 'Sheets are set up.' : 'Setup failed: ' + result.error
  );
}

/* ------------------------------------------------------------- plumbing ---- */

ERP.ss = function () {
  return SpreadsheetApp.getActiveSpreadsheet();
};

ERP.wrap = function (fn) {
  try {
    return ERP.extendOk(fn());
  } catch (err) {
    return { ok: false, error: String(err && err.message ? err.message : err) };
  }
};

// Ensures every successful return is { ok: true, ...payload }.
ERP.extendOk = function (payload) {
  if (payload && typeof payload === 'object' && payload.ok === true) return payload;
  var out = { ok: true };
  if (payload && typeof payload === 'object') {
    for (var k in payload) {
      if (Object.prototype.hasOwnProperty.call(payload, k)) out[k] = payload[k];
    }
  }
  return out;
};

ERP.withUiGuard = function (fn) {
  return ERP.wrap(fn);
};

// Sheet toast is unavailable in some Google Workspace modes; fall back to a modal-less msgBox.
ERP.uiToast = function (message) {
  try {
    SpreadsheetApp.getActiveSpreadsheet().toast(message, 'AWARIF ERP', 5);
  } catch (errToast) {
    try {
      SpreadsheetApp.getUi().alert('AWARIF ERP', message);
    } catch (errAlert) {
      // No UI available (e.g. headless run); ignore.
    }
  }
};

ERP.getOrCreateSheet = function (name, headers) {
  var ss = ERP.ss();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    return sheet;
  }
  var lastCol = sheet.getLastColumn();
  if (lastCol === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    return sheet;
  }
  var current = sheet.getRange(1, 1, 1, Math.max(lastCol, headers.length)).getValues()[0];
  var same = true;
  for (var i = 0; i < headers.length; i++) {
    if (String(current[i]) !== headers[i]) { same = false; break; }
  }
  if (!same) {
    sheet.insertRowBefore(1);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  }
  return sheet;
};

ERP.ensureSetup = function () {
  ERP.getOrCreateSheet('Inventory', ERP.INVENTORY_HEADERS);
  ERP.getOrCreateSheet('Expenses', ERP.EXPENSES_HEADERS);
  ERP.getOrCreateSheet('Settings', ERP.SETTINGS_HEADERS);
  ERP.seedInventory();
  ERP.seedSettings();
};

ERP.readTable = function (sheet) {
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol === 0) return [];
  return sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
};

/* ------------------------------------------------------------- inventory ---- */

ERP.slugForProductName = function (name) {
  for (var slug in ERP.CATALOG) {
    if (Object.prototype.hasOwnProperty.call(ERP.CATALOG, slug) && ERP.CATALOG[slug] === name) {
      return slug;
    }
  }
  return '';
};

ERP.priceForSlug = function (slug) {
  return slug === 'aromastick-bidara-fresh' ? 10 : 14;
};

ERP.seedInventory = function () {
  var sheet = ERP.ss().getSheetByName('Inventory');
  if (!sheet) return;
  var rows = ERP.readTable(sheet);
  var present = {};
  for (var i = 0; i < rows.length; i++) {
    if (rows[i][0]) present[String(rows[i][0])] = true;
  }
  var toAdd = [];
  for (var slug in ERP.CATALOG) {
    if (Object.prototype.hasOwnProperty.call(ERP.CATALOG, slug) && !present[slug]) {
      toAdd.push([slug, ERP.CATALOG[slug], ERP.priceForSlug(slug), ERP.DEFAULT_STOCK, ERP.DEFAULT_ALERT, '']);
    }
  }
  if (toAdd.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, toAdd.length, 6).setValues(toAdd);
  }
};

ERP.readInventory = function () {
  var sheet = ERP.getOrCreateSheet('Inventory', ERP.INVENTORY_HEADERS);
  var rows = ERP.readTable(sheet);
  var list = [];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (!r[0] && !r[1]) continue;
    list.push({
      sku: String(r[0]),
      product: String(r[1]),
      price: Number(r[2]) || 0,
      stock: Number(r[3]) || 0,
      alertAt: Number(r[4]) || 0,
      notes: String(r[5] || '')
    });
  }
  return list;
};

ERP.readSettings = function () {
  var sheet = ERP.getOrCreateSheet('Settings', ERP.SETTINGS_HEADERS);
  var rows = ERP.readTable(sheet);
  var map = {};
  for (var i = 0; i < rows.length; i++) {
    if (rows[i][0]) map[String(rows[i][0])] = String(rows[i][1]);
  }
  for (var key in ERP.DEFAULT_SETTINGS) {
    if (Object.prototype.hasOwnProperty.call(ERP.DEFAULT_SETTINGS, key) && map[key] === undefined) {
      map[key] = ERP.DEFAULT_SETTINGS[key];
    }
  }
  return map;
};

ERP.seedSettings = function () {
  var sheet = ERP.ss().getSheetByName('Settings');
  if (!sheet) return;
  var rows = ERP.readTable(sheet);
  var present = {};
  for (var i = 0; i < rows.length; i++) {
    if (rows[i][0]) present[String(rows[i][0])] = true;
  }
  var toAdd = [];
  for (var key in ERP.DEFAULT_SETTINGS) {
    if (Object.prototype.hasOwnProperty.call(ERP.DEFAULT_SETTINGS, key) && !present[key]) {
      toAdd.push([key, ERP.DEFAULT_SETTINGS[key]]);
    }
  }
  if (toAdd.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, toAdd.length, 2).setValues(toAdd);
  }
};

/* ---------------------------------------------------------------- orders ---- */

// Reads the Orders tab ONCE. Returns array of order objects.
ERP.readOrders = function () {
  var ss = ERP.ss();
  var sheet = ss.getSheetByName('Orders');
  if (!sheet) return [];
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2) return [];
  var values = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
  var orders = [];
  for (var i = 0; i < values.length; i++) {
    var r = values[i];
    if (!r[1]) continue;
    orders.push({
      rowIndex: i + 2,
      timestamp: r[0] instanceof Date ? r[0].toISOString() : String(r[0] || ''),
      reference: String(r[1]),
      name: String(r[2] || ''),
      phone: String(r[3] || ''),
      email: String(r[4] || ''),
      address: String(r[5] || ''),
      shippingRegion: String(r[6] || ''),
      shippingCost: Number(r[7]) || 0,
      items: String(r[8] || ''),
      totalUnits: Number(r[9]) || 0,
      total: Number(r[10]) || 0,
      paymentMethod: String(r[11] || ''),
      status: String(r[12] || 'Pending verification')
    });
  }
  return orders;
};

// "Aura Kasturi Gaharu x2; Aromastick Bidara Fresh (Inhaler) x1" -> {slug: qty}
ERP.parseItems = function (itemsText) {
  var counts = {};
  var parts = String(itemsText || '').split(';');
  for (var i = 0; i < parts.length; i++) {
    var part = parts[i].trim();
    if (!part) continue;
    var m = /^(.*)\s+x(\d+)$/.exec(part);
    if (!m) continue;
    var name = m[1].trim();
    var qty = parseInt(m[2], 10);
    if (!qty || qty < 1) continue;
    for (var slug in ERP.CATALOG) {
      if (Object.prototype.hasOwnProperty.call(ERP.CATALOG, slug) && ERP.CATALOG[slug] === name) {
        counts[slug] = (counts[slug] || 0) + qty;
        break;
      }
    }
  }
  return counts;
};

ERP.dateKey = function (d) {
  var y = d.getFullYear();
  var m = ('0' + (d.getMonth() + 1)).slice(-2);
  var day = ('0' + d.getDate()).slice(-2);
  return y + '-' + m + '-' + day;
};

ERP.parseTimestamp = function (iso) {
  var d = new Date(iso);
  return isNaN(d.getTime()) ? null : d;
};

/* ------------------------------------------------------- client API ---- */

function getDashboardData() {
  return ERP.wrap(function () {
    ERP.ensureSetup();
    var orders = ERP.readOrders();
    var inventory = ERP.readInventory();
    var settings = ERP.readSettings();
    var expenses = ERP.readExpenses();

    var now = new Date();
    var todayKey = ERP.dateKey(now);
    var msDay = 24 * 60 * 60 * 1000;
    var cutoff7 = now.getTime() - 7 * msDay;
    var cutoff30 = now.getTime() - 30 * msDay;

    var revenueToday = 0, revenue7 = 0, revenue30 = 0;
    var orders30 = 0;
    var statusCounts = {};
    var pending = [];
    var unitsBySlug = {};
    var profit30 = 0;

    for (var i = 0; i < orders.length; i++) {
      var o = orders[i];
      if (o.status === 'Cancelled') continue;
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
      if (o.status === 'Pending verification') {
        pending.push({
          reference: o.reference, timestamp: o.timestamp, name: o.name,
          phone: o.phone, total: o.total, totalUnits: o.totalUnits
        });
      }
      var t = ERP.parseTimestamp(o.timestamp);
      var orderProfit = 0;
      var items = ERP.parseItems(o.items);
      for (var slug in items) {
        if (Object.prototype.hasOwnProperty.call(items, slug)) {
          unitsBySlug[slug] = (unitsBySlug[slug] || 0) + items[slug];
          orderProfit += items[slug] * ERP.costForSlug(settings, slug);
        }
      }
      if (t) {
        var key = ERP.dateKey(t);
        if (key === todayKey) revenueToday += o.total;
        if (t.getTime() >= cutoff7) revenue7 += o.total;
        if (t.getTime() >= cutoff30) {
          revenue30 += o.total;
          orders30 += 1;
          profit30 += (o.total - o.shippingCost) - orderProfit;
        }
      }
    }

    // Expenses in last 30 days
    var expenses30 = 0;
    for (var e = 0; e < expenses.length; e++) {
      var ed = ERP.parseTimestamp(expenses[e].date);
      if (ed && ed.getTime() >= cutoff30) expenses30 += expenses[e].amount;
    }
    profit30 -= expenses30;

    // Low stock
    var lowStock = [];
    for (var s = 0; s < inventory.length; s++) {
      if (inventory[s].stock <= inventory[s].alertAt) {
        lowStock.push(inventory[s]);
      }
    }

    var unitsSoldPerProduct = [];
    for (var slug2 in unitsBySlug) {
      if (Object.prototype.hasOwnProperty.call(unitsBySlug, slug2)) {
        unitsSoldPerProduct.push({ slug: slug2, product: ERP.CATALOG[slug2] || slug2, units: unitsBySlug[slug2] });
      }
    }
    unitsSoldPerProduct.sort(function (a, b) { return b.units - a.units; });

    var recent = orders.slice(-20).reverse();

    return {
      ok: true,
      generatedAt: now.toISOString(),
      businessName: settings['Business name'] || 'AWARIF',
      whatsappConfigured: String(settings['Seller WhatsApp number'] || '').replace(/\D/g, '').length > 0,
      kpis: {
        revenueToday: revenueToday,
        revenue7d: revenue7,
        revenue30d: revenue30,
        orders30d: orders30,
        profit30d: profit30,
        expenses30d: expenses30,
        pendingCount: statusCounts['Pending verification'] || 0
      },
      ordersByStatus: statusCounts,
      inventory: inventory,
      expenses: expenses.slice().reverse(),
      pendingVerification: pending.slice().reverse(),
      unitsSoldPerProduct: unitsSoldPerProduct,
      lowStock: lowStock,
      recentOrders: recent
    };
  });
}

function getOrders(filter) {
  return ERP.wrap(function () {
    ERP.ensureSetup();
    var orders = ERP.readOrders();
    var f = filter || {};
    var q = String(f.search || '').toLowerCase();
    var status = String(f.status || '');
    var out = [];
    for (var i = orders.length - 1; i >= 0; i--) {
      var o = orders[i];
      if (status && o.status !== status) continue;
      if (q && o.reference.toLowerCase().indexOf(q) === -1 && o.name.toLowerCase().indexOf(q) === -1) continue;
      out.push(o);
    }
    return { ok: true, orders: out, statuses: ERP.STATUS_LIST };
  });
}

function setOrderStatus(reference, newStatus) {
  return ERP.wrap(function () {
    if (ERP.STATUS_LIST.indexOf(newStatus) === -1) {
      return { ok: false, error: 'Invalid status: ' + newStatus };
    }
    var ss = ERP.ss();
    var sheet = ss.getSheetByName('Orders');
    if (!sheet) return { ok: false, error: 'Orders sheet not found' };
    var lastRow = sheet.getLastRow();
    if (lastRow < 2) return { ok: false, error: 'No orders found' };
    // Single read of the Reference column, single write of the Status cell.
    var refs = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
    for (var i = refs.length - 1; i >= 0; i--) {
      if (String(refs[i][0]) === String(reference)) {
        sheet.getRange(i + 2, 13).setValue(newStatus);
        return { ok: true, reference: reference, status: newStatus };
      }
    }
    return { ok: false, error: 'Order not found: ' + reference };
  });
}

function adjustStock(sku, delta, note) {
  return ERP.wrap(function () {
    var sheet = ERP.ss().getSheetByName('Inventory');
    if (!sheet) return { ok: false, error: 'Inventory sheet not found' };
    var lastRow = sheet.getLastRow();
    if (lastRow < 2) return { ok: false, error: 'Inventory is empty' };
    var values = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
    var d = Number(delta);
    if (!isFinite(d) || d === 0) return { ok: false, error: 'Delta must be a non-zero number' };
    for (var i = 0; i < values.length; i++) {
      if (String(values[i][0]) === String(sku)) {
        var newStock = (Number(values[i][3]) || 0) + Math.round(d);
        if (newStock < 0) return { ok: false, error: 'Stock cannot go below zero (current ' + values[i][3] + ')' };
        sheet.getRange(i + 2, 4).setValue(newStock);
        if (note) {
          sheet.getRange(i + 2, 6).setValue(String(note));
        }
        return { ok: true, sku: sku, stock: newStock };
      }
    }
    return { ok: false, error: 'SKU not found: ' + sku };
  });
}

/* ------------------------------------------------------------- customers ---- */

function getCustomers() {
  return ERP.wrap(function () {
    ERP.ensureSetup();
    var orders = ERP.readOrders();
    var map = {};
    for (var i = 0; i < orders.length; i++) {
      var o = orders[i];
      if (o.status === 'Cancelled') continue;
      var key = o.phone || o.email || o.name;
      if (!key) continue;
      if (!map[key]) {
        map[key] = { name: o.name, phone: o.phone, email: o.email, ordersCount: 0, totalSpent: 0, lastOrder: '' };
      }
      var c = map[key];
      if (o.name && (!c.name || c.name.length < o.name.length)) c.name = o.name;
      if (o.email && !c.email) c.email = o.email;
      c.ordersCount += 1;
      c.totalSpent += o.total;
      if (o.timestamp > c.lastOrder) c.lastOrder = o.timestamp;
    }
    var list = [];
    for (var k in map) {
      if (Object.prototype.hasOwnProperty.call(map, k)) list.push(map[k]);
    }
    list.sort(function (a, b) { return b.totalSpent - a.totalSpent; });
    return { ok: true, customers: list };
  });
}

/* -------------------------------------------------------------- expenses ---- */

ERP.readExpenses = function () {
  var sheet = ERP.getOrCreateSheet('Expenses', ERP.EXPENSES_HEADERS);
  var rows = ERP.readTable(sheet);
  var list = [];
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (!r[0] && !r[3]) continue;
    list.push({
      rowIndex: i + 2,
      date: r[0] instanceof Date ? r[0].toISOString() : String(r[0] || ''),
      category: String(r[1] || ''),
      description: String(r[2] || ''),
      amount: Number(r[3]) || 0
    });
  }
  return list;
};

function addExpense(expense) {
  return ERP.wrap(function () {
    ERP.ensureSetup();
    var e = expense || {};
    var amount = Number(e.amount);
    if (!isFinite(amount) || amount <= 0) return { ok: false, error: 'Amount must be a positive number' };
    var sheet = ERP.getOrCreateSheet('Expenses', ERP.EXPENSES_HEADERS);
    var dateVal;
    if (e.date) {
      dateVal = new Date(e.date);
      if (isNaN(dateVal.getTime())) return { ok: false, error: 'Invalid date' };
    } else {
      dateVal = new Date();
    }
    sheet.appendRow([dateVal, String(e.category || 'General'), String(e.description || ''), amount]);
    return { ok: true };
  });
}

function getExpenses() {
  return ERP.wrap(function () {
    ERP.ensureSetup();
    var list = ERP.readExpenses();
    return { ok: true, expenses: list.slice().reverse() };
  });
}

/* --------------------------------------------------------------- reports ---- */

function getReport(month) {
  return ERP.wrap(function () {
    ERP.ensureSetup();
    // month format: "YYYY-MM". Defaults to current month.
    var m = String(month || '');
    if (!/^\d{4}-\d{2}$/.test(m)) {
      var n = new Date();
      m = n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2);
    }
    var prefix = m + '-';

    var orders = ERP.readOrders();
    var revenue = 0, units = 0, orderCount = 0;
    var perProduct = {};
    for (var i = 0; i < orders.length; i++) {
      var o = orders[i];
      if (o.status === 'Cancelled') continue;
      if (String(o.timestamp).slice(0, 7) !== m) continue;
      revenue += o.total;
      units += o.totalUnits;
      orderCount += 1;
      var items = ERP.parseItems(o.items);
      for (var slug in items) {
        if (Object.prototype.hasOwnProperty.call(items, slug)) {
          if (!perProduct[slug]) {
            perProduct[slug] = { slug: slug, product: ERP.CATALOG[slug] || slug, units: 0, revenue: 0, price: ERP.priceForSlug(slug) };
          }
          perProduct[slug].units += items[slug];
          perProduct[slug].revenue += items[slug] * ERP.priceForSlug(slug);
        }
      }
    }

    var expenses = ERP.readExpenses();
    var expensesTotal = 0;
    var expenseRows = [];
    for (var e = 0; e < expenses.length; e++) {
      if (String(expenses[e].date).slice(0, 7) !== m) continue;
      expensesTotal += expenses[e].amount;
      expenseRows.push(expenses[e]);
    }

    var settings = ERP.readSettings();
    var cogs = 0;
    for (var slug2 in perProduct) {
      if (Object.prototype.hasOwnProperty.call(perProduct, slug2)) {
        cogs += perProduct[slug2].units * ERP.costForSlug(settings, slug2);
      }
    }
    // Shipping is pass-through revenue; profit counts product revenue only.
    var profit = 0;
    for (var slug3 in perProduct) {
      if (Object.prototype.hasOwnProperty.call(perProduct, slug3)) {
        profit += perProduct[slug3].revenue;
      }
    }
    profit = profit - cogs - expensesTotal;

    var productList = [];
    for (var slug4 in perProduct) {
      if (Object.prototype.hasOwnProperty.call(perProduct, slug4)) productList.push(perProduct[slug4]);
    }
    productList.sort(function (a, b) { return b.units - a.units; });

    return {
      ok: true,
      month: m,
      revenue: revenue,
      units: units,
      orderCount: orderCount,
      cogs: cogs,
      expenses: expensesTotal,
      expenseRows: expenseRows,
      profit: profit,
      perProduct: productList
    };
  });
}

/* -------------------------------------------------------------- settings ---- */

function getSettings() {
  return ERP.wrap(function () {
    ERP.ensureSetup();
    return { ok: true, settings: ERP.readSettings() };
  });
}

function saveSettings(settings) {
  return ERP.wrap(function () {
    ERP.ensureSetup();
    if (!settings || typeof settings !== 'object') return { ok: false, error: 'settings object required' };
    var sheet = ERP.getOrCreateSheet('Settings', ERP.SETTINGS_HEADERS);
    var rows = ERP.readTable(sheet);
    var rowByKey = {};
    for (var i = 0; i < rows.length; i++) {
      if (rows[i][0]) rowByKey[String(rows[i][0])] = i + 2;
    }
    for (var key in settings) {
      if (!Object.prototype.hasOwnProperty.call(settings, key)) continue;
      if (rowByKey[key]) {
        sheet.getRange(rowByKey[key], 2).setValue(String(settings[key]));
      } else {
        sheet.appendRow([key, String(settings[key])]);
      }
    }
    return { ok: true, settings: ERP.readSettings() };
  });
}
