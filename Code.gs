/**
 * MASAURHI BAZAAR
 * Professional E-Commerce Backend
 * Version 2.0
 */

const CONFIG = {
  SHEET_ID: 'PASTE_YOUR_GOOGLE_SHEET_ID_HERE',
  PRODUCTS_SHEET: 'Products',
  ORDERS_SHEET: 'Orders',
  STORE_NAME: 'MASAURHI BAZAAR'
};

const PRODUCT_HEADERS = [
  'id',
  'name',
  'category',
  'price',
  'shop',
  'phone',
  'image',
  'stock',
  'approved',
  'createdAt'
];

const ORDER_HEADERS = [
  'orderId',
  'customerName',
  'phone',
  'area',
  'address',
  'paymentMethod',
  'itemsJson',
  'total',
  'status',
  'createdAt'
];

// ===================================
// DATABASE SETUP
// ===================================

function setup() {

  const ss = SpreadsheetApp.openById(CONFIG.SHEET_ID);

  createSheet(ss, CONFIG.PRODUCTS_SHEET, PRODUCT_HEADERS);

  createSheet(ss, CONFIG.ORDERS_SHEET, ORDER_HEADERS);

  return 'MASAURHI BAZAAR Setup Successful';

}

function createSheet(ss, name, headers) {

  let sheet = ss.getSheetByName(name);

  if (!sheet) {
    sheet = ss.insertSheet(name);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
  }

  sheet.setFrozenRows(1);

  sheet.getRange(1, 1, 1, headers.length)
    .setBackground('#075b3b')
    .setFontColor('#ffffff')
    .setFontWeight('bold');

  sheet.autoResizeColumns(1, headers.length);

}

// ===================================
// WEBSITE API
// ===================================

function doGet(e) {

  const action = e.parameter.action || 'products';

  if (action === 'products') {
    return jsonResponse(getProducts());
  }

  return jsonResponse({
    ok: false,
    message: 'Invalid request'
  });

}

function doPost(e) {

  try {

    const data = JSON.parse(e.postData.contents);

    switch (data.action) {

      case 'placeOrder':
        return jsonResponse(placeOrder(data));

      case 'addProduct':
        return jsonResponse(addProduct(data));

      case 'listOrders':
        return jsonResponse(listOrders(data));

      case 'updateOrder':
        return jsonResponse(updateOrder(data));

      case 'listPendingProducts':
        return jsonResponse(listPendingProducts(data));

      case 'approveProduct':
        return jsonResponse(approveProduct(data));

      default:
        return jsonResponse({
          ok: false,
          message: 'Invalid action'
        });

    }

  } catch (error) {

    return jsonResponse({
      ok: false,
      message: error.message
    });

  }

}

// ===================================
// GET PRODUCTS
// ===================================

function getProducts() {

  const sheet = getSheet(CONFIG.PRODUCTS_SHEET);

  const data = sheet.getDataRange().getValues();

  if (data.length < 2) {
    return { ok: true, products: [] };
  }

  const headers = data.shift();

  const products = data
    .map(row => {

      let obj = {};

      headers.forEach((header, i) => {
        obj[header] = row[i];
      });

      return obj;

    })
    .filter(p =>
      String(p.approved).toLowerCase() === 'yes' &&
      Number(p.stock) > 0
    );

  return {
    ok: true,
    products: products
  };

}

// ===================================
// CUSTOMER ORDER
// ===================================

function placeOrder(data) {

  const customer = data.customer || {};

  const phone = String(customer.phone || '').trim();

  const items = data.items || [];

  if (!customer.name) {
    return errorResponse('Customer name required');
  }

  if (!/^[6-9]\d{9}$/.test(phone)) {
    return errorResponse('Valid mobile number required');
  }

  if (!customer.address || !customer.area) {
    return errorResponse('Complete address required');
  }

  if (!items.length) {
    return errorResponse('Cart is empty');
  }

  const lock = LockService.getScriptLock();

  lock.waitLock(10000);

  try {

    const sheet = getSheet(CONFIG.PRODUCTS_SHEET);

    const rows = sheet.getDataRange().getValues();

    const headers = rows[0];

    const idCol = headers.indexOf('id');
    const priceCol = headers.indexOf('price');
    const stockCol = headers.indexOf('stock');
    const approvedCol = headers.indexOf('approved');
    const nameCol = headers.indexOf('name');
    const shopCol = headers.indexOf('shop');

    let total = 0;
    const finalItems = [];

    // Validate all products and stock before reducing stock.
    const productRows = {};

    for (let i = 1; i < rows.length; i++) {
      productRows[String(rows[i][idCol])] = {
        row: i + 1,
        values: rows[i]
      };
    }

    for (const item of items) {

      const product = productRows[String(item.id)];

      const qty = Math.floor(Number(item.qty));

      if (!product || qty < 1) {
        return errorResponse('Invalid product or quantity');
      }

      const p = product.values;

      if (String(p[approvedCol]).toLowerCase() !== 'yes') {
        return errorResponse('Product unavailable');
      }

      const price = Number(p[priceCol]);
      const stock = Number(p[stockCol]);

      if (stock < qty) {
        return errorResponse('Insufficient stock: ' + p[nameCol]);
      }

      total += price * qty;

      finalItems.push({
        id: String(item.id),
        name: String(p[nameCol]),
        price: price,
        qty: qty,
        shop: String(p[shopCol])
      });

    }

    // Reduce stock only after all validation.
    for (const item of finalItems) {

      const product = productRows[item.id];

      const p = product.values;

      sheet.getRange(product.row, stockCol + 1)
        .setValue(Number(p[stockCol]) - item.qty);

    }

    const orderId =
      'MB-' +
      Utilities.getUuid().substring(0, 8).toUpperCase();

    const orderSheet = getSheet(CONFIG.ORDERS_SHEET);

    orderSheet.appendRow([

      orderId,
      customer.name,
      phone,
      customer.area,
      customer.address,
      data.paymentMethod || 'Cash on Delivery',
      JSON.stringify(finalItems),
      total,
      'Pending',
      new Date()

    ]);

    return {
      ok: true,
      orderId: orderId,
      total: total,
      message: 'Order successfully placed'
    };

  } finally {

    lock.releaseLock();

  }

}

// ===================================
// SELLER ADD PRODUCT
// ===================================

function addProduct(data) {

  if (!isSeller(data.pin)) {
    return errorResponse('Wrong Seller PIN');
  }

  if (
    !data.name ||
    !data.shop ||
    !data.category ||
    !data.phone ||
    Number(data.price) <= 0
  ) {

    return errorResponse('All required fields must be filled');

  }

  if (!/^[6-9]\d{9}$/.test(String(data.phone))) {
    return errorResponse('Invalid seller phone number');
  }

  const sheet = getSheet(CONFIG.PRODUCTS_SHEET);

  const productId =
    'PR-' +
    Utilities.getUuid().substring(0, 8).toUpperCase();

  sheet.appendRow([

    productId,
    data.name,
    data.category,
    Number(data.price),
    data.shop,
    data.phone,
    data.image || '',
    Number(data.stock) || 0,
    'No',
    new Date()

  ]);

  return {
    ok: true,
    message: 'Product submitted for approval'
  };

}

// ===================================
// ADMIN VIEW ORDERS
// ===================================

function listOrders(data) {

  if (!isAdmin(data.pin)) {
    return errorResponse('Wrong Admin PIN');
  }

  const sheet = getSheet(CONFIG.ORDERS_SHEET);

  const orders = readObjects(sheet);

  orders.reverse();

  return {
    ok: true,
    orders: orders.map(o => ({

      orderId: String
