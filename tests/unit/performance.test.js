import { describe, it, expect, beforeEach } from 'vitest';
import {
  saveProductCategories, saveUsers, saveProducts, saveWarehouses, saveStock,
  saveMovements, loadMovements, saveTransfers, saveReplenishments, loadReplenishments
} from '../../src/storage.js';
import { searchProducts } from '../../src/domain/products.js';
import { searchWarehouses } from '../../src/domain/warehouses.js';
import { listStock } from '../../src/domain/stock.js';
import { registerMovement, listMovements } from '../../src/domain/movements.js';
import { requestTransfer, listTransfers } from '../../src/domain/transfers.js';
import { listAlerts } from '../../src/domain/alerts.js';
import { requestReplenishment, listReplenishments } from '../../src/domain/replenishments.js';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear()
};

const RECORD_COUNT = 500;
const SPEC_BUDGET_MS = {
  WAREHOUSE_LIST: 2000,
  STOCK_FILTER: 2000,
  ALERT_FILTER: 2000,
  MOVEMENT_REGISTER: 30000,
  TRANSFER_REQUEST: 45000,
  REPLENISHMENT_REQUEST: 30000
};
const REQUEST_DATE = '2026-11-29T00:00:00.000Z';

function expectWithinSpecBudget(start, budgetMs){
  expect(performance.now() - start).toBeLessThan(budgetMs);
}

function seedMovements(){
  saveMovements(Array.from({ length: RECORD_COUNT }, (_, i) => ({
    transaction_id: i + 1,
    product_id: (i % RECORD_COUNT) + 1,
    warehouse_id: (i % RECORD_COUNT) + 1,
    transaction_type: 'entrada',
    quantity: 1,
    user_id: 1,
    transaction_date: REQUEST_DATE
  })));
}

function seedTransfers(){
  saveTransfers(Array.from({ length: RECORD_COUNT }, (_, i) => ({
    transfer_id: i + 1,
    product_id: (i % RECORD_COUNT) + 1,
    source_warehouse_id: 1,
    target_warehouse_id: (i % RECORD_COUNT) + 2,
    quantity: 1,
    status: 'pendiente',
    transfer_date: REQUEST_DATE,
    created_by: 1
  })));
}

function seedReplenishments(){
  saveReplenishments(Array.from({ length: RECORD_COUNT }, (_, i) => ({
    request_id: i + 1,
    product_id: (i % RECORD_COUNT) + 1,
    warehouse_id: (i % RECORD_COUNT) + 1,
    quantity: 1,
    status: 'pendiente',
    request_date: REQUEST_DATE,
    created_by: 1
  })));
}

beforeEach(() => {
  store.clear();
  saveProductCategories([{ category_id: 1, category_name: 'General' }]);
  saveUsers([{ user_id: 1, user_name: 'Ana', role: 'administrador' }]);

  const products = Array.from({ length: RECORD_COUNT }, (_, i) => ({
    product_id: i + 1, sku: `SKU-${i}`, product_name: `Producto ${i}`, category_id: 1,
    sale_price: 10, status: 'activo', unit_price: 10
  }));
  saveProducts(products);

  const warehouses = Array.from({ length: RECORD_COUNT }, (_, i) => ({
    warehouse_id: i + 1, name: `Bodega ${i}`, location: 'Santiago', status: 'activo'
  }));
  saveWarehouses(warehouses);

  const stock = Array.from({ length: RECORD_COUNT }, (_, i) => ({
    stock_id: i + 1, product_id: (i % RECORD_COUNT) + 1, warehouse_id: (i % RECORD_COUNT) + 1,
    quantity_available: i === 0 ? 100 : i, min_stock_level: i % 7 === 0 ? 50 : 0, update_date: '2026-11-05'
  }));
  saveStock(stock);
});

describe('performance with 500 records', () => {
  it('keeps product search correct with 500 records (FR-032, SC-004)', () => {
    const results = searchProducts('Producto 1');
    expect(results.length).toBeGreaterThan(0);
    expect(results.every(p => p.product_name.toLowerCase().includes('producto 1'))).toBe(true);
  });

  it('lists and searches warehouses within 2 seconds with 500 records (SC-024)', () => {
    const start = performance.now();
    const listed = searchWarehouses('');
    const searched = searchWarehouses('Bodega 1');
    expectWithinSpecBudget(start, SPEC_BUDGET_MS.WAREHOUSE_LIST);
    expect(listed.length).toBe(RECORD_COUNT);
    expect(searched.length).toBeGreaterThan(0);
  });

  it('filters stock within 2 seconds with 500 records (SC-017)', () => {
    const start = performance.now();
    const results = listStock({ productId: 5, warehouseId: 5 });
    expectWithinSpecBudget(start, SPEC_BUDGET_MS.STOCK_FILTER);
    expect(results.length).toBe(1);
    expect(results[0].stock_id).toBe(5);
  });

  it('filters alerts within 2 seconds with 500 records (SC-033)', () => {
    const start = performance.now();
    const results = listAlerts({ productId: 8, warehouseId: 8 });
    expectWithinSpecBudget(start, SPEC_BUDGET_MS.ALERT_FILTER);
    expect(results.length).toBe(1);
    expect(results[0].deficit).toBe(43);
  });

  it('lists 500 movements with correct enrichment (FR-032, SC-004)', () => {
    seedMovements();
    const results = listMovements({ productId: 1 });
    expect(results.length).toBe(1);
    expect(results[0].product_name).toBe('Producto 0');
    expect(results[0].warehouse_name).toBe('Bodega 0');
    expect(results[0].user_name).toBe('Ana');
  });

  it('registers a movement with 500 existing records within 30 seconds (SC-019)', () => {
    seedMovements();
    const start = performance.now();
    const result = registerMovement({ type: 'entrada', productId: 1, warehouseId: 1, quantity: 1, userId: 1 });
    expectWithinSpecBudget(start, SPEC_BUDGET_MS.MOVEMENT_REGISTER);
    expect(result.success).toBe(true);
    expect(loadMovements().length).toBe(RECORD_COUNT + 1);
  });

  it('lists 500 transfers with correct filters (FR-032, SC-004)', () => {
    seedTransfers();
    const results = listTransfers({ sourceWarehouseId: 1, status: 'pendiente' });
    expect(results.length).toBe(RECORD_COUNT);
    expect(results[0].transfer_id).toBe(RECORD_COUNT);
    expect(results[0].source_warehouse_name).toBe('Bodega 0');
    expect(results[0].created_by_name).toBe('Ana');
  });

  it('requests a transfer with 500 existing records within 45 seconds (SC-027)', () => {
    seedTransfers();
    const start = performance.now();
    const result = requestTransfer({ productId: 1, sourceWarehouseId: 1, targetWarehouseId: 2, quantity: 1, createdBy: 1 });
    expectWithinSpecBudget(start, SPEC_BUDGET_MS.TRANSFER_REQUEST);
    expect(result.success).toBe(true);
    expect(listTransfers().length).toBe(RECORD_COUNT + 1);
  });

  it('lists 500 replenishment requests with correct filters (FR-032, SC-004)', () => {
    seedReplenishments();
    const results = listReplenishments({ status: 'pendiente', warehouseId: 1 });
    expect(results.length).toBe(1);
    expect(results[0].product_name).toBe('Producto 0');
    expect(results[0].warehouse_name).toBe('Bodega 0');
    expect(results[0].created_by_name).toBe('Ana');
  });

  it('creates a replenishment from an alert with 500 existing records within 30 seconds (SC-035)', () => {
    seedReplenishments();
    const stockBefore = listStock({ productId: 2, warehouseId: 2 });
    const start = performance.now();
    const result = requestReplenishment({ productId: 2, warehouseId: 2, quantity: 1, createdBy: 1, source: 'alert' });
    expectWithinSpecBudget(start, SPEC_BUDGET_MS.REPLENISHMENT_REQUEST);
    expect(result.success).toBe(true);
    expect(result.request.source).toBe('alert');
    expect(loadReplenishments().length).toBe(RECORD_COUNT + 1);
    expect(listStock({ productId: 2, warehouseId: 2 })).toEqual(stockBefore);
  });
});
