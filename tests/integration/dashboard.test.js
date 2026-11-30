import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { normalizeConfig } from '../../src/module-config.js';
import { LOGISTICS_KEYS } from '../../src/storage.js';

const html = fs.readFileSync(fileURLToPath(new URL('../../index.html', import.meta.url)), 'utf8');
const DEMO_FLAG_KEY = 'logistics:demo_data_loaded_v1';
const STORAGE_KEYS = [...Object.values(LOGISTICS_KEYS), DEMO_FLAG_KEY];

let dom;

function qs(id){ return document.getElementById(id); }
function change(el){ el.dispatchEvent(new dom.window.Event('change', { bubbles: true })); }
function snapshotStorage(){
  return Object.fromEntries(STORAGE_KEYS.map(key => [key, window.localStorage.getItem(key)]));
}

beforeEach(async () => {
  dom = new JSDOM(html, { url: 'http://localhost/' });
  const w = dom.window;
  globalThis.window = w;
  globalThis.document = w.document;
  globalThis.localStorage = w.localStorage;
  globalThis.alert = vi.fn(() => { throw new Error('alert() no debe usarse; usa avisos en la interfaz'); });
  globalThis.confirm = vi.fn(() => true);
  w.scrollTo = vi.fn();
  w.localStorage.clear();
});

afterEach(() => {
  dom.window.close();
});

async function bootWith(configOverride){
  vi.resetModules();
  const { initApp } = await import('../../src/app.js');
  await initApp(normalizeConfig(configOverride));
}

describe('User Story 3 - home dashboard with record stats', () => {
  it('opens on the dashboard with all other views hidden', async () => {
    await bootWith(undefined);
    expect(qs('view-dashboard').hidden).toBe(false);
    expect(qs('view-entities').hidden).toBe(true);
    expect(qs('view-documents').hidden).toBe(true);
    expect(qs('view-search').hidden).toBe(true);
  });

  it('shows only the four required indicators as visible dashboard content', async () => {
    await bootWith(undefined);
    const visibleStatIds = [...qs('view-dashboard').querySelectorAll('.stat-card')]
      .filter(card => !card.closest('[hidden]'))
      .map(card => card.querySelector('.stat-value')?.id);
    expect(visibleStatIds).toEqual(['stat-products', 'stat-warehouses', 'stat-units', 'stat-alerts']);
    expect(qs('dashboard-quick-actions')).toBeNull();
    expect([...qs('view-dashboard').querySelectorAll('[data-goto]')].some(el => !el.closest('[hidden]'))).toBe(false);
  });

  it('does not render quick actions', async () => {
    await bootWith(undefined);
    expect(qs('dashboard-quick-actions')).toBeNull();
  });

  it('shows the demo action in the top bar only for base.manage (FR-156, SC-078)', async () => {
    await bootWith(undefined);
    expect(qs('demo-data-action').closest('.topbar')).not.toBeNull();
    expect(qs('demo-data-action').hidden).toBe(false);
    expect(qs('view-dashboard').querySelector('#load-demo-data')).toBeNull();

    const select = qs('active-user-select');
    select.value = '3';
    change(select);
    expect(qs('demo-data-action').hidden).toBe(true);

    select.value = '1';
    change(select);
    expect(qs('demo-data-action').hidden).toBe(false);
  });

  it('loads demo data from the top bar and reports every seeded record type', async () => {
    await bootWith(undefined);
    const { getDemoDataSummary } = await import('../../src/domain/demo-data.js');
    const button = qs('load-demo-data');

    expect(button.closest('.topbar')).not.toBeNull();
    expect(qs('demo-data-status').closest('.topbar')).not.toBeNull();
    button.click();

    const status = qs('demo-data-status').textContent;
    ['Productos:', 'Bodegas:', 'Stock:', 'Movimientos:', 'Transferencias:', 'Órdenes:', 'Envíos:'].forEach(label => {
      expect(status).toContain(label);
    });
    expect(qs('demo-data-status').classList.contains('is-success')).toBe(true);
    expect(qs('demo-data-status').classList.contains('is-error')).toBe(false);
    expect(button.disabled).toBe(true);
    expect(button.textContent).toBe('Datos de demostración cargados');
    expect(getDemoDataSummary().loaded).toBe(true);
    expect([...qs('view-dashboard').querySelectorAll('.stat-card')]
      .filter(card => !card.closest('[hidden]'))).toHaveLength(4);
  });

  it('does not duplicate or write records on a second load', async () => {
    await bootWith(undefined);
    const { loadDemoData, getDemoDataSummary } = await import('../../src/domain/demo-data.js');
    const button = qs('load-demo-data');
    button.click();

    const first = getDemoDataSummary();
    const before = snapshotStorage();
    button.click();
    expect(snapshotStorage()).toEqual(before);
    expect(getDemoDataSummary()).toEqual(first);

    const second = loadDemoData();
    expect(second.alreadyLoaded).toBe(true);
    expect(second.message).toContain('No se modificó ningún registro');
    expect(snapshotStorage()).toEqual(before);
  });

  it('shows the write failure in the status and restores the previous state', async () => {
    await bootWith(undefined);
    const before = snapshotStorage();
    const originalSetItem = dom.window.Storage.prototype.setItem;
    dom.window.Storage.prototype.setItem = function(key, value){
      if(key === LOGISTICS_KEYS.shipments) throw new Error('Escritura bloqueada');
      return originalSetItem.call(this, key, value);
    };
    try{
      qs('load-demo-data').click();
    } finally {
      dom.window.Storage.prototype.setItem = originalSetItem;
    }

    expect(qs('demo-data-status').classList.contains('is-error')).toBe(true);
    expect(qs('demo-data-status').textContent).toContain('Escritura bloqueada');
    expect(qs('load-demo-data').disabled).toBe(false);
    expect(window.localStorage.getItem(DEMO_FLAG_KEY)).toBeNull();
    expect(snapshotStorage()).toEqual(before);
  });

  it('shows a validation error without leaving partial records', async () => {
    await bootWith(undefined);
    window.localStorage.setItem(LOGISTICS_KEYS.stock, JSON.stringify([{
      stock_id: 999, product_id: 9999, warehouse_id: 9999, quantity_available: 5,
      min_stock_level: 0, update_date: '2026-01-01',
      demo_batch: 'logistics-demo-v1', demo_key: 'stock::corrupt'
    }]));
    const before = snapshotStorage();

    qs('load-demo-data').click();

    expect(qs('demo-data-status').classList.contains('is-error')).toBe(true);
    expect(qs('demo-data-status').textContent).toContain('no son coherentes');
    expect(qs('load-demo-data').disabled).toBe(false);
    expect(snapshotStorage()).toEqual(before);
  });

  it('no muta datos, permisos ni usuario activo al aplicar el pulido de HU-17 (FR-167, SC-089)', async () => {
    await bootWith(undefined);
    const snapshot = () => {
      const pairs = [];
      for(let i = 0; i < dom.window.localStorage.length; i += 1){
        const key = dom.window.localStorage.key(i);
        pairs.push(`${key}=${dom.window.localStorage.getItem(key)}`);
      }
      return pairs.sort().join('|');
    };
    const before = snapshot();
    const activeTab = () => document.querySelector('#view-movements .tab-button[aria-selected="true"]');

    qs('nav-movements').click();
    activeTab().dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(activeTab().dataset.tab).toBe('exits');
    qs('nav-dashboard').click();

    expect(snapshot()).toBe(before);
    expect(qs('active-user-select').value).toBe('1');
  });

});
