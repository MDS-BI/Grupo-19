# Quickstart: Coherent Logistics Seed Data

**Feature**: `003-seed-data`

## Prerequisites

- Node.js and npm dependencies installed (`npm install`).
- `localStorage` limpio o perfil aislado para validar el lote; para reconstruir el MVP sin borrar datos, seguir la guía de `002-logistica-inventario/quickstart.md`.
- Active user with `base.manage` permission (seed provides user ID 1 with admin role).

## Automated validation

```powershell
npx vitest run
npm run build
git diff --check
```

Expected:

- `tests/unit/demo-data.test.js` verifies fixture minimums, derived stock, canonical states, edge cases, idempotency and preservation.
- `tests/integration/dashboard.test.js` verifies the load button updates the summary without adding visible KPI cards.
- `tests/integration/orders.test.js`, `shipments.test.js` and `transfers.test.js` verify the new state filters.
- Build completes without errors and `git diff --check` reports no whitespace errors. La suite vigente es 35 archivos/338 pruebas OK; el gate canónico de 002 (`lint`, `format:check`, `analyze`) sigue pendiente y esta ejecución no lo sustituye.

## Manual validation

1. Start the app with `npm run dev`.
2. In `localStorage`, set an active user with `base.manage`.
3. Trigger the existing demo load action from the top utility bar, as required by 002/FR-156.
4. Confirm `#demo-data-status` reports counts for products, warehouses, stock, movements, transfers, orders and shipments.
5. Open each list and verify:
   - products = 20, warehouses = 4 (3 activas y 1 inactiva), stock = 20;
   - movements = 35 and include `entrada`, `salida`, `ajuste_entrada` and `ajuste_salida`;
   - transfers = 6 and include pendiente, en tránsito, recibida, confirmada (alias) and cancelada;
   - orders = 7 and include borrador, aprobada, en proceso, completada and cancelada;
   - shipments = 5 and include preparando, despachado, en tránsito, entregado and con incidencia. Estos valores son datos semilla; las reglas operativas de 002 prevalecen.
6. Trigger the load action again and confirm the summary reports `alreadyLoaded` and counts do not increase.
7. Verify edge cases in storage: zero stock, draft/cancelled orders without shipment, cancelled transfers without stock effects.

## Coherence check

From a browser console or test context:

```javascript
import { validateDemoSeed } from '/src/domain/demo-data.js';
console.log(validateDemoSeed());
```

Expected result: `[]`.

## Related design

- [data-model.md](./data-model.md)
- [contracts/demo-seed.md](./contracts/demo-seed.md)
