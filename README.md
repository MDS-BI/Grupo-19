# Logística e Inventario | Grupo 19

Nuestro proyecto consiste en desarrollar un módulo de Logística e Inventario para un sistema ERP, que permita llevar un mejor control de los productos y bodegas de una empresa. El sistema estará orientado al registro de productos, la consulta de las cantidades disponibles y el control de las entradas y salidas de inventario. También incorpora transferencias entre bodegas, alertas cuando las existencias estén por debajo del stock mínimo establecido y solicitudes de reposición con aprobación y recepción trazables.

Para desarrollar el módulo utilizaremos la plantilla entregada por el profesor, aprovechando sus funciones de registro, edición y búsqueda de información. El sistema tomará como referencia nuestro Modelo Entidad-Relación, que considera productos, categorías, bodegas, usuarios, existencias, movimientos, transferencias y solicitudes de reposición. La idea es adaptar la estructura existente y desarrollar las funciones necesarias para administrar el inventario de manera más organizada.

## Setup

Install dependencies and run the dev server:

```bash
npm install
npm run dev
```

Open http://localhost:5173 (or the URL Vite prints).

## Demo desde cero

Para validar el lote canónico `logistics-demo-v1`:

1. Usa un perfil de navegador desechable. Si el navegador ya tiene datos `logistics:*`, elimina esas claves desde DevTools y recarga; para reconstruir el MVP sin borrar datos, conserva la persistencia actual y no restaures archivos desde commits antiguos.
2. Selecciona `Millaray Antileo (Administrador)` en «Cambiar perfil». La carga exige `base.manage`, por lo que la acción no aparece con supervisor ni encargado.
3. En la barra superior, pulsa «Cargar datos de demostración» (`#load-demo-data`). El resultado se publica en `#demo-data-status`.
4. Verifica el resumen: 20 productos, 4 bodegas (3 activas y 1 inactiva), 20 registros de stock, 35 movimientos, 6 transferencias, 7 órdenes y 5 envíos.
5. Pulsa de nuevo: la carga devuelve `alreadyLoaded: true`, no escribe registros y muestra «Los datos de demostración ya estaban cargados. No se modificó ningún registro.».

Desde la consola del navegador también puedes comprobar la coherencia del lote:

```javascript
import { validateDemoSeed } from '/src/domain/demo-data.js';
console.log(validateDemoSeed());
```

El resultado esperado es `[]`. Los estados de órdenes, transferencias y envíos presentes en el lote son datos simulados; las reglas operativas vigentes siguen siendo las de `specs/002-logistica-inventario/`.

## Tests

Run the full test suite (unit + integration) with:

```bash
npm test
```

One-off run without watch mode, build and whitespace check:

```bash
npx vitest run
npm run build
git diff --check
```

La verificación disponible más reciente registrada en la especificación es 35 archivos/347 pruebas OK y build correcto. El gate canónico (`npm run lint`, `npm run format:check`, `npm run analyze`) sigue pendiente porque esos scripts no están configurados; por eso esta verificación no se presenta como conformidad constitucional.

## Cómo ingresar al sistema

Abre la URL de desarrollo de la sección Setup (`http://localhost:5173` o la que indique Vite). No hay una pantalla de inicio de sesión ni autenticación real: al cargar se usa el usuario activo guardado en el navegador y, si no existe o no es válido, se selecciona automáticamente el primero del catálogo semilla (Millaray Antileo). La aplicación abre de inmediato la página de inicio asignada a su rol: Panel general (`dashboard`), Alertas (`alerts`) o Movimientos (`movements`). En la cabecera se ven el avatar con las iniciales, el nombre y el cargo del perfil activo, junto a la nota «Sin autenticación real ni seguridad».

## Cómo cambiar de usuario

1. En la barra superior, dentro del área «Perfil activo · simulación», abre el selector etiquetado «Cambiar perfil».
2. Elige una de las opciones, que se muestran como `Nombre del usuario (Cargo)`.
3. Al cambiar, la cabecera actualiza las iniciales, el nombre y el cargo; se abre automáticamente la página de inicio del rol seleccionado; aparece el aviso `Perfil activo (simulación): ... Sin autenticación real ni seguridad`, y el menú lateral y los botones se recalculan según los permisos de ese perfil.

La elección queda guardada en el navegador en `localStorage`, bajo la clave `logistics:active_user_id`, y se conserva al recargar la página.

### Usuarios de ejemplo por rol

| Usuario de ejemplo | Rol | Página de inicio | Qué puede hacer cada rol |
|---|---|---|---|
| Millaray Antileo | Administrador (`administrador`) | Panel general (`dashboard`) | Gestiona productos, bodegas y el stock mínimo; registra y ajusta movimientos; crea, confirma y cancela transferencias; crea y actualiza envíos; crea, aprueba y cancela reposiciones; administra permisos. No puede recibir reposiciones. |
| Tomás Wiegand | Encargado de bodega (`encargado_bodega`) | Movimientos (`movements`) | Registra y ajusta movimientos solo en su bodega asignada; crea transferencias desde ella, confirma las que recibe y cancela las que origina; crea y actualiza envíos asociados a sus órdenes; consulta solo reposiciones aprobadas para ella y registra su recepción. No crea, aprueba ni cancela reposiciones. |
| Yasmina Haddad | Supervisor de inventario (`supervisor_inventario`) | Alertas (`alerts`) | Supervisa alertas de stock mínimo y consulta el resto de vistas permitidas; crea solicitudes de reposición y crea o actualiza envíos. No registra ni ajusta movimientos, no opera transferencias y no aprueba, cancela ni recibe reposiciones. |
| Sebastián Quispe | Encargado de bodega (`encargado_bodega`) | Movimientos (`movements`) | Registra y ajusta movimientos solo en su bodega asignada; crea transferencias desde ella, confirma las que recibe y cancela las que origina; crea y actualiza envíos asociados a sus órdenes; consulta solo reposiciones aprobadas para ella y registra su recepción. No crea, aprueba ni cancela reposiciones. |

El administrador asigna o quita la bodega de cada encargado desde **Roles y permisos**. Si un encargado no tiene una asignación válida, no recibe acceso global ni puede completar operaciones de bodega hasta que se le asigne una. El catálogo de productos permanece global; administrador y supervisor conservan alcance global conforme a sus permisos. Estos controles son una simulación local en el navegador, no autenticación real.

## Logística e Inventario

This feature shows six sections in the sidebar: **Productos**, **Bodegas**, **Stock**, **Movimientos**, **Transferencias** and **Alertas**. **Seguimiento de envíos** and **Órdenes** live as Movimientos tabs, **Reposiciones** lives as an Alertas tab, and the permission panel opens from the top bar. See `specs/002-logistica-inventario/` (`spec.md`, `plan.md`, `data-model.md`, `MER.md`, `contracts/`) for the full specification.

La interfaz vigente mantiene la Opción 2: tema claro, barra lateral oscura y acento índigo. El rojo se reserva para alertas de stock bajo.

**Nota T017 (2026-11-25)**: el formulario de Productos ya no pide "Usuario que registra". `created_by`, `updated_by` y el actor de los cambios de estado se toman del usuario activo de la cabecera; si no es válido, la operación se rechaza.

**Nota HU-12/HU-14 (2026-11-25)**: las vistas heredadas de la plantilla y la búsqueda global se conservan internamente, sin accesos visibles. El menú lateral muestra solo seis secciones, el panel principal solo cuatro indicadores y las secciones integradas usan pestañas; T068 quedó reconciliado y T146–T152 verificados con la suite vigente de 35 archivos/347 pruebas y build correcto; 34 archivos/304 pruebas queda como evidencia histórica.

### Domain layer

- `src/domain/products.js`, `warehouses.js`, `stock.js`, `movements.js`, `transfers.js`, `shipments.js`, `alerts.js`, `replenishments.js` — business rules per user story, decoupled from the UI.
- `src/components/replenishment-form.js` / `replenishment-list.js` — HU-07 form with alert prefill and status/action list.
- `src/components/shipment-form.js` / `shipment-list.js` — HU-11 form and status/history list.
- `src/domain/seed.js` — raw seed data for the `PRODUCT_CATEGORIES`, `USERS`, `ROLES` and `ROLE_PERMISSIONS` catalogs.
- `src/domain/permissions.js` — effective-permission resolution combining business rules, individual overrides, stored role permissions and seed defaults.
- `src/components/permissions-panel.js` — HU-08 role assignment and permission matrix.
- `src/storage.js` — extended with the logistics storage keys, schema metadata, sequential-id helpers, `escapeHtml`/validation helpers, transactional `withStorageRollback()` and `seedLogisticsCatalogs()` (idempotent).

### Storage keys

`logistics:product_categories`, `logistics:products`, `logistics:warehouses`, `logistics:users`, `logistics:stock`, `logistics:inventory_transactions`, `logistics:stock_transfers`, `logistics:shipments`, `logistics:replenishment_requests`, `logistics:roles`, `logistics:role_permissions`, `logistics:user_permission_overrides`. No tab list or form drafts are persisted (FR-157–FR-160).

### Seed catalogs

`PRODUCT_CATEGORIES`, `USERS`, `ROLES` and `ROLE_PERMISSIONS` are preloaded on first boot (no admin screens for them in this iteration). There is no real authentication: the active user is selected in the topbar and its identity is recorded automatically in product audit fields, movements, transfers, shipments and replenishment requests.

### Roles, landings and permissions (HU-08)

- Roles: `administrador` (landing `dashboard`), `supervisor_inventario` (landing `alerts`), `encargado_bodega` (landing `movements`).
- Effective permission: `businessRule && (individualOverride ?? rolePermission ?? roleSeed ?? false)`.
- The administrator always retains the permissions panel (`admin:permissions`); business rules remain above configurable permissions.
- On load, direct hash navigation or active-user change, the app routes to the role landing or falls back to `dashboard` with an access notice.
- HU-11 adds the resources `module:shipments`, `view:shipments`, `action:shipments.create` and `action:shipments.update_status` for all three roles; they can be restricted in the permission matrix but no extra business-rule forbiddance is defined.

### Browser tabs (US16, FR-157–FR-160)

- Each main sidebar module opens in a new browser tab via `window.open`, using the same page URL with the hash `#/<module>`; there is no persisted workspace tab list.
- The active user's permissions are checked before opening: an unauthorized module does not open a tab and shows the access notice. A blocked pop-up falls back to navigating in the current tab.
- Each tab loads the app independently and shows only the module indicated by its hash. Internal sections and the movements/alerts tab panels keep working in the same tab.
- Internal flows (`data-goto` buttons, creating a replenishment from an alert) keep navigating in the same tab. No tab list or form drafts are persisted or shared between tabs.

### Business rules worth knowing

- Inventory movements (`entrada`/`salida`/`ajuste_entrada`/`ajuste_salida`) are immutable — corrections are made with a new adjustment movement, never by editing history.
- A warehouse transfer only moves stock when **confirmed**; it can be **cancelled** while still `pendiente` without touching `STOCK`.
- Minimum-stock alerts are derived on the fly by comparing `STOCK.quantity_available` to `STOCK.min_stock_level` — there is no separate alerts table.
- Replenishment requests can be created manually or from an alert; they only change stock when received by a warehouse manager, which creates exactly one input movement linked by `movement_id`.
- `#/transfers` supports partial text search by product or transfer ID plus combined filters by status, product and source/target warehouse.
- Shipment tracking (`#/shipments`) allows at most one shipment per sales order (`OV`), stores its embedded `history[]` with ISO timestamps and acting users, and advances manually through `en_bodega` → `en_transito` → `en_reparto` → `entregado`; `entregado` is terminal.
- Shipments never call `registerMovement()` and never modify `logistics:orders`, `logistics:inventory_transactions` or `logistics:stock`. There are no automatic connections with carrier services: status updates are entered manually in the ERP.
