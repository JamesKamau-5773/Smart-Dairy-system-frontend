# Backend requests

Changes the frontend needs from the backend. The backend is the source of truth: the frontend
does not fake or work around anything listed here. Each entry gives the exact contract and
where the frontend is waiting on it.

Status: **Open** (not started) · **Agreed** · **Done** (frontend can drop its TODO)

---

## Start here (for the backend repo)

Everything below is open. Suggested order:

1. **Security: BR-016.** Statement links use the buyer's phone number as the token, with no
   login or tenant scope. Fix before anything else.
2. **Wrong or ignored data the app shows today: BR-019.** The milk list ignores its status
   filter, and `verified_count` counts unverified records.
3. **Errors farmers can act on: BR-017** (per-field reason codes) and **BR-001** (milk edit
   duplicates).
4. **Plans and access: BR-015, BR-020; receipt upload limits: BR-014 (narrowed).**
5. **Data the browser still works out for itself:** BR-002, BR-003, BR-004, BR-008, BR-009,
   BR-011, BR-012, BR-013, and the open questions in `docs/contracts/period-totals.md`.
   **Summary strips and the dashboard chart: BR-021, BR-022, BR-023.**
   **Production Log and breeding fields shown as "—" until sent: BR-025, BR-026, BR-027.**
   **Dashboard: BR-028** (whether any milk is recorded today; milk remaining below zero).
   **Production Log on phones: BR-029** (day + session totals, who recorded vs who milked, entry time).
6. **Language: BR-018, BR-024** (receipt status values in the contract).
7. **Safe saves and missing features:** BR-005, BR-006, BR-007, BR-010.
8. **Brand: BR-031** (logo on server-made PDFs, receipts and emails).
9. **Demo farm: BR-032** (done on backend `development`; run migration `p8a9b0c1d2e3`).
10. **People's names, not phone numbers: BR-033** (personal data shown to other staff today).
11. **Production Log, one row per cow per day: BR-034** (with the farm's milking sessions).
12. **The farm's day: BR-035** (`farm_today` in `/auth/me`, so "Today" is the backend's day).
13. **Phase 1 follow-ups: BR-036 onwards** (a reason on the tenant-mismatch 403, the role checks
    with no capability yet, capabilities in the sign-in answers, …).

Each entry names the frontend files waiting on it; search for `TODO(BR-0xx)`.

---

## BR-001 — Milk record edit (PATCH) should guard duplicates and allow fixing the cow

**Status:** Open · **Raised:** 2026-11-08 (UX audit Phase 1) · **Frontend:** `FastMilkLog.jsx` (edit mode), `productionApi.updateYield`

Since Phase 1 the frontend edits a milk record in place with the existing
`PATCH /api/production/yield/<log_id>` (it used to delete the record and create a new one,
which could lose the record if the create failed). Two gaps remain on the backend:

1. **Duplicates on edit.** `POST` rejects a second record for the same cow, session and
   milking date (`409 DUPLICATE_MILK_ENTRY`), but `PATCH` does not check. Changing a record's
   session or date onto a slot that already has a record silently creates a duplicate.
2. **Wrong cow.** `PATCH` ignores `cow_id`, so a record logged against the wrong cow can only
   be fixed by deleting it and recording it again. The frontend shows the cow read-only on
   edit and tells the farmer to do that.

### Requested contract

`PATCH /api/production/yield/<log_id>`

Headers: `Authorization`, `X-Tenant-ID`, `X-Farm-ID`, `Idempotency-Key` (already honoured by
the idempotency middleware).

Request body (all optional; omitted fields are unchanged):

```json
{
  "amount": 12.5,
  "session": "morning | midday | evening",
  "milking_date": "YYYY-MM-DD",
  "cow_id": "<cow id or tag, as accepted by POST>"
}
```

Responses:

| Status | Body | When |
|---|---|---|
| 200 | `{ "id", "cow_id", "cow_tag", "cow_name", "amount", "session", "milkingDate", "status" }` | Updated. `cow_tag`/`cow_name` added so the client can show the result without a refetch. |
| 400 | `{ "error": "…" }` | Invalid amount, session or date (as today). |
| 404 | `{ "error": "Production record not found." }` / `{ "error": "Cow not found." }` | Unknown record / unknown `cow_id` (same body as POST). |
| 409 | `{ "code": "DUPLICATE_MILK_ENTRY", "error": "<cow>'s <session> milk for <date> is already recorded (<n> L). Edit that record instead." }` | Another record already exists for the resulting cow + session + date (excluding this one). Same code and wording as POST. |

When `cow_id` changes, the record's hold/isolation status should be worked out for the new cow
the same way POST does it, and returned in `status`.

Frontend follow-up when done: allow choosing the cow in edit mode (`FastMilkLog.jsx`, the
read-only "Cow" field) and map `409 DUPLICATE_MILK_ENTRY` on edit to the same message as on
create (already handled by code).

---

## BR-002 — Customer list totals from the backend

**Status:** Done (backend 29bb9cc on `phase-1d-requests`, 2026-11-26; frontend Phase 1d: the Buyers page shows `summary` as sent, the browser sums are gone) · **Raised:** 2026-11-08 (UX audit Phase 2) · **Frontend:** `BuyersList.jsx`

The Buyers list shows **Total Outstanding** and **Settled Accounts**, which the frontend sums
from the customer rows. Since Phase 2 these show "—" whenever any balance is missing, but the
totals (and the rule that credits don't reduce what others owe) belong to the backend.

`GET /api/finance/customers`: add a `summary` next to `items` and `meta`:

```json
{
  "items": [ … ],
  "meta": { … },
  "summary": {
    "customer_count": 12,
    "total_outstanding_kes": "18450.00",
    "settled_count": 7,
    "unknown_balance_count": 0
  }
}
```

`total_outstanding_kes` is the sum of positive balances only (credits are not subtracted);
`null` if it can't be computed. Frontend follow-up: read `summary` and delete the sum.

---

## BR-003 — Low-stock flag on the inventory item list

**Status:** Open · **Raised:** 2026-11-08 (UX audit Phase 2) · **Frontend:** `InventoryRegistry.jsx` (`TODO(BR-003)`)

The item list (`GET /api/inventory/items`) has no low-stock flag; the backend only reports
`reorder_alert` / `lowStock` after a stock movement. The frontend compares stock with the
reorder level itself (and since Phase 2 shows no status when either is missing).

Add to each item in `GET /api/inventory/items`:

```json
{ "is_low_stock": true }
```

`true`/`false` as the backend decides it (same rule as `reorder_alert`), or `null` when it
can't tell (no stock figure or no reorder level). Frontend follow-up: drop the comparison.

---

## BR-004 — Ranked "best performing" feed mixes

**Status:** Open · **Raised:** 2026-11-08 (UX audit Phase 2) · **Frontend:** `TopRecipesList.jsx` (`TODO(BR-004)`)

The Feed dashboard's "Best Performing Feed Mixes" de-duplicates saved recipes and ranks them
by average daily yield, then cost per litre, in the browser.

`GET /api/v1/nutrition/recipes/top?limit=5`:

```json
{
  "items": [
    {
      "rank": 1,
      "recipe_id": 31,
      "name": "Dairy Meal Mix",
      "recipe_type": "dairy_meal",
      "avg_daily_yield_liters": "14.2",
      "feed_cost_per_liter_kes": "18.40",
      "last_fed_on": "2026-11-06",
      "target_protein_percentage": "16.0",
      "ingredients": [{ "name": "Maize germ", "inclusion_percentage": "40.0" }]
    }
  ],
  "ranked_by": "avg_daily_yield_liters desc, feed_cost_per_liter_kes asc"
}
```

Figures are `null` when unknown. Errors: `401`, `403` as elsewhere. Frontend follow-up:
render the list as returned and remove `selectTopMixes`.

---

## BR-005 — Safe concurrent saves of the daily routine

**Status:** Open · **Raised:** 2026-11-08 (UX audit Phase 2) · **Frontend:** `useRoutinePlans.js`, `offlinePolicy.js`

`POST /api/routine/plans` deletes and re-creates the whole routine. A save made from an old
copy (another phone, or a queued offline save) silently overwrites newer changes, so since
Phase 2 the frontend only saves the routine while online.

Request: version the routine.

- `GET /api/routine/plans` returns `{ "version": 7, "items": [ … ] }` (or an `ETag` header).
- `POST /api/routine/plans` accepts `If-Match: 7` (or `"version": 7` in the body) and returns
  `409 { "code": "ROUTINE_CHANGED", "error": "The routine was changed on another phone. Reload it and try again." }`
  when the stored version is newer; `201 { "version": 8 }` on success.

Frontend follow-up: send the version, show the 409 message with a "Reload" action, and then
the save can be queued offline again.

---

## BR-006 — Audit trail recorded by the backend

**Status:** Open · **Raised:** 2026-11-08 (UX audit Phase 3) · **Frontend:** none (client log removed)

The frontend used to write an "audit log" to the browser's sessionStorage (`logToAuditTrail`).
It was lost when the tab closed, could be edited by anyone with the phone, and was never sent
anywhere, so it has been removed. Who changed what must be recorded where the change happens.

Request: the backend records an audit event for every create, update and delete of cows,
milk records, medical records, breeding logs, calving events, semen inventory, customers,
inventory items and ledger entries:

```json
{
  "id": 9812,
  "occurred_at": "2026-11-08T06:12:44Z",
  "tenant_id": 3, "farm_id": 4,
  "actor_id": 17, "actor_name": "Jane Wanjiru",
  "action": "delete",
  "record_type": "cow", "record_id": "57",
  "summary": "Deleted Neema (KE-012)",
  "changes": { "name": { "before": "Neema", "after": null } }
}
```

and exposes it read-only to farm owners:
`GET /api/audit-events?record_type=cow&record_id=57&page=1&per_page=50` →
`{ "items": [ … ], "meta": { "page", "per_page", "total", "pages" } }`; `403` for other roles.

---

## BR-007 — Deleting a customer

**Status:** Open · **Raised:** 2026-11-08 (UX audit Phase 3) · **Frontend:** `Customers.jsx`, `financeApi.deleteCustomer`

The Customers page offers **Delete** (now with type-to-confirm and the balance shown), and
`financeApi.deleteCustomer` sends `DELETE /api/customers/<id>`, but the backend has no DELETE
route for customers (only GET/PATCH), so every delete fails today. Delete is now hidden behind
the `customerDelete` flag (off); set `VITE_FEATURE_CUSTOMER_DELETE=true` when this ships.

Requested contract:

`DELETE /api/finance/customers/<customer_id>`

| Status | Body | When |
|---|---|---|
| 200 | `{ "id": 7, "deleted": true }` | Deleted (no deliveries, payments or ledger entries). |
| 404 | `{ "error": "Customer not found." }` | Unknown id for this tenant. |
| 409 | `{ "code": "CUSTOMER_HAS_HISTORY", "error": "Wanjiku Kiosk has deliveries and payments recorded. Archive them instead.", "can_archive": true }` | The customer has history; deleting would orphan it. |
| 409 | `{ "code": "CUSTOMER_HAS_BALANCE", "error": "Wanjiku Kiosk still owes KES 3,700.00. Settle or write off the balance first." }` | Non-zero balance. |

If customers should be archived rather than deleted (like inventory items), say so and the
frontend will switch the action to **Archive**. Frontend follow-up: point
`financeApi.deleteCustomer` at the agreed path and map the two 409 codes.

---

## BR-008 — Farm setup progress (welcome checklist)

**Status:** Open · **Raised:** 2026-11-09 (UX audit Phase 4) · **Frontend:** `WelcomeChecklist.jsx`, `welcomeProgress.js` (`TODO(BR-008)`)

The dashboard's welcome checklist (add a cow, record a milking, add a buyer) works out which
steps are done from the farm's lists and remembers "dismissed / done" in the phone's
localStorage, so another phone shows it again and the backend has no idea a farm is set up.

`GET /api/farms/current/setup-progress`

```json
{
  "steps": [
    { "id": "cow", "done": true },
    { "id": "milk", "done": false },
    { "id": "buyer", "done": false }
  ],
  "status": "active",
  "milestones": { "acknowledged_litres": 1000 }
}
```

`status`: `active` | `done` | `dismissed`.
`PATCH /api/farms/current/setup-progress` with `{ "status": "dismissed" }` or
`{ "milestones": { "acknowledged_litres": 10000 } }` → the updated object. `403` for staff
without the dashboard. Frontend follow-up: read and write this instead of localStorage.

---

## BR-009 — Semen tank total

**Status:** Open · **Raised:** 2026-11-09 (UX audit Phase 4) · **Frontend:** `BreedingHub.jsx` (`TODO(BR-009)`)

The Breeding page shows "N Straws in Tank", summed in the browser from the inventory list.
`GET /api/operations/semen-inventory` should return `{ "items": [ … ], "summary": { "total_straws": 42, "low_stock_count": 1 } }`
(keeping the bare-array response working for older clients, or versioned).

---

## BR-010 — Deleting a unit helper (conversion)

**Status:** Open · **Raised:** 2026-11-09 (UX audit Phase 4) · **Frontend:** `UnitConversions.jsx`

The Unit Helpers page had a remove button that only removed the row on the phone (it came back
on reload). There is no `DELETE` route for conversions, so the button is hidden until there is.

`DELETE /api/units/conversions/<id>` → `200 { "id": 5, "deleted": true }`; `404` unknown id.

Done on the frontend (Phase 4 follow-ups): the Unit Helpers page now sends what
`POST /api/units/conversions` requires (`item_id`, `unit_name`, `kg_equivalent`; it used to send
a free-text material, so every save was rejected), and the Farm Task View reads conversions from
`GET /api/units/conversions` instead of the phone.

---

## BR-011 — Herd summary: last update time

**Status:** Open · **Raised:** 2026-11-09 (UX audit Phase 4) · **Frontend:** `HerdRegistry.jsx` (`TODO(BR-011)`)

The herd counts now come from the `summary` that `GET /api/herd` already returns. "Last updated"
is still read from the rows on the page; add `"latest_updated_at": "2026-11-08T07:10:00Z"` to
that `summary`.

---

## BR-012 — Buyer performance for several buyers at once

**Status:** Done (backend 29bb9cc on `phase-1d-requests`, 2026-11-26; frontend Phase 1d: one `buyer_id=1,2,3` request, the browser's combining is gone, `missing_ids` and `too_large` handled) · **Raised:** 2026-11-09 (UX audit Phase 4) · **Frontend:** `OperationsReportsPage.jsx`

With several buyers selected, the reporting dashboard calls
`GET /api/reports/buyer-performance` once per buyer and adds the litres, revenue, payments and
balances together in the browser. Accept `buyer_id=1,2,3` (or repeated `buyer_id`) and return the
combined `summary` and `daily_records`.

---

## BR-013 — Daily milk series for one cow

**Status:** Open · **Raised:** 2026-11-09 (UX audit Phase 4) · **Frontend:** `MilkHistory.jsx` (`TODO(BR-013)`)

A cow's milk history now shows the backend's average, peak, total and session count. The trend
chart and the per-day group totals are still added up from her sessions in the browser.
Add to `GET /api/animals/<id>/milk-history`:

```json
{ "daily": [ { "date": "2026-11-07", "liters": "14.5", "sessions": 2 } ] }
```

(honouring `start_date` / `end_date`).

---

## BR-014 — Receipt upload limits on the session (narrowed)

**Status:** Open (narrowed 2026-12-04, frontend Phase 2) · **Raised:** 2026-11-09 (UX audit Phase 5) · **Backend:** `app/utils/uploads.py:67` (`MAX_RECEIPT_SIZE_BYTES`) · **Frontend:** `lib/receiptAttachments.js` (`receiptLimits`), `components/finance/ReceiptPhotosModal.jsx`

**What Phase 2 covers (no longer requested).** This entry first asked for an `entitlements`
object: plan, features, limits, usage, upgrade link, demo flag and plan refusals. Backend Phase 2
and 2b replace all of it except the receipt limits below:

- plan and usage: `session.subscription` (`tier`, `active_cows`, prices, status);
- features and plan limits: none exist (every tier has every feature, no plan limits), so
  `features`, `limits.cows`, `limits.staff_accounts`, `PLAN_LIMIT_REACHED` and
  `FEATURE_NOT_IN_PLAN` are not needed;
- an ended subscription: `402 SUBSCRIPTION_READ_ONLY` (not `SUBSCRIPTION_EXPIRED`), and write
  actions leave `capabilities`;
- upgrade or renew: `subscription.pay` and the app's `/settings/subscription` page (no
  `upgrade_url`);
- the demo: `is_demo` on the session and `403 DEMO_READ_ONLY`.

**What remains.** The receipt photo limits are upload limits, not plan limits. The backend
hard-codes the size (`MAX_RECEIPT_SIZE_BYTES = 4 MB`, `app/utils/uploads.py:67`) and sends
neither number, so the app cannot tell the farmer the limit before an upload is refused.

**Request:** send them on the session (login, `GET /api/auth/me`, switch farm), e.g.

```json
{ "upload_limits": { "receipt_max_bytes": 4194304, "receipts_per_entry": 5 } }
```

`receipts_per_entry` only if the backend enforces a count (it does not today; `null` then).
`receiptLimits` in `lib/receiptAttachments.js` reads them; the rest of the frontend's
`entitlements` plumbing can then be removed.

---

## BR-015 — Page and menu access from backend capabilities

**Status:** Open · **Raised:** 2026-11-09 (UX audit Phase 5) · **Frontend:** `roles.js`, `permissions.js`, `Sidebar.jsx`, `MobileBottomNav.jsx` (not changed yet)

Which pages and menu items a user sees is still partly decided in the frontend from role names
(`roles.js` alias tables such as `canViewAdminControls`, `canAccessCommandCenter`,
`canManageInventoryItems`). `page_access` is respected when present, but not every account has
it, and the role tables can drift from what the backend actually allows.

Request: return the user's capabilities on the session, decided by the backend, e.g.
`"capabilities": ["milk.record", "milk.delete", "herd.manage", "inventory.manage", "ledger.view", "payroll.run", "reports.view", "staff.manage"]`,
alongside `page_access`. The frontend would then show or hide pages and actions from these
alone and delete the role-alias tables. (Not changed in Phase 5, as agreed.)

---

## BR-016 — Shared statement links expose any buyer's account by phone number (security)

**Status:** Open · **Priority:** High · **Raised:** 2026-11-09 · **Frontend:** `CustomerPortal.jsx` (behind the `customerPortal` flag, off), `lib/customerStatement.js`

`GET /api/statements/<token>` (`backend/app/api/webhooks.py`) needs no login, and its "token" is
the customer's **phone number**: `Customer.query.filter_by(phone_number=token).first()`. Anyone who
knows or guesses a buyer's phone number gets their balance and every transaction. The lookup is
not scoped to a farm, so a number shared by buyers on two farms returns whichever comes first.
It also puts the phone number in the URL, where it ends up in browser history and server logs.

**Asked now:** disable or protect this route until the fix below ships. The frontend no
longer calls it (the portal page is off and says links aren't available yet).

Requested contract:

`POST /api/finance/customers/<customer_id>/statement-links` (authenticated; the farm's own customer only)

| Status | Body | When |
|---|---|---|
| 201 | `{ "url": "https://…/shared/statement/<token>", "expires_at": "ISO-8601" }` | Link created. `<token>` is random (≥128 bits) and opaque, and does not contain the phone number or IDs. Store only its hash. |
| 403 | `{ "code": "FORBIDDEN" }` | Not this farm's customer, or no permission. |
| 404 | `{ "code": "NOT_FOUND" }` | No such customer. |

`GET /api/statements/<token>` (public)

| Status | Body | When |
|---|---|---|
| 200 | `{ "farm": { "name": "…" }, "customer": { "name": "…", "account_balance": "1234.00" \| null }, "transactions": [ { "id", "date", "description", "category", "reference_code", "amount" } ], "generated_at": "ISO-8601" }` | Valid, unexpired token. Omit the customer's phone number. Send `account_balance: null` rather than 0 when unknown. |
| 404 | `{ "code": "STATEMENT_LINK_INVALID" }` | Unknown, expired or revoked token (same answer for each, so tokens can't be probed). |
| 429 | `{ "code": "RATE_LIMITED" }` | Too many attempts from one address. |

Also wanted: `DELETE /api/finance/statement-links/<id>` to revoke a link. The frontend will add
"Share statement link" to the buyer actions once this exists, and turn the portal flag on.

---

## BR-017 — Per-field validation errors, as reason codes

**Status:** Open · **Raised:** 2026-11-09 (UX audit Phase 6) · **Frontend:** `lib/serverFieldErrors.js`, `hooks/useServerFieldErrors.js`, `FastMilkLog`, `CustomerForm`, `AddEmployeeModal`, `LedgerEntryFormModal`

The four main data forms now show the backend's validation under the right input, in English or
Kiswahili. But their endpoints only return `{ "code": "VALIDATION_ERROR", "error": "amount must be
greater than 0." }`: one English sentence and no field name. So the farmer sees a general message,
and a Kiswahili reader gets a generic "check the form" because the English sentence can't be
translated. Auth already does this right (`fields: { farm_name: "required" }`).

Request: for `VALIDATION_ERROR` (400/422) on these endpoints, add `fields`, mapping each request
field to a **reason code** (not a sentence):

```json
{
  "code": "VALIDATION_ERROR",
  "error": "amount must be greater than 0.",
  "fields": { "amount": "must_be_positive", "milking_date": "in_future" }
}
```

| Endpoint | Field names (as sent in the request) |
|---|---|
| `POST /api/production/yield`, `PATCH /api/production/yield/<id>` | `cow_id`, `amount`, `session`, `milking_date` |
| `POST /api/customers`, `PATCH /api/customers/<id>` | `name`, `customer_type`, `contact_person`, `phone_number`, `email`, `address`, `agreed_rate_per_liter`, `account_balance`, `daily_contract_liters` |
| `POST /api/hr/staff` | `full_name`, `role`, `phone_number`, `base_salary`, `hire_date` |
| `POST /api/finance/transactions`, `POST /api/customers/<id>/payments` | `date`, `amount`, `category`, `payment_method`, `reference_code`, `description`/`note`, `customer_id`, `income_source`, `paid_to`, `item_name`, `quantity`, `cost_class`, `animal_cost_type` |

Reason codes the app already words (`i18n/errors.*.js` `fieldReasons`): `required`, `invalid`,
`too_long`, `too_short`, `too_large`, `too_small`, `must_be_positive`, `in_future`, `duplicate`,
`not_found`. New codes are fine; tell us so we can word them. `error` stays for logs and older clients.


---

## BR-018 — Period and group labels in the farmer's language

**Status:** Open · **Raised:** 2026-11-12 (UX audit Phase 6 follow-up) · **Frontend:** `components/periods/*`, `lib/groupTree.js`, `lib/dateFormat.js`

The app is now in English or Kiswahili, and formats its own dates in both ("04 Ago 2026"). But
the period and group-total endpoints send ready-made English labels (`"label": "Nov 2026"`,
`"November"`, `"3 – 9 Nov"`, `"27 Oct – 2 Nov"`), so a Kiswahili page shows English month names
in its headers and charts.

Affected: `GET /api/ledger/summary`, `GET /api/production/summary`,
`GET /api/ledger/group-totals`, `GET /api/production/group-totals` (`label` on the period,
`previous`, `breakdown[]` and `groups[]`).

Either option works; **A is preferred** because the app already formats dates in both languages.

- **A. Send the dates, not words.** Keep `key`, and add `from` / `to` (YYYY-MM-DD, farm-local) on
  every item that has a `label`. The app builds the label. `label` can stay for older clients.

  ```json
  { "level": "week", "key": "2026-W45", "parent": "2026-11", "from": "2026-11-03", "to": "2026-11-09", "label": "3 – 9 Nov" }
  ```

- **B. Honour `Accept-Language`.** The app would send `Accept-Language: sw-KE` or `en-KE`, and
  `label` would come back in that language (Kiswahili months: Januari … Desemba; short forms Jan,
  Feb, Mac, Apr, Mei, Jun, Jul, Ago, Sep, Okt, Nov, Des).

No new error codes.

---

## BR-019 — Milk list: status filter, status counts and complete rows

**Status:** Open · **Priority:** High · **Raised:** 2026-11-12 · **Frontend:** `pages/operations/productionLog.jsx` (status filter removed until this ships)

Found while checking `GET /api/production/yield` (`app/api/operations.py`, `production_yield_legacy`;
`app/schemas/production_filters.py`):

1. **The status filter is ignored.** `ProductionFilters.from_args` only acts on `status=anomaly`;
   any other value returns every record. The Production Log offered Verified / Pending / Flagged,
   which looked filtered but wasn't, so the frontend removed it.

   Request: accept `status` = `VERIFIED` | `RECORDED` | `FLAGGED` | `ISOLATED` (case-insensitive),
   the same values `_milk_log_status` returns, and apply it to the list, the summary and
   `GET /api/production/group-totals` / `GET /api/production/summary` so they agree. Unknown
   values → `400 { "code": "VALIDATION_ERROR", "fields": { "status": "invalid" } }`.

2. **`verified_count` counts unverified records.** In `summary`, `verified_count` and
   `verifiedEntries` are set from `status_counts['recorded']`, and `pending_count` /
   `pendingEntries` from `isolated`. Verified records aren't counted anywhere. Request: count
   `VERIFIED` separately and send `verified_count`, `recorded_count`, `flagged_count`,
   `isolated_count`; drop or correct the aliases.

3. **Rows should always carry what the list shows.** Today `milker_name` is null when
   `recorded_by` has no user (e.g. WhatsApp entries), and the frontend used to invent
   "SYSTEM", "morning", today's date and "Pending" for missing values (now it shows "—").
   Request: every row always sends `session` (`Morning` | `Midday` | `Evening`), `milkingDate`,
   `status`, and `milker_name`, or a `recorded_via` (`app` | `whatsapp` | `import`) when there is
   no user, so the app can say "WhatsApp" instead of "—".

4. **Session values.** The domain uses `Midday`; WhatsApp offers "Afternoon" and maps it. Please
   confirm `Morning` / `Midday` / `Evening` is the only set the API accepts and returns. The
   session filter compares case-insensitively, which the frontend now relies on.

**Update 2026-11-17.** The backend source at `4f70b5e` already does items 1 and 2:
`ProductionFilters.from_args` applies `status`, and the yield list's `summary` counts
`verified_count`, `recorded_count`, `flagged_count` and `isolated_count` for the same filters and
dates. The Production Log's tiles (Verified, Pending, Flagged Entries) now read them from
`GET /api/production/yield?<filters>&page=1&per_page=1` (Pending = `recorded_count`). Please
confirm that code is deployed; until it is, the tiles show the old, wrong figures.

Item 3 now has a column: the Production Log shows **Milker** and **Recorded By** separately.
Today `milker_name` is the name of the user in `recorded_by`, so the two are always the same
person. Please send on each row:

- `milker_name`: who milked the cow (may differ from who typed it in),
- `recorded_by_name`: who entered the record, or null when no user did,
- `recorded_via`: `app` | `whatsapp` | `import` | `system`.

Recorded By shows `recorded_by_name`, else the `recorded_via` label, else "—".

---

## BR-020 — Who may use unit helpers

**Status:** Open (question) · **Raised:** 2026-11-12 · **Frontend:** `lib/navAccess.js` (`UNIT_HELPER_ROLES`), `App.jsx` route

`GET/POST /api/units/conversions` allow `FARMER`, `FARM_HAND` and `VET`. The frontend only shows
the page to `SUPER_ADMIN` and `ADMIN`, so farm owners can't reach a page their account may use.
The backend is the source of truth for access, so please confirm the intended roles. The frontend
will then match them (one constant), and ideally read them from BR-015 capabilities instead.

---

## BR-021 — Summary totals for everything the filters match (no period)

**Status:** Open · **Priority:** High · **Raised:** 2026-11-16 · **Frontend:** `lib/periodTotals.js` (`currentMonthRange`, `summaryScopeParams`), `hooks/usePeriodTotals.js`, `hooks/useLedgerData.js`, `hooks/useProductionData.js`

The Production Log and the Ledger no longer have a Week / Month / Year control. The table and the
one-row summary strip above it must always cover the same dates.

What the backend takes today (read from `app/schemas/period_query.py` at backend `4f70b5e`): `period`
must be `week`, `month` or `year` (anything else, including `custom`, is `422 INVALID_PERIOD`), and
`date_from` / `date_to` then narrow that period's totals. The frontend therefore:

- opens both pages on **the current year, 1 Jan to today**, for the table and the strip, captioned
  "Totals for 2026";
- asks for any range inside one calendar year as
  `period=year&anchor=<from>&date_from=<from>&date_to=<to>`, which totals exactly that range;
- shows "Totals cover one calendar year at a time" instead of figures when the chosen range crosses
  a year boundary. It requests no summary then.

So "all dates" and multi-year ranges need this request. It stays high priority.

Request:

1. `GET /api/ledger/summary` and `GET /api/production/summary` accept **no `period`** (or
   `period=all`) together with the usual filters, and return the totals for every record those
   filters match. Same response shape; `range` = the first and last record dates; `label` may be
   null; `previous`, `change` and `breakdown` may be omitted.

   ```
   GET /api/ledger/summary?type=revenue&search=Auntie
   GET /api/production/summary?search=Neema&session=Morning
   ```

   **Production only:** `/api/production/summary` without `period` already returns the old Command
   Center shape (`revenue_total_kes`, …), so use `period=all` there, or a new path such as
   `GET /api/production/totals`.

2. Accept **any range**: `period=custom&date_from&date_to` (as `docs/contracts/period-totals.md`
   asked), or no period with `date_from` / `date_to`, on both summary endpoints, so a range across
   years has totals.

3. Same filters as the lists and group totals: ledger `type`, `category`, `search`, `date_from`,
   `date_to`; production `search`, `session`, `date_from`, `date_to`.

When this ships, the strip drops its one-year limit and the Dates filter can offer "All dates".

---

## BR-022 — Production summary: `available_litres` and `last_entry_date`

**Status:** Open · **Raised:** 2026-11-16 (first asked in `docs/contracts/period-totals.md`, question 6) · **Frontend:** `components/periods/periodConfigs.jsx` (`productionSummaryConfig`), `pages/operations/productionLog.jsx`

The Production Log strip shows **Total milk** and **Avg per day**. **Available** is left out, not
shown as "—", until this is confirmed.

The backend source at `4f70b5e` already sends `current.available_litres` and `current.last_entry_date`
(the latter ignoring the date filter, as asked below). If that code is deployed, please confirm the
definitions below and mark this **Done**. The frontend will then add Available back (one line in
`productionSummaryConfig`). The "No entries · last entry <date>" line already uses
`last_entry_date` when it is sent.

Request: in `current` of `GET /api/production/summary` (all periods, including BR-021's):

```json
"current": {
  "litres": "246.0", "entries": 36, "avg_litres_per_day": "41.0",
  "available_litres": "233.5",
  "last_entry_date": "2026-11-07"
}
```

- `available_litres`: milk produced minus milk fed to calves (and any other disposal the farm
  records) for the same filters and dates, 1 dp string. Please define which dispositions count.
- `last_entry_date`: the most recent milk entry date (`YYYY-MM-DD`, farm-local) **ignoring the
  date filter but respecting the others**, or for the whole farm. Please say which. The frontend
  clears the filters before scrolling to that day, so either works.

---

## BR-023 — Money in / out by day or month for the Farm Reporting Dashboard

**Status:** Open · **Raised:** 2026-11-16 · **Frontend:** `hooks/useMoneyFlowSeries.js`, `components/finance/MoneyFlowChart.jsx`, `pages/operations/OperationsReportsPage.jsx`

The Money in / Money out chart moved from the Ledger to the dashboard, under the KPI cards. It
follows the dashboard's filters: date range, search and customer. It shows a bar per day for ranges
up to 31 days and a bar per month for longer ranges. A single day shows the 30 days ending on it.

It reads the existing ledger group totals, one level at a time:

```
GET /api/ledger/group-totals?levels=day&date_from=2026-10-18&date_to=2026-11-16[&search=…]
GET /api/ledger/group-totals?levels=month&date_from=2026-09-01&date_to=2026-11-16[&search=…]
```

Requests:

1. **Customer filter.** Accept `buyer_id` (one or several, comma-separated, as in BR-012) on
   `GET /api/ledger/group-totals` and `GET /api/ledger/summary`, narrowing to records for those
   customers. Until then, the chart is replaced by "This chart can't be narrowed to customers yet"
   whenever a customer is selected.
2. **Confirm single-level requests.** `levels=day` or `levels=month` alone returns just those groups
   (no `year` parent needed), with `count`, `income`, `expenses` and `net` in minor units.
3. **Empty buckets.** The chart draws a day or month the API doesn't return as "no records".
   Please confirm that's what an omitted group means, or return every bucket in the range with
   `count: 0`. The second is preferred: the frontend then doesn't rely on absence.
4. **Same definitions as the KPI cards.** The cards read `/api/finance/ledger?start_date&end_date`
   (`total_income`, `total_costs`). Please confirm the chart's `income` / `expenses` count the same
   records (statuses, voided entries), so the bars add up to the cards. The frontend never sums
   them to check.


---

## BR-024 — Publish the receipt status values in the API contract

**Status:** Open · **Raised:** 2026-11-17 · **Frontend:** `components/finance/ReceiptPreview.jsx`, `i18n/__tests__/statusStrings.test.js`

The receipt preview shows `status` from `GET /api/finance/receipts/{id}`. Every status the app
shows needs an English and a Kiswahili string, keyed by the exact value the backend sends, and a
test fails when one is missing. The contract doesn't list the receipt statuses, so for now the
frontend shows the value in sentence case ("ISSUED" → "Issued") with no translation.

Requests:

1. **List the values in the contract.** Add the complete set of receipt `status` values to
   `docs/backend-integration-contract.md` (or the OpenAPI schema), with what each means. The
   model currently defines `ISSUED` and `VOIDED` (`app/models/finance.py`, `ReceiptStatus`);
   please confirm that is the full set and that the API sends them exactly as written.
2. **Treat new values as a contract change.** Adding a value later should be announced the same
   way, so the frontend can add its strings before the value reaches farmers.

When this is done, the frontend adds `financeCopy.receipt.statuses` in en and sw, an entry in
`BACKEND_STATUS_ENUMS` in the status-strings test, and drops the TODO in `ReceiptPreview.jsx`.

## BR-025 — Breeding logs: `updated_at` on each record

**Status:** Open · **Raised:** 2026-11-17 · **Frontend:** `lib/breedingUtils.js` (`TODO(BR-025)`), `pages/operations/BreedingHub.jsx` (Historical Checks)

Historical Checks has an "Updated" column. It used to show the day the page was opened for every
record, and grouped every record under the current month because of it. It now groups by the AI
service date and shows the record's own `updated_at`, or "—" when there isn't one.

`GET /api/operations/breeding-logs` should include, on each record, when it was last changed (a
vet outcome recorded, an edit), as an ISO 8601 timestamp:

```json
{ "id": 88, "insemination_date": "2026-01-22", "status": "Pregnant", "updated_at": "2026-02-20T09:00:00Z" }
```

If it is already sent under another name, say which and the frontend will read that instead.

---

## BR-026 — Milk records: change against the cow's average (now 7 days, same session)

**Status:** Done (backend, 2026-11-20): `vs_avg_litres` against the cow's 7-day average for the same session; the column reads "vs 7-day Avg". Records saved before then keep the old rule's Flagged status unless edited; an edit re-checks it (`status`, `significant_drop` in the PATCH answer). · **Raised:** 2026-11-17 · **Frontend:** `pages/operations/productionLog.jsx`, `lib/milkRecords.js`

The Production Log has a **vs 5-day Avg** column, with a significant drop in bold red. The
frontend never works this out; it shows "—" until the backend sends it. On each row of
`GET /api/production/yield`:

```json
{ "id": 812, "session": "Evening", "amount": "13.8", "vs_avg_litres": "-2.1", "significant_drop": true }
```

- `vs_avg_litres`: this record's litres minus the cow's average for **the same session** over the
  5 previous days that have a record for it (signed, 1 dp string), or null when there are fewer
  than the backend's minimum. Please confirm the window and whether it is days or records.
- `significant_drop`: true when the backend's milk-drop rule counts this record as a drop (the
  same rule as `GET /api/production/milk-drop-alerts`, so the two agree).

---

## BR-027 — Calf feedings: total litres

**Status:** Done (backend, 2026-11-20): `count` and `total_liters` come with the list. · **Raised:** 2026-11-17 · **Frontend:** `lib/backendApi.js` (`listMilkDispositionsWithTotals`), `components/operations/RecentCalfFeedings.jsx`

The Production Log's "Recent calf milk allocations" card reads "53 feedings · 310.00 L allocated".
`GET /api/production/milk-dispositions` already sends `count`; it shows "— allocated" until the
litres total is sent too:

```json
{ "items": [ … ], "count": 53, "total_liters": "310.0" }
```

`total_liters`: the sum of `liters` for the same filters (`date`, `calf_id`), 1 dp string.

Today `CALF_FEED` is the only type the backend allows (the `milk_dispositions` check constraint),
so `count` and `total_liters` are calf feedings by definition. If other uses of milk are added
later (household, sale, discard), please add a `type` filter to this endpoint and make `count`
and `total_liters` follow it, so the card's "N feedings · X L allocated" stays calf-only.

---

## BR-028 — Dashboard: milk records today, and milk remaining below zero

**Status:** Open · **Raised:** 2026-11-18 · **Frontend:** `lib/dashboardUtils.js` (`readDailySummary`, `TODO(BR-028)`), `pages/CommandCenter.jsx`

Before today's first milking, the Command Center shows a "No milking recorded yet today." notice
above its milk cards. The backend doesn't say whether any milk is recorded today, so for now the
notice shows only when `GET /api/production/summary` sends `cows_milked: 0`. Please add:

```json
{ "records_today": 0, "cows_milked": 0, "production_total_liters": "0.0" }
```

- `records_today`: the number of milk records dated today (the farm's local day), with the same
  status rules as `production_total_liters`. The frontend then shows the notice when it is 0.

**Milk remaining below zero.** `remaining_milk_liters` can come back negative (more sold or used
than recorded). The dashboard shows it as sent, in red. Please check the calculation, and confirm
what it should be when a sale is entered before that day's milk.

---

## BR-029 — Production Log on phones: day + session totals, recorder vs milker, entry time

**Status:** Open · **Raised:** 2026-11-18 · **Frontend:** `lib/milkRecords.js` (`TODO(BR-029)`), `pages/operations/productionLog.jsx` (phone list and record sheet)

On phones the milk records are grouped by farm day and session ("WED 18 NOV · MORNING"). Three
things the design shows are not sent, so the frontend leaves them out rather than working them out:

1. **Group totals per day and session.** The header should read "3 cows · 21.5 L".
   `GET /api/production/group-totals` groups by year, month, week and day only, and `entries`
   counts records, not cows. Please add a `session` level (child of `day`) with a distinct cow
   count, for the same filters as the list:

   ```json
   { "groups": [
     { "level": "session", "key": "2026-11-18|Morning", "parent": "2026-11-18", "session": "Morning",
       "litres": "21.5", "entries": 3, "cow_count": 3 }
   ] }
   ```

   `cow_count` on the `day` level too, please, so the desktop day rows can use it later.

2. **Whether the person who entered a record is the milker.** The details sheet says "Same as
   milker" in that case. `milker_id` is an employee and `recorded_by` a user, so the frontend
   can't compare them. On each row of `GET /api/production/yield`:
   `"recorded_by_is_milker": true | false` (null when unknown).

3. **When the record was entered.** `timestamp` is the milking time; the sheet's "Recorded at"
   needs the entry time: `"recorded_at": "2026-11-18T03:20:41+00:00"` (ISO 8601, UTC). The line
   is hidden until it is sent.

## BR-030 — Ledger KPI cards: profit margin

**Status:** Done (backend commit 7de97fa on `development`, 2026-11-19; not yet deployed) · **Raised:** 2026-11-19 · **Frontend:** `lib/ledgerKpis.js`, `components/finance/ledger/ledgerKpiConfig.jsx`

The Ledger's KPI band shows **Profit Margin** (net profit ÷ total sales). The frontend does not
divide the figures itself. `GET /api/finance/ledger` now sends it in `summary`, for the same filters
as `recognized_sales` and `net_profit`:

```json
"summary": { "recognized_sales": 1595.0, "net_profit": 1095.0, "profit_margin_pct": "68.7" }
```

- 1-decimal-place string, like the other percentages (`change.net_pct`). Negative for a loss.
- `null` when `recognized_sales` is 0. The card then shows "—".
- Backend: `LedgerAmounts.margin_pct` (`app/services/period_amounts.py`), serialised with
  `one_dp` in `app/api/finance.py`; test `test_kpi_cards_send_profit_margin_as_one_dp_string`.

Until a backend with this field is deployed, the card shows "—" (the field is absent).

## BR-031 — Brand logo on server-made PDFs, receipts and emails

**Status:** Partly done (2026-11-20, backend `development`): payment receipt PDFs carry the logo and the app's receipt layout (template 3; `scripts/upgrade_receipt_pdfs.py` re-renders older receipts). Payslip and animal passport PDFs, thermal prints and emails are still open. · **Raised:** 2026-11-20 · **Frontend:** `components/brand/BrandLogo.jsx` (the app's logo rules), `lib/receipt.js`, `hooks/useLedgerRecordActions.js`

The app now shows the logo through one component, from the files in `public/brand/` (served at
`https://www.maziwasmart.co.ke/brand/…`). The documents the backend makes need the same marks;
the frontend only downloads, previews and shares them:

- `GET /api/finance/receipts/{id}/pdf` (payment receipts), the payslip PDF and the animal passport PDF.

Brand rules for these:

1. **PDF reports, receipts and invoices:** the horizontal logo, 40 mm wide, top left. Use
   `brand/logo-horizontal.svg`, or a PNG export of it if the PDF library can't embed SVG.
2. **Thermal receipts** (if the backend prints any): the ink wordmark, `brand/wordmark-ink.svg`,
   30–40 mm wide. No mascot on thermal prints.
3. **Emails:** the horizontal logo as PNG, 36 px tall, by absolute URL
   (`https://www.maziwasmart.co.ke/brand/…`).
4. The artwork is used exactly as supplied: no redrawing, recolouring, cropping or stretching.

Receipts are shared from the phone as the PDF file itself (WhatsApp, email), so the PDF is what
buyers see. Nothing changes in the API contract.

---

## BR-032 — Demo farm: fill every page and chart

**Status:** Done (2026-11-20, backend `development`) except receipt photos on expenses, which need stored files · **Raised:** 2026-11-20 · **Backend:** `app/services/demo_seed_service.py`, migration `p8a9b0c1d2e3` · **Frontend:** none (each page already shows what the backend sends)

Done: today's payment and feed purchase, receipts for every payment (preview only; PDFs stay
unavailable in the demo), genetic profiles and dam lines over four birth years, timelines,
per-cow vet and AI costs, three payroll runs, feed batches with daily use, two milk drop alerts,
unit helpers and a registration number. Migration `p8a9b0c1d2e3` lets only the demo's purge
delete its own receipts on databases that carry the receipt triggers; run it before deploying.

The live demo should show the finished product. It is the "Launch live demo" button on the
landing page. A probe of every GET the app makes, signed in as the demo (local backend,
2026-11-20), found these empty or zero. The cause is the same throughout: `DemoFarmGenerator`
writes rows directly, so nothing the services make as a side effect exists (receipts, payroll
runs, timeline events, cost allocations, feed batches, alerts, genetic profiles).

| Page / chart | Endpoint | What the demo returns | What the seed needs |
|---|---|---|---|
| Command Center: transaction revenue, today's feed cost, daily profit, profit per litre | `GET /production/summary` | all `0.0` | A payment and a `FEED_PURCHASE` expense dated **today** (the summary counts today's ledger rows only). Seeding runs daily (`refresh_if_stale`), so "today" stays current. |
| Ledger → View receipt | `GET /finance/ledger` | every payment has `receipt: null` | Issue the 29 payments through `ReceiptService` (or the same code path), so each has a receipt and PDF. |
| Breeding → Herd genetic progress | `GET /herd/genetic-progress` | `items: []` | `GeneticProfile` + `milk_volume` `GeneticTraitScore` for dams and daughters, with dam–daughter pairs born in at least 3 different years (today only 2 calves have a dam, both born this year). |
| Cow details → Timeline | `GET /animals/{id}/events` | `total: 0` for every cow | `AnimalTimelineEvent`s for the seeded calvings, services, heats, treatments and tests (via `animal_timeline_service`). |
| Cow details → Economics (costs) | `GET /reports/animal-economics/{id}` | `costs_by_type_kes: {}` for every cow | `AnimalCostAllocation`s for the vet, AI and feed expenses (via `animal_cost_allocation_service`). |
| Payroll | `GET /hr/payroll/runs/summary` | `runs: []` | Two or three monthly `PayrollRun`s with line items for the seeded staff (via `payroll_run_service`), the latest one unpaid. |
| Feed Mixing Planner / feeding today | `GET /v1/nutrition/feeding/today` | `active_batches: []` | One active `FeedBatch` per feeding group (via `nutrition_service`). |
| Nutrition analytics: batch ROI trend, feed cost efficiency | `GET /v1/nutrition/analytics/active-batch-roi-trend-weekly`, `…/feed-cost-efficiency` | `rows: []` | Follows from feed batches with consumption events across the 75 days. |
| Milk Drop Alerts | `GET /production/milk-drop-alerts` | `items: []` | One or two open alerts on cows whose seeded yield already dips (for example the mastitis cow, SF-005). |
| Ledger → receipt photos | `GET /finance/ledger` | `attachments: []` | Optional: one or two sample receipt photos on expenses. |
| Settings → Units | `GET /units/conversions` | `[]` | One or two common conversions (for example "bag = 70 kg"). |

Two backend errors seen on the way (not demo-specific):

- `GET /reports/buyer-performance` without `start_date` raises a 500
  (`reports.py:611`, `SalesLedger.date >= None`). The app always sends dates, so users do not
  see it; it should default the range or return 400.
- `GET /inventory/movements` returns 500 for the demo farm. No page calls it at the moment.

Already full in the demo: herd, breeding logs and performance, heat watch, semen tank, milk
records and trend, milk usage, dispositions, buyers and customers, deliveries, ledger and its
totals, dairy unit economics, milk inventory report, safety board and holds, inventory and stock,
feed recipes, feeding groups, yield targets, routines.

---

## BR-033 — Names, never phone numbers, where people are shown to others

**Status:** Done (backend 3eb88dc, ef7807d on `phase-1d-requests`, 2026-11-26; frontend Phase 1d: names shown through `lib/personName.js`, `personNameText` and its masking removed, every name form requires one, `NamePromptSheet` for `account_flags.name_required`) · **Raised:** 2026-11-25 · **Backend:** `app/utils/user_display.py` (`name_for_user`), `app/services/auth_service.py` (registration) · **Frontend:** `lib/phone.js` (`personNameText`), `components/operations/milkLog/milkLogColumns.jsx`, `pages/operations/productionLog.jsx` (record sheet)

**What farmers see today.** The Production Log's Milker column showed `+254 722 263 584` on
every row for one farm: the full phone number of the person who milked, shown to all staff, and
the widest value in the table. The frontend now masks a name that is a phone number
(`•••• 584`), but only the backend can send the name itself.

**Cause.** `milk_row_context` sends `milker_name` (and `recorded_by_name`) from
`name_for_user(user)`. That function skips an all-digit **username** but returns `user.name`
as it is, and for accounts that signed up with a phone number `user.name` **is** the phone
number: `AuthService` sets `username = phone_username(phone_number)` (line 341) and, when no
name is sent, `name = … or username` (lines 388 and 450). On the local database, users 4, 6
and 7 have their phone number as their name.

**Requests.**

1. **`name_for_user` never returns a phone number.** When `user.name` is empty or looks like a
   phone number (only digits, spaces, `+`, `-`, `(`, `)`, with 9 or more digits), fall back as
   it already does for the username: the role label ("Farmer", "Farm hand"). The same rule for
   `Employee.full_name` wherever an employee's name is sent (`milker_name`, staff lists). This
   covers every list that shows `*_by_name` fields, not only milk records.
2. **Registration requires a real name.** `POST /api/auth/register` (and the WhatsApp sign-up
   path) should reject a missing name or a name that is a phone number with a per-field error
   (`full_name`, reason code as in BR-017, for example `NAME_REQUIRED` / `NAME_IS_PHONE`),
   instead of storing the phone number as the name.
3. **Existing accounts.** A one-off data fix (or a prompt on next sign-in) for users whose
   `name` is their phone number. Until then, item 1 keeps the number from being shown.
4. **Responses return a display name. Full phone numbers of milkers/recorders are not returned
   to roles that only view production records.** Milk record rows send `milker` and
   `recorded_by` as user ids next to the names; no milk or production response should carry a
   milker's or recorder's phone number (in a name field or any other) for roles that only view
   production records.

**Frontend follow-up (not yet done):** the register form requires the name only for the
super-admin owner setup (`lib/authValidation.js`, `full_name`); it should require it for every
farm sign-up and show the backend's reason codes once item 2 lands (docs/backlog.md). Until
items 1 and 4 land, `personNameText` (`lib/phone.js`) masks a name that is a phone number
(`•••• 584`); it is removed then (docs/backlog.md).

---

## BR-034 — Production Log: one row per cow per day, and the farm's milking sessions

**Status:** Done (backend 21db217, 940da91 on `phase-1d-requests`, 2026-11-26; frontend Phase 1d: the Production Log reads `/yield/daily`, columns in `milking_sessions` order, per-session actions; `/settings/farm` edits the sessions) · **Raised:** 2026-11-25 · **Frontend:** `components/operations/milkLog/milkLogColumns.jsx` (`LITRES_COLUMNS`), `components/periods/periodConfigs.jsx` (`productionGroupConfig.columnTotals`), `pages/operations/productionLog.jsx`

**Today.** `GET /api/production/yield` sends one row per milking (one `MilkLog`). A cow milked
morning and evening appears twice on a day. The table therefore shows **Session** and
**Litres** per row. Farmers expect one line per cow per day with Morning / Midday / Evening and
the day's total, and the frontend must not add sessions up or compare days itself.
`GET /api/production/group-totals` gives year, month, week and day totals only (`litres`,
`entries`, `avg_litres_per_day`); there is no per-cow or per-session figure, and no endpoint
groups by cow and day (`/api/production/history/<cow_id>` covers one cow).

### 1. `GET /api/production/yield/daily`: one row per cow per farm day

Same filters, paging, ordering (newest day first) and permissions as `GET /api/production/yield`
(`date_from`, `date_to`, `session`, search by cow name or tag, `page`, `per_page`), and the same
`summary` block. One item per cow per farm-local day:

```json
{
  "items": [
    {
      "key": "2026-11-25|42",
      "cow_id": 42, "cow_tag": "SF-009", "cow_name": "Upendo",
      "day": "2026-11-25",
      "bucket": { "year": "2026", "month": "2026-11", "day": "2026-11-25" },
      "sessions": {
        "Morning": {
          "id": 9812, "litres": "6.0", "status": "VERIFIED", "timestamp": "2026-11-25T03:10:00+00:00",
          "milker_id": 7, "milker_name": "Wanjiru Kamau", "recorded_by_name": "Wanjiru Kamau", "recorded_via": "app",
          "avg_litres": "6.3", "vs_avg_litres": "-0.3", "significant_drop": false
        },
        "Midday": null,
        "Evening": { "id": 9830, "litres": "6.0", "status": "RECORDED", "…": "same fields as Morning" }
      },
      "total_litres": "12.0",
      "avg_litres": "12.4",
      "vs_avg_litres": "-0.4",
      "significant_drop": false,
      "status": "RECORDED",
      "milker_names": ["Wanjiru Kamau"]
    }
  ],
  "meta": { "page": 1, "per_page": 100, "total": 433, "pages": 5 },
  "summary": { "…": "as GET /api/production/yield", "session_counts": { "Morning": 431, "Midday": 0, "Evening": 402 } }
}
```

- `sessions`: every session the farm milks (see 2), `null` where the cow has no record that
  session. Each entry keeps its record `id` so the row's actions (verify, edit, delete) still
  act on one milking, and every field the milk list sends today.
- `total_litres`: the day's litres for the cow (1 dp string).
- `avg_litres` / `vs_avg_litres` / `significant_drop`: the day's total against the cow's 7-day
  average of daily totals, by the same rule and window as the per-session figures (BR-026),
  or null when there aren't enough days. Please say if the day-level drop should come from the
  milk-drop rule instead.
- `status`: one status for the day, decided by the backend (suggested: the most serious of its
  sessions, Isolated > Flagged > Recorded > Verified). The frontend shows it as sent.
- `milker_names`: distinct milkers that day, names per BR-033.

### 2. The farm's milking sessions, and how many records each has

- A farm setting **milking sessions per day**: which of Morning, Midday, Evening the farm milks
  (default Morning and Evening), stored on the farm and sent in the session payload (with
  `active_farm`) as `"milking_sessions": ["Morning", "Evening"]`, editable by the farmer in
  settings (there is no farm settings endpoint yet; please name the one you add). The table
  shows a column per listed session, so a two-milking farm never sees an empty Midday column,
  and the record form can offer only those sessions.
- `summary.session_counts` on both milk lists, for the same filters: records per session
  (`{ "Morning": 431, "Midday": 0, "Evening": 402 }`), so a session the farm has stopped using
  can still be shown when old records have it.

### 3. Group totals stay as they are

`GET /api/production/group-totals` already sums litres by year, month and day for the same
filters; with the new rows its `litres` go under the Total column. `entries` should then count
cow-days for `/yield/daily` (or add `cow_days` next to it), so "9 entries" under a day matches
its rows. (BR-029 already asks for `cow_count` on the day level, and a `session` level.)

### 4. Who milked each session, for the row's details

Who milked and who recorded are not table columns: every row's details list them
(`milkLogDetails` in `milkLogColumns.jsx`, also used by the phone record sheet). With one row
per cow per day, the details will show them **per session** ("Morning: Wanjiru Kamau ·
Evening: Otieno"), so each `sessions.<name>` entry needs its own `milker_name`,
`recorded_by_name`, `recorded_via` and `recorded_by_is_milker` (BR-033 naming rules). The
day-level `milker_names` list alone is not enough: it can't say which session each milker
did, or who recorded it.

**Frontend when this lands:** replace `LITRES_COLUMNS` (Session, Litres) with Morning / Midday
/ Evening / Total built from `milking_sessions`, read `GET /production/yield/daily`, and key the
group total by `total` in `productionGroupConfig`. `milkLogDetails` then lists who milked and
who recorded for each session. Until then the table stays one row per milking.

---

## BR-035 — The farm's day in `/auth/me`

**Status:** Done (backend b6e9065 on `phase-1d-requests`, 2026-11-26; frontend Phase 1d: "Today" from the list's `meta.farm_today`, else the session's `farm_today`; the device-clock fallback is gone) · **Raised:** 2026-11-25 · **Backend:** `app/api/auth.py` (`/auth/me`), `app/utils/clock.py` · **Frontend:** `lib/localDate.js` (`farmToday`, `TODO(BR-035)`), `contexts/AuthContext.jsx`, `components/periods/GroupedList.jsx`

The backend decides farm days (`clock.py`: `farm_today()`, Africa/Nairobi via
`FARM_TIMEZONE`). `/auth/me` sends only `farm_timezone`, so the frontend still works out
"today" from the **device's clock** read in that timezone. A phone with a wrong clock, or a
session that hasn't loaded `/auth/me` yet (the device's own timezone is used then), marks the
wrong day "Today" on the Production Log, and opens the wrong day group.

**Request.** On `GET /api/auth/me` (and the login / demo session payload):

```json
{ "farm_timezone": "Africa/Nairobi", "farm_today": "2026-11-25" }
```

- `farm_today`: `clock.farm_today().isoformat()`, the farm's calendar day when the response
  was made (ISO 8601 date, `YYYY-MM-DD`).

**A date read once goes stale at farm midnight** if the app stays open. The frontend could read
`/auth/me` again when the tab regains focus (not built yet); it would be more robust to also send `farm_today`
in the `meta` of the milk lists (`GET /api/production/yield`, and `/yield/daily` from BR-034),
so the day that reads "Today" always comes in the same response as the rows it labels. Please
say which you prefer.

**Frontend now:** `farmToday()` returns `farm_today` when the session carries it, and otherwise
the device date in the backend's timezone, marked `TODO(BR-035)`.

---

## BR-036 — A reason on the `X-Tenant-ID` mismatch 403

**Status:** Done (backend bd43a68 on `phase-1d-requests`, 2026-11-26; frontend Phase 1d: the sheet opens on `details.reason`, the `/me` tenant comparison is gone) · **Raised:** 2026-11-26 (frontend Phase 1) · **Backend:** `app/utils/context.py` (line ~117), `app/api/herdsman.py` (line ~36) · **Frontend:** `contexts/AuthContext.jsx` (`ACCESS_REFUSED_EVENT`), `components/ui/FarmUnavailableSheet.jsx`

B3 answers an `X-Tenant-ID` that disagrees with the session with
`403 {"code": "FORBIDDEN", "error": "Tenant context mismatch."}`. Only the English text tells it
apart from every other `FORBIDDEN`, and the frontend never branches on `error` text.

**Frontend now:** after any `403 FORBIDDEN` it reads `/auth/me` again; when `/me`'s `tenant_id`
is not the `X-Tenant-ID` the refused request sent, it shows "This farm is no longer available
to you" and moves on to the account's farm. That costs a `/me` read on every refused action,
and can't tell a mismatch from a plain refusal when `/me` can't be reached.

**Request.** Add a reason, as `UNAUTHENTICATED` has:

```json
{ "code": "FORBIDDEN", "error": "Tenant context mismatch.", "details": { "reason": "tenant_mismatch" } }
```

on both routes above (and any other place that answers the mismatch). No other change.

---

## BR-037 — Capabilities for the role checks the frontend still makes

**Status:** Done (backend ffc6163 on `phase-1d-requests`, 2026-11-26; frontend Phase 1d: `inventory.item.data_fix`, `inventory.movement.record`, `member_dashboard.view` and `assignable_roles` used; `page_access` is always a list; `permissions.js`, `RoleRoute`'s role lists and the role fallbacks are gone) · **Raised:** 2026-11-26 (frontend Phase 1) · **Backend:** `app/services/access_policy.py` and the routes below · **Frontend:** `lib/permissions.js`, `lib/staffOnboarding.js`, `App.jsx` (`RoleRoute`), `layouts/Sidebar.jsx`, `lib/roles.js` (`TODO(BR-037)`)

Every action in `capabilities.md` is now shown by `capabilities` from `/me`, with no role names.
These checks remain because no capability covers them. Each copies a backend role rule, so it
can drift, and none of them sees an explicit page grant (which passes `role_required` on the
backend).

**Actions (buttons):**

| Frontend | What it hides | Backend route and rule | Suggested capability |
|---|---|---|---|
| `lib/permissions.js` `canFixInventoryItems` (Inventory page, Feed mixing planner) | "Apply fix" on an item's data warning | `POST /api/inventory/items/<id>/data-fixes`, `role_required(FARMER)` | `inventory.item.data_fix` |
| same helper (Inventory page) | "Stock count" | `POST /api/inventory/movements`, `role_required(FARMER, FARM_HAND)`. The frontend shows it to FARMER, FARM_ADMIN and ADMIN only, so farm hands miss an action the backend allows | `inventory.stock.count` (or one for every movement type) |
| `lib/staffOnboarding.js` `getAssignableFarmMemberRoles` (Member onboarding) | FARM_ADMIN in the role list when the inviter is a FARM_ADMIN | `POST /api/tenant/members/invite` and the CSV import, `_assignable_roles_for` (`app/api/tenant.py`) | send `assignable_roles` with `/me` (or `GET /api/tenant/members/roles`) |

**Pages (only for a session with no `page_access`):** `RoleRoute`'s role lists on the routes
that have a page key (safety, farm reports, milk inventory, cow profit, dairy unit economics,
ledger, inventory, feed mixing, buyers and customers, staff, payroll), and the Sidebar's and
`lib/roles.js`'s fallbacks (`canAccessCommandCenter`, `canViewAdminControls`,
`getDefaultLandingPath`, the staff, customers and milk-report links). When the session carries
`page_access` they aren't used. **Please confirm** that login, the demo, two-factor, switch-farm
and `/me` always send `page_access`, and the frontend drops these fallbacks.

**One page with neither:** `/member/dashboard` is `RoleRoute(['FARMER'])` with no page key (a
page of links, no API of its own). Say which page key, if any, should guard it.

**Capabilities with no button yet:** `tasks.complete` (`POST /api/herdsman/…` complete) and
`staff.password_reset`: the frontend never calls these routes, so nothing is gated by them.

---

## BR-038 — `capabilities` in the sign-in answers

**Status:** Done (backend ffdc6bb on `phase-1d-requests`, 2026-11-26; frontend Phase 1d: every sign-in answer is adopted as the whole session, no `/me` read after it) · **Raised:** 2026-11-26 (frontend Phase 1) · **Backend:** `app/api/auth.py` (login, demo, two-factor verify, switch-farm) · **Frontend:** `contexts/AuthContext.jsx` (`signIn`), `contexts/TenantContext.jsx` (`switchFarm`)

`capabilities` comes only with `GET /api/auth/me`. After a password login, starting the demo,
passing two-factor or switching farm, the frontend has no list until it reads `/me` again, so
for a moment it shows none of the protected buttons, and offline straight after signing in it
has to keep the previous list.

**Frontend now:** reads `/me` straight after each of these (and when the app regains focus,
and after any refused action).

**Request:** add the same `capabilities` list (`capabilities_for(user)`) to the login, demo,
two-factor and switch-farm session payloads.

---

## BR-039 — Archived buyers in the buyer list

**Status:** Done on the backend (025dbb5 on `phase-1d-requests`, 2026-11-26: `status=active|archived|all`, restore by `PATCH {is_active: true}`); frontend use waits for the wholesale buyers screen · **Raised:** 2026-11-26 (frontend Phase 1) · **Backend:** `app/api/finance.py` (`GET /api/buyers`) · **Frontend:** none yet (`docs/backlog.md`, "Wholesale buyers list + edit")

`PATCH /api/buyers/<id>` accepts `is_active: false` (B1), but `GET /api/buyers` returns active
buyers only. Once archived, a buyer can't be listed again, so the app could never offer
"Restore", and a buyer's name stays taken (409 on create) with no way to find it.

**Request:** `GET /api/buyers?include_archived=true` returns archived buyers too, each with its
`is_active`, in the same shape. The default stays active only. The frontend's wholesale-buyer
screen waits on this.

---

## BR-040 — Buyer performance: a wholesale buyer's outstanding ignores payments

**Status:** Done (backend 29bb9cc, test fcf609b on `phase-1d-requests`, 2026-11-26: a legacy buyer's outstanding is what the ledger still owes; frontend needs no change) · **Raised:** 2026-11-26 (frontend Phase 1, checking the B4 demo numbers) · **Backend:** `app/api/reports.py` (`GET /api/reports/buyer-performance`, the `Buyer` branch) · **Frontend:** `pages/operations/OperationsReportsPage.jsx` (not reached today, see below)

For an id from the `buyers` table, `outstanding_balance_kes` is `sum(SalesLedger.total_cost)`
over every sale, ignoring `amount_paid` and `payment_status`. Since Phase 1 a part-paid sale
keeps its full `total_cost` (frontend-impact §5), so the report counts paid money as still owed.
On the local demo (2026-11-01 – 2026-11-26):

| Buyer | `/api/buyers` `current_balance` | buyer-performance `outstanding_balance_kes` |
|---|---|---|
| Kaptembwo Dairy Cooperative (40) | 47,423.40 | 129,526.80 |
| Menengai Hills Hotel (41) | 487.00 | 6,825.00 |

**Request:** use the same outstanding rule as the buyer list (`SalesLedger.outstanding_sql()`),
so both answers agree.

**Frontend now:** the report's buyer filter lists customers (`/finance/customers`), whose figures
agree with their balances, so no screen shows these numbers yet. The wholesale-buyer screen
(backlog) would.

---

## BR-041 — Role defaults for a new login's page access

**Status:** Done (backend 280156a on `phase-1e-requests`; frontend Phase 1e: `page_keys`, `page_implies` and `role_page_defaults` from the session, the three copies removed) · **Raised:** 2026-11-27 (frontend Phase 1d) · **Backend:** `app/services/page_access.py` (`ROLE_DEFAULT_PAGE_ACCESS`, `PAGE_IMPLIES`, `PAGE_ACCESS`) · **Frontend:** `lib/staffOnboarding.js` (`DEFAULT_STAFF_PAGE_ACCESS`, `STAFF_PAGE_ACCESS_OPTIONS`, `TODO(BR-041)`), `lib/roles.js` (`PAGE_ACCESS_INCLUDES`)

When a farm admin sets up a login for a staff record (Add employee, Invite to app), the page
access checkboxes start from the role's default pages. The frontend keeps its own copy of
`ROLE_DEFAULT_PAGE_ACCESS` for that, so the two can drift: a new default on the backend would not
show in the form, and the form would send the old list as an explicit grant. Two more copies sit
beside it: the list of page keys with their order (`PAGE_ACCESS`) and `feed` including `feeding`
(`PAGE_IMPLIES`), which `hasPageAccess` uses.

**Request:** send the page keys and each staff role's defaults, for example on
`GET /api/hr/staff/access-options` (or with the session for users holding `staff.onboard`):

```json
{
  "pages": ["dashboard", "production", "tasks", "herd", "…"],
  "role_defaults": { "FARM_HAND": ["production", "tasks", "herd", "feeding"], "…": [] },
  "implies": { "feed": ["feeding"] }
}
```

The frontend would then pre-fill from `role_defaults` and drop its three copies. Until then they
stay, marked `TODO(BR-041)`.

---

## BR-042 — `fields.base_salary` on staff create and edit

**Status:** Done (backend 25bac35 on `phase-1e-requests`; frontend Phase 1e: the staff drawer's Financials tab and Add employee mark `base_salary` from `fields`) · **Raised:** 2026-11-27 (frontend Phase 1d) · **Backend:** `app/services/hr_service.py` (`register_employee`, `update_employee`: "base_salary must be numeric.") · **Frontend:** `components/forms/AddEmployeeModal.jsx` (already maps `base_salary`), the staff drawer's pay tab

An unreadable `base_salary` on `POST /api/hr/staff` and `PATCH /api/hr/staff/<id>` is
`400 VALIDATION_ERROR` with a message only, so the form can't mark the field. `POST /api/hr/payroll`
already sends `fields: {"base_salary": "invalid"}` (C6), but the app never calls that route.

**Request:** send `fields: {"base_salary": "invalid"}` on staff create and edit, keyed by the
request's field name (`base_salary` or `baseSalary`), as for the leave dates.

---

## BR-043 — CSV member import: no silent FARMER for a row without a role

**Status:** Done (backend 86cf189 on `phase-1e-requests`; frontend Phase 1e: `MEMBER_ROLE_*` by code with the role marked, optional "Default role" from `assignable_roles`, row errors by code and `fields`, staff login roles from `role_page_defaults`) · **Raised:** 2026-11-27 (frontend Phase 1d) · **Backend:** `app/services/cooperative_service.py` (`import_members_from_csv`: `role = row role or Role.FARMER`) · **Frontend:** `pages/auth/CooperativeAdminOnboardingPage.jsx` (the "Default role" control is removed; `default_role` is not sent)

CSV member import: a row with no role is refused with a row error, unless `default_role` is sent
and is in the inviter's `assignable_roles`. Never fall back to FARMER silently: in a cooperative,
FARMER counts as a farm administrator.

Today the import ignores `default_role` and gives a row without a role FARMER. The frontend
offered a "Default role" that did nothing, so it was removed. Once the backend reads
`default_role` as above, the frontend can offer it again, from `assignable_roles`.


## BR-044 — The roles a user may give a staff login

**Status:** Done (backend 4ed43e7, merged to `development` in cfdb87c; frontend `frontend-2b-followup`: the role pickers read `assignable_staff_roles`, the `role_page_defaults`-keys rule is removed) · **Raised:** 2026-11-30 (backend Phase 2b B3, logged here after the fact) · **Backend:** `app/services/session_payload.py` (`assignable_staff_roles`) · **Frontend:** `lib/staffOnboarding.js` (`staffLoginRoleOptions`)

The staff login role choices (Add employee, Invite to app) came from the keys of the session's
`role_page_defaults` that are staff roles, a rule the frontend had to keep in step with the
backend's.

**Contract (backend B3):** `GET /api/auth/me` and every answer that starts a session send
`assignable_staff_roles`, sorted: the roles this user may give a staff member's login. `[]`
without `staff.onboard`. The backend refuses any other role at those routes with
`400 MEMBER_ROLE_NOT_ASSIGNABLE`. `role_page_defaults` still gives each role's default pages.

## BR-045 — Who the farm's owner is, in the session

**Status:** Agreed (backend adding it on its own branch) · **Raised:** 2026-11-30 (frontend `frontend-2b-followup`) · **Backend:** `app/services/session_payload.py`, `subscription_service.tenant_owner_id` · **Frontend:** `lib/authState.js` (`is_farm_owner` default), `lib/subscription.js` (`notStartedPrompt`), `components/plan/SubscriptionBanner.jsx`, `components/auth/PhoneVerificationBanner.jsx`

While a farm is `NOT_STARTED` (Phase 2b B1) only its owner can start the trial, by verifying their
phone. The NOT_STARTED banner sends the owner to `/verify-phone` and tells everyone else to ask the
owner. The session does not say who the owner is, and no role or capability matches the backend's
rule (the first account in the tenant): FARM_ADMIN has both `staff.onboard` and `subscription.pay`.

**Request:** `session.account_flags.is_farm_owner` (boolean; same owner rule the backend uses for
the trial grant), on `GET /api/auth/me` and every answer that starts a session.

**Until it is sent:** everyone sees "Ask the farm owner to verify their phone number", and the
existing phone banner stays visible, so an unverified owner is still asked to verify. Nothing is
guessed from the role.

## BR-046 — The billed animal count must use the herd-register rule

**Status:** Open · **Raised:** 2026-12-04 (frontend Phase 2) · **Backend:** `app/services/subscription_service.py` (`active_cows`) · **Frontend:** `pages/settings/SubscriptionSettings.jsx` ("Animals counted", shown as sent)

The tier, and so the price, is set by the animals on the farm's register, calves included
(`subscription.active_cows`). The backend counts every cow record that is not archived:

- `app/services/subscription_service.py:210-213`: `Cow.query.filter_by(tenant_id=tenant_id,
  is_active=True).count()`, used for the tier at lines 239 and 281.
- The herd register's own rule is `Cow.in_herd` (`app/models/livestock.py:102-114`): active
  **and** status neither `Sold` nor `Died`.
- Only deleting an animal archives it (`app/api/operations.py:917`, `DELETE /api/animals/<id>`
  sets `is_active = False`). Recording an animal as sold or dead changes its `status` and leaves
  `is_active` true.

So a farm with animals marked sold or dead, but not deleted, is counted and can be billed a higher
tier than its herd. Calves are counted correctly (they are cow records with status `Calf`).

**Request:** count with the `in_herd` rule (`Cow.query.filter(Cow.tenant_id == tenant_id,
Cow.in_herd).count()`) wherever `active_cows` sets the tier, and say so in
`docs/contracts/frontend-impact-phase-2.md` S1 (`active_cows`: animals on the register, calves
included, sold and dead animals never). No field changes; the frontend only shows the number.

## BR-047 — Verify answer: who verified, and the cow-day's status

**Status:** Done (backend ef8a7d0, 2026-12-04; frontend `production-log-brs`: the row takes the answer's `day_status`, the one-day re-read is gone, "Verified by" shows `verified_by_name`) · **Raised:** 2026-12-04 (frontend `production-log-verify`) · **Backend:** `app/api/operations.py` `verify_production_yield`, `_serialize_milk_session`, `app/services/milk_lists.py` (day status) · **Frontend:** `hooks/useVerifyMilkRecord.js`, `lib/milkRecords.js` (`verifiedAt`), `components/operations/milkLog/milkLogColumns.jsx` (`milkLogDetails`), `pages/operations/productionLog.jsx` (sheet)

`PATCH /api/production/yield/:id/verify` answers with the updated record. The Production Log
shows its status and `verified_at` from that answer. Two things are missing:

1. **`verified_by_name`**: `verified_by` is a user id, which can't be shown to a farmer.
2. **`day_status`**: the Production Log's rows are cow-days (`GET /production/yield/daily`), and a
   cow-day's `status` is its most serious session's (`milk_lists.py`). The frontend never applies
   that rule, so after each verify it reads the day again
   (`GET /production/yield/daily?date_from=<day>&date_to=<day>`, all cows, ~23 KB) to get the
   row's status.

**Request:** on the verify answer (and on every record `_serialize_milk_session` sends, so the
lists agree):

- `verified_by_name`: string or null. The verifier's display name, using the same rule as
  `recorded_by_name` (BR-033: never an email or phone number).
- `day_status`: `VERIFIED` | `RECORDED` | `FLAGGED` | `ISOLATED`. The status of this record's
  cow-day (same cow, same farm day) after the verify, as `/production/yield/daily` would send it.

**Until it is sent:** the session and details show "Verified" and the time only, with no name;
the row's status comes from the one-day re-read above. When `day_status` arrives, that re-read is
dropped (TODO(BR-047) in `useVerifyMilkRecord.js`).

## BR-048 — Daily milk list: smaller pages

**Status:** Done (backend 6fe03af, 2026-12-04; frontend `production-log-brs`: `listDailyYield` sends `view=slim`) · **Raised:** 2026-12-04 (frontend `production-log-verify`) · **Updated:** 2026-12-04 (frontend `production-log-load`: exact field list) · **Backend:** `GET /api/production/yield/daily` (`app/services/milk_lists.py` `daily_page`, `_serialize_milk_session`) · **Frontend:** `lib/backendApi.js` `listDailyYield`, `hooks/useDailyRowsByMonth.js`, `lib/milkRecords.js` `normalizeDailyYieldRow`

Each cow-day on `/production/yield/daily` is ~2.5 KB, because every session embeds the whole
serialized record (`bucket`, cow fields, `milker`, `log_id`, `avg_litres`, `vs_avg_litres`,
`anomaly_detected`, `is_saleable`, `verified_by`…) next to the day's own fields.

The Production Log now reads the list a month at a time (newest month on open, an older month
when it is opened, the group totals drawing every header), so it no longer reads the whole year
on open. A month is still heavy on a busy farm.

Measured on the local backend (2026-12-04, local DB, demo farm, 3 runs each with curl):

| Request | Size | Time |
|---|---|---|
| daily, 2026-01-01 to 2026-12-04, before (7 pages, 635 cow-days) | ~1.6 MB in all | 52–194 ms page 1, ~60 ms each after |
| daily, newest month (Dec 1–4, 36 cow-days, 1 page) | 81 KB | 45–47 ms |
| daily, one full month (October, 252 cow-days, 3 pages) | 627 KB in all | 104–110 ms page 1, 87–147 ms page 2 |
| daily, one day | 23 KB | 19–24 ms |
| daily `per_page=1` (counts: the same `summary` as `yield?per_page=1`, plus `meta.total`) | 2 KB | 32–41 ms |
| `group-totals?levels=year,month,day` | 16 KB | 24–36 ms |

**Request:**

1. **A slim session entry on the daily list.** Exactly what the Production Log reads from a
   session entry:

   | Field | Used for |
   |---|---|
   | `id` | verify, edit, delete; the cached record (`productionLog.jsx:260-262`, `dailyYieldCache.js:12`) |
   | `litres` | the session cell and card line (`milkLogColumns.jsx:70`, `productionLog.jsx:320`) |
   | `record_count` | the duplicates mark (`milkLogColumns.jsx:71`) |
   | `status` | Verify shown or not, the session's status in the sheet (`productionLog.jsx:260,373`) |
   | `timestamp` | the session's time in the sheet (`productionLog.jsx:370`) |
   | `milker_name` | Milked by (`milkLogColumns.jsx:58`) |
   | `milker_id` | the milker the edit form opens on (`FastMilkLog.jsx:62,499`) |
   | `recorded_by_name`, `recorded_via` | Recorded by (`milkLogColumns.jsx:46-49`) |
   | `recorded_by` | only whether it is null: a recorder without a name shows "Team member", none shows how it arrived (`milkLogColumns.jsx:46`). A boolean such as `has_recorder` would do instead |
   | `recorded_by_is_milker` | "Same as milker" (`milkLogColumns.jsx:59`) |
   | `verified_at` | Verified at (`milkLogColumns.jsx:92`, `productionLog.jsx:379`) |
   | `recorded_at` (BR-029), `verified_by_name` (BR-047) | when sent |

   Leave out everything else in the entry: `bucket`, `cow_id`, `cow_tag`, `cow_name`,
   `milkingDate`, `session` (the entry's key names it), `avg_litres`, `vs_avg_litres`,
   `significant_drop`, `anomaly_detected`, `is_saleable`, `milker`, `log_id`, `verified_by`.
   The frontend already takes the cow, the bucket and the milking date (equal to the day's `day`
   for every entry checked locally) from the cow-day when the entry leaves them out
   (`normalizeDailyYieldRow`), so they can go in the same release.

   The cow-day itself keeps what it sends, less `milker_names` (not shown): `key`, `day`,
   `bucket`, `cow_id`, `cow_tag`, `cow_name`, `sessions`, `total_litres`, `avg_litres`,
   `vs_avg_litres`, `significant_drop`, `status`.
2. **Pages that stay fast for a whole month:** check `daily_page`'s per-page cost (the
   `milk_row_context` work per page) on a farm with a year of data.

**Until it is sent:** the frontend reads the full entries, a month at a time.

## BR-049 — Calf feedings: the newest few, and a date range

**Status:** Done (backend 2bde748, 2026-12-04; frontend `production-log-brs`: Recent calf feedings asks for `limit=5` and shows the answer's `count` and `total_liters`) · **Raised:** 2026-12-04 (frontend `production-log-load`) · **Backend:** `GET /api/production/milk-dispositions` (`app/api/milk_dispositions.py` `list_milk_dispositions`, `MilkDispositionService.list_dispositions`) · **Frontend:** `pages/operations/productionLog.jsx` (Recent calf feedings), `lib/backendApi.js` `listMilkDispositionsWithTotals`

The Production Log's "Recent calf feedings" card shows the 5 newest feedings and, from the same
answer, `count` and `total_liters` for all of them. The list takes only `date` (one day) and
`calf_id` and has no paging, so the page reads every feeding the farm has recorded to show 5
(31 KB on the demo farm, growing with every feeding). Cutting the list on the frontend would
leave `count` and `total_liters` wrong. The contract doesn't document this endpoint's parameters.

**Request:** on `GET /api/production/milk-dispositions`, documented in the contract:

- `limit`: at most this many items, newest first (by date, then time recorded).
- `date_from`, `date_to` (YYYY-MM-DD, inclusive, farm-local), alongside the existing `date`.
- `count` and `total_liters` keep covering **every** feeding matching the filters, not just the
  items returned (as BR-027 set them).

**Until it is sent:** the page reads the whole list (TODO(BR-049) in `productionLog.jsx`).

## BR-055 — Whether M-Pesa payment is available, before the tap

**Status:** Open · **Raised:** 2026-12-04 (frontend Phase 4) · **Backend:** `POST /api/subscription/payments` (checks `settings.credentials()` first), session `subscription` (`frontend-impact-phase-4.md` P1) · **Frontend:** `hooks/useSubscriptionPayment.js` (`notConfigured`, `TODO(BR-055)`), `pages/settings/SubscriptionSettings.jsx`

The subscription page shows "Pay with M-Pesa" to whoever has `subscription.pay`. Only a tap on
Pay finds out that M-Pesa is not set up on the server (`503 MPESA_NOT_CONFIGURED`). The page then
swaps the form for the manual "How to pay" instructions. Until that tap, the payer is offered a
form that cannot work, and the manual instructions are hidden.

**Request:** `subscription.mpesa_available` (boolean) on the session's `subscription`
(`GET /api/auth/me` and every answer that starts a session): true when
`POST /api/subscription/payments` would try M-Pesa, false when it would answer
`MPESA_NOT_CONFIGURED`.

**Until it is sent:** the form shows, and the first tap's `503` brings the manual instructions.
Nothing is sent to M-Pesa and nothing is charged. When the field arrives, the page picks the form
or the instructions from it, and the `503` handling stays as a fallback.

## BR-056 — The payment still waiting, after a reload

**Status:** Open · **Raised:** 2026-12-04 (frontend Phase 4) · **Backend:** session `subscription`, `GET /api/subscription/payments/<id>` (P4) · **Frontend:** `hooks/useSubscriptionPayment.js` (`paymentId`, `TODO(BR-056)`)

The page follows a payment by its id, which it holds in memory only. It does not store the id or
the phone in the browser. After a reload, or on another device, the page cannot find a payment
that is still PENDING. It shows the form, and only a tap reveals the pending payment
(`409 SUBSCRIPTION_PAYMENT_PENDING` with `details.payment_id`). The page then follows that
payment. Meanwhile the payer is offered Pay while their phone may still show the first prompt.

**Request:** `subscription.pending_payment_id` (integer or null) on the session's `subscription`:
the farm's payment that is PENDING now, the same one the `409` would name; null when there is
none.

**Until it is sent:** after a reload the form shows, and a tap follows the pending payment
through the `409` without starting another. When the field arrives, the page opens on "waiting"
for that payment.
