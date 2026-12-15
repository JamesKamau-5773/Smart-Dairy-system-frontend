# Backend Endpoint Map

This is the current backend contract for the frontend integration.

## Access Model

- Protected routes require `Authorization: Bearer <token>`.
- Role parity is enabled for elevated users: `FARMER`, `ADMIN`, and `SUPER_ADMIN` are treated as equivalent for endpoint authorization.
- Tenant and farm are read from JWT claims. The backend does not rely on `X-Tenant-ID` or `X-Farm-ID` headers for request scoping.

## Mutation Semantics

- `400` means the request body is missing required fields or contains malformed values.
- `404` means a referenced tenant-scoped record does not exist.
- `409` means the create or update hits a tenant-scoped uniqueness conflict.
- Frontend create flows should treat `409` as a business conflict and allow the user to retry with new data.

## Pagination And Filters

List endpoints now support pagination using:

- `page` (default `1`)
- `per_page` (default `20`, max `200`)

Where implemented, filtering supports `q` and route-specific keys such as `status`, `category`, `movement_type`, and `flag`.

## Auth

- `POST /api/auth/login`
- `POST /api/auth/register`
- `POST /api/auth/register` request body:
	- `farm_name` (required)
	- `phone_number` (required)
	- `password` (required, min 8 chars)
	- `username` (optional; defaults to `phone_number`)
	- `tenant_name` (optional)
	- `name` (optional)
	- `tenant_type` (`single` or `cooperative`, optional)
	- `role` (optional; defaults to `FARMER`)
	- `signup_source` (optional; `utm_source`, `utm_medium`, `utm_campaign`, `referrer_host`, `landing_path`, from src/lib/signupSource.js; also sent with `POST /api/auth/google/signup`)
- `POST /api/auth/switch-farm`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/auth/status`

## HR

- `POST /api/hr/staff`
- `POST /api/hr/employees`
- `GET /api/hr/staff`
- `GET /api/hr/employees`
- `GET /api/hr/staff/<staff_id>`
- `GET /api/hr/employees/<staff_id>`
- `PATCH /api/hr/staff/<staff_id>`
- `PATCH /api/hr/employees/<staff_id>`
- `POST /api/onboarding/invite`
- `POST /api/onboarding/provision`
- `POST /api/auth/change-password`
- `GET /api/hr/staffing-recommendations`
- `POST /api/hr/staff/<staff_id>/verify-return`
- `POST /api/hr/employees/<staff_id>/verify-return`
- `POST /api/hr/payroll`
- `POST /api/hr/payroll-records`
- `GET /api/hr/payroll`
- `GET /api/hr/payroll-records`
- `POST /api/hr/payroll/runs`
- `GET /api/hr/payroll/runs`
- `GET /api/hr/payroll/runs/<run_id>`

## Frontend-Critical Livestock/Operations Routes

- `GET /api/herd`
- `POST /api/herd`
- `GET /api/herd/<cow_id>`
- `PATCH /api/herd/<cow_id>`
- `DELETE /api/herd/<cow_id>`
- `GET /api/animals/<cow_id>`
- `PATCH /api/animals/<cow_id>`
- `GET /api/animals/<cow_id>/milk-history`
- `GET /api/animals/<cow_id>/events`
- `POST /api/animals/<cow_id>/events`
- `GET /api/production/milk-drop-alerts`
- `POST /api/production/milk-drop-alerts/<alert_id>/investigate`

Milk-drop alert list items include the canonical `cow_id`, `cow_tag`, and `cow_name`. The investigate endpoint owns the alert lifecycle: send `status: "INVESTIGATING"` to save progress or `status: "RESOLVED"` to close the case, together with `selected_reasons` and `notes`.

`POST /api/herd` accepts `tag_number` and `date_of_birth` as the canonical fields. For frontend compatibility, the backend also accepts `id`/`tag`/`tagNumber` for the tag and `dob`/`dateOfBirth` for the birth date.

### Herd create schema

Request body:

```json
{
	"tag_number": "C-002",
	"name": "Ruby",
	"breed_status": "Foundation",
	"date_of_birth": "2026-07-01"
}
```

Frontend aliases accepted by the backend:

- `id`, `tag`, `tagNumber` -> `tag_number`
- `dob`, `dateOfBirth` -> `date_of_birth`

Response body:

```json
{
	"id": 7,
	"tag": "C-002",
	"tag_number": "C-002",
	"name": "Ruby",
	"dob": "2026-07-01",
	"date_of_birth": "2026-07-01",
	"current_status": "Lactating"
}
```

Conflict behavior:

- `409` when `tag_number` already exists for the tenant
- `400` when `tag_number` or `date_of_birth` is missing/invalid

The browser payload `{ id, name, breed, dob, hasCalved }` is accepted because `id` maps to `tag_number` and `dob` maps to `date_of_birth`. `breed` is treated as an alias for `breed_status`; if omitted, the backend defaults to `Foundation`.

## Frontend-Critical Clinical/Safety Routes

- `POST /api/clinical/cows/<cow_id>/medical`
- `POST /api/clinical/livestock/<cow_id>/medical`
- `PUT /api/clinical/cows/<cow_id>/hardlock`
- `PUT /api/clinical/livestock/<cow_id>/hardlock`
- `GET /api/safety/dashboard`
- `GET /api/veterinary/hardlocks/active`
- `GET /api/medical/records`
- `POST /api/medical/records`

## Other Operations Routes

- `POST /api/operations/cows/<cow_id>/milk`
- `POST /api/operations/livestock/<cow_id>/milk`
- `POST /api/operations/semen-inventory`
- `GET /api/operations/semen-inventory`
- `POST /api/operations/breeding-logs`
- `PUT /api/operations/breeding-logs/<log_id>/status`
- `GET /api/operations/breeding/performance`
- `GET /api/production/yield`
- `POST /api/production/yield`
- `GET /api/production/yield/<log_id>`
- `DELETE /api/production/yield/<log_id>`
- `GET /api/production/milk-dispositions`
- `POST /api/production/milk-dispositions`
- `GET /api/production/summary`
- `GET /api/breeding`
- `POST /api/breeding`
- `PATCH /api/breeding/<log_id>`
- `GET /api/lab/entries`
- `POST /api/lab/entries`
- `GET /api/clerk/entries`
- `POST /api/clerk/entries`

## WhatsApp / Meta Cloud API

These routes are required for frictionless chat-driven farm actions.

- `GET /api/whatsapp/webhook`
- `POST /api/whatsapp/webhook`

Webhook responsibilities:

- verify Meta webhook challenge requests on `GET`
- accept inbound text messages, list selections, and button taps on `POST`
- parse `interactive.list_reply.id` and `interactive.button_reply.id`
- persist the caller conversation state keyed by WhatsApp user id plus tenant/farm scope
- deduplicate repeated deliveries using Meta message ids
- route canonical commands such as `log_milk`, `log_feed`, `confirm`, and `cancel`
- respond with either plain text, a list message, or quick-reply buttons depending on the workflow step

Recommended backend payload contract for interactive selections:

```json
{
	"wa_id": "2547xxxxxxxx",
	"tenant_id": "tenant_123",
	"farm_id": "farm_456",
	"command": "log_milk",
	"conversation_id": "conv_789",
	"selection_id": "log_milk_yield",
	"message_id": "wamid.HBg...",
	"timestamp": "2026-08-20T10:30:00Z"
}
```

The backend should treat `selection_id` as the authoritative intent and should not rely on the display label returned by Meta.

Legacy compatibility:

- Existing prefixed paths under `/api/operations/api/*` are still active for backward compatibility.

## Inventory

- `POST /api/v1/inventory/deduct`
- `GET /api/inventory/items`
- `POST /api/inventory/items`
- `PATCH /api/inventory/items/<item_id>`
- `DELETE /api/inventory/items/<item_id>`
- `GET /api/inventory/movements`
- `POST /api/inventory/movements`
- `GET /api/inventory/stock`

### Inventory item create schema

Request body:

```json
{
	"name": "hay",
	"sku": "h-001",
	"category": "Bulk Feed",
	"unit": "KG",
	"currentStock": 164,
	"reorderLevel": 10,
	"energy_mj_per_kg": 0,
	"protein_grams_per_kg": 0,
	"fiber_grams_per_kg": 0,
	"cost_per_kg": 0
}
```

Accepted aliases:

- `current_qty` -> `currentStock`
- `minimum_threshold` -> `reorderLevel`

Response body:

```json
{
	"id": 1,
	"name": "hay",
	"sku": "h-001",
	"category": "Bulk Feed",
	"unit": "KG",
	"reorderLevel": 10.0,
	"currentStock": 164.0
}
```

Conflict behavior:

- `409` when `name` or `sku` already exists for the tenant
- `400` when `name`, `category`, or `unit` is missing

Frontend should treat `409` as a duplicate-item conflict, not a transport failure.

## Finance

- `GET /api/finance/unit-cost`
- `GET /api/finance/customers`
- `POST /api/finance/customers`
- `GET /api/finance/customers/<customer_id>`
- `GET /api/finance/ledger`
- `POST /api/finance/ledger`
- `GET /api/finance/buyers`
- `POST /api/finance/buyers`
- `GET /api/finance/buyers/<buyer_id>`
- `PATCH /api/finance/buyers/<buyer_id>`
- `GET /api/finance/statements/<token>`
- `POST /api/finance/billing/stk-push`
- `POST /api/finance/mpesa/callback`

### Finance create schemas

Buyer create request:

```json
{
	"name": "Kisii Dairy",
	"agreed_rate_per_liter": 55,
	"is_active": true
}
```

Buyer response:

```json
{
	"id": 3,
	"name": "Kisii Dairy"
}
```

Conflict behavior:

- `409` when buyer name already exists for the tenant

Customer create request:

```json
{
	"name": "Mary",
	"phone_number": "254712345678",
	"account_balance": 0,
	"daily_contract_liters": 0,
	"is_active": true
}
```

Customer response:

```json
{
	"id": 5,
	"name": "Mary",
	"phone_number": "254712345678",
	"account_balance": 0.0,
	"daily_contract_liters": 0.0,
	"is_active": true
}
```

Conflict behavior:

- `409` when phone number already exists for the tenant

Income ledger entry create request:

```json
{
	"transaction_type": "Revenue",
	"category": "Milk Sale",
	"amount": 2500,
	"date": "2026-08-28",
	"customer_id": 5,
	"payment_method": "M-Pesa",
	"reference_code": "REF-123",
	"description": "Morning milk payment"
}
```

Income requires one of `customer_id`, `buyer_id`, or a free-text `income_source`.

Expense ledger entry create request:

```json
{
	"transaction_type": "Expense",
	"category": "Feed Purchase",
	"amount": 1000,
	"date": "2026-08-28",
	"paid_to": "Feed Supplier",
	"payment_method": "Cash",
	"reference_code": "RECEIPT-123",
	"description": "Morning feed"
}
```

Expense requires `paid_to` and must not include a customer or buyer. Revenue categories are
`Milk Sale`, `Livestock Sale`, `Other Income`, and `Other`. Expense categories are
`Feed Purchase`, `Vet Fees`, `Labor / Wages`, `Utilities`, `Equipment Maintenance`,
`Transport`, `Opening Balance`, `Inventory Write Off`, and `Other`.

### Milk deliveries (NOT YET IMPLEMENTED — frontend-required)

The frontend now has a UI (`CustomerProfile.jsx`) for logging the daily volume of
milk issued to each customer, editing/deleting those records, and excluding a
farmer's personal-consumption portion from billing. The backend must own the
billing math — the frontend only submits raw liters and expects the backend to
return the computed billable liters and amount.

- `GET /api/finance/deliveries?customer_id=<id>` — list deliveries, filterable by `customer_id`, paginated like other list endpoints.
- `POST /api/finance/deliveries` — create a delivery record.
- `PATCH /api/finance/deliveries/<delivery_id>` — update a delivery record.
- `DELETE /api/finance/deliveries/<delivery_id>` — delete a delivery record.

Delivery create/update request:

```json
{
	"customer_id": 5,
	"date": "2026-08-10",
	"liters_delivered": 20,
	"personal_consumption_liters": 2,
	"notes": "Morning + evening shift"
}
```

Expected delivery response (server-computed fields in bold via naming):

```json
{
	"id": 41,
	"customer_id": 5,
	"date": "2026-08-10",
	"liters_delivered": 20.0,
	"personal_consumption_liters": 2.0,
	"billable_liters": 18.0,
	"rate_per_liter": 55.0,
	"amount": 990.0,
	"notes": "Morning + evening shift"
}
```

Expected behavior:

- `billable_liters = liters_delivered - personal_consumption_liters`, and `amount = billable_liters * rate_per_liter` (customer's `agreed_rate`/`agreed_rate_per_liter`) — computed server-side, never trusted from the client.
- `400` when `personal_consumption_liters > liters_delivered`, or when `customer_id`/`date`/`liters_delivered` is missing.
- `404` when `customer_id` does not exist for the tenant.
- Creating, updating, or deleting a delivery should keep the customer's `account_balance` and ledger/statement in sync (e.g. by writing a corresponding ledger entry), so `GET /api/finance/customers/<id>` and `GET /api/finance/ledger?customer_id=<id>` reflect the change immediately.

## Dashboard

- `GET /api/v1/dashboard/summary`
- `GET /api/production/summary`

## Breeding Alias

- `PATCH /api/v1/breeding/insemination/<log_id>/outcome`

## Nutrition And Feed

- `POST /api/v1/feed/calculate-schedule`
- `POST /api/v1/nutrition/batches`
- `POST /api/v1/nutrition/batches/<batch_id>/consumption-events`
- `GET /api/v1/nutrition/analytics/feed-cost-efficiency`
- `GET /api/v1/nutrition/analytics/active-batch-roi-trend-weekly`
- `GET /api/v1/nutrition/dashboard`
- `GET /api/nutrition/dashboard`
- `GET /api/v1/nutrition/recipes`
- `POST /api/v1/nutrition/recipes`
- `PATCH /api/v1/nutrition/recipes/<recipe_id>`
- `DELETE /api/v1/nutrition/recipes/<recipe_id>`
- `GET /api/feed/recipes`
- `POST /api/feed/recipes`
- `PATCH /api/feed/recipes/<recipe_id>`
- `DELETE /api/feed/recipes/<recipe_id>`
- `POST /api/v1/nutrition/feed/formulate`
- `POST /api/feed/formulate`
- `GET /api/v1/nutrition/units/conversions`
- `POST /api/v1/nutrition/units/conversions`
- `GET /api/units/conversions`
- `POST /api/units/conversions`
- `GET /api/v1/nutrition/feed/costing`
- `GET /api/feed/costing`

### Nutrition create schemas

Recipe create request:

```json
{
	"name": "Winter Mix",
	"target_protein_percentage": 18,
	"is_active": true,
	"ingredients": [
		{
			"inventory_item_id": 1,
			"inclusion_percentage": 100
		}
	]
}
```

Conflict / validation behavior:

- `404` when an ingredient `inventory_item_id` does not exist for the tenant
- `409` when the recipe insert hits a tenant-scoped uniqueness conflict

Unit conversion create request:

```json
{
	"item_id": 1,
	"unit_name": "Bag",
	"kg_equivalent": 50
}
```

Conflict behavior:

- `409` when the unit conversion already exists for the tenant

Batch create request:

```json
{
	"batchName": "June Feed Mix A",
	"formulaId": null,
	"isSavedAsTemplate": false,
	"formulaName": "June Feed Mix A",
	"totalWeight": 100,
	"totalCost": 6200,
	"costPerKg": 62,
	"ingredients": [
		{
			"ingredientId": 1,
			"weight": 60,
			"percentage": 60,
			"lockedCostPerKg": 55
		}
	]
}
```

Validation behavior:

- `400` for malformed totals or ingredient data
- `404` when `formulaId` or ingredient references are invalid for the tenant
- `409` when a tenant-scoped uniqueness violation occurs during save

## Tenant, Export, Tasking

- `GET /api/tenant/profile`
- `POST /api/tenant/cooperatives`
- `POST /api/tenant/cooperatives/<cooperative_id>/members`
- `POST /api/tenant/cooperatives/<cooperative_id>/members/bulk`
- `GET /api/v1/export/animal/<animal_id>/pdf`
- `POST /api/v1/tasks/<routine_id>/complete`
- `GET /api/routine/plans`
- `POST /api/routine/plans`
