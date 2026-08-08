# Phase 8D Tenant Admin Payment Frontend Independent Review

## Scope and state

- Final Phase 8D implementation commit: `1743bb46e8aa64d7b97e1ff5557ec23e0c46f940` (`feat: add payment overview dashboard`)
- Review range: `9fec53ec9a51535600479e9a11318afc68d1379f..1743bb46e8aa64d7b97e1ff5557ec23e0c46f940`
- `9fec53ec` is an ancestor of `27e2ea00`; `27e2ea00` is an ancestor of final HEAD.
- Frontend worktree was clean before review and `git diff --check` passed.
- Changed files:
  - `.ai/reports/phase-8d-payment-overview-completion.md`
  - `.ai/reports/phase-8d-tenant-admin-payment-frontend-implementation.md`
  - `src/api/admin/payments/index.test.ts`
  - `src/api/admin/payments/index.ts`
  - `src/store/modules/permission.ts`
  - `src/views/admin/payments/channels.vue`
  - `src/views/admin/payments/operations.vue`
  - `src/views/admin/payments/overview.test.ts`
  - `src/views/admin/payments/overview.vue`
  - `src/views/admin/payments/providers.vue`

## Independent findings

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| 8D-F01 | Medium | Payment Overview active/configured channel metrics are calculated from only the first paginated channel page. `activeChannels` filters `channels`, and configured is `channels.length`, while Overview requests `per_page: 10`; this is not an authoritative tenant-wide count when more than ten channels exist. | `src/views/admin/payments/overview.vue:10`, `src/views/admin/payments/overview.vue:41`, `src/views/admin/payments/overview.vue:44` |
| 8D-F02 | Medium | Deposits and Withdrawals advertise status and reference search filters, but the backend list controllers ignore query parameters and simply paginate the tenant query. The UI therefore presents filters that do not filter the server result and cannot be treated as global filters. | `src/views/admin/payments/operations.vue:2`, `src/views/admin/payments/operations.vue:14`; backend `app/Http/Controllers/Api/V1/Admin/DepositController.php:21-24` and `WithdrawalController.php:22-25` |
| 8D-F03 | Medium | Payment operations do not implement the lifecycle actions claimed by the Phase 8D report. The shared operations page exposes only review, approve, and reject for both resource types: deposit cancel, withdrawal cancel, and withdrawal manual completion are absent. The backend routes exist, including the authorized `withdrawals/{id}/manual-completion` route. | `src/views/admin/payments/operations.vue:11`, `src/views/admin/payments/operations.vue:17`; backend `routes/api.php:283-295` |
| 8D-F04 | Medium | Financial action and provider credential controls are not hidden/disabled according to the existing Tenant Admin permission system. The payment routes assign only view permissions to the pages, and the action buttons/configuration form have no `v-permission`/permission checks. A user with `deposits.view`, `withdrawals.view`, or `payments.channels.view` can be offered controls that backend permission middleware will reject rather than receiving the expected least-privilege UI. | `src/store/modules/permission.ts:66-72`, `src/views/admin/payments/operations.vue:11`, `src/views/admin/payments/providers.vue:14,26`, `src/directives/permission/hasPermi.ts:26-27` |

No Critical or High findings were identified. Low evidence gaps are listed below and do not independently block closure, but the Medium findings do.

## Payment Overview

- Route exists at `/admin/payments/overview` through the static Tenant Admin route tree.
- Navigation contains Overview, Providers, Channels, Deposits, and Withdrawals under Payment, with correct links from Overview.
- Main dashboard omission is acceptable; the dedicated Overview is the appropriate operational dashboard for this architecture.
- Provider count and enabled-provider count are derived from the backend provider catalog.
- Deposit and withdrawal totals correctly use backend `meta.total`, not `data.length`.
- No global amount totals or client-calculated status aggregates are presented.
- Backend deposit and withdrawal controllers use `latest('id')->paginate()`, so the first ten records are newest-first; Recent Deposits and Recent Withdrawals labels are accurate.
- Empty states exist for providers, channels, deposits, and withdrawals. Loading indicators and a safe partial-error alert exist; failures do not create an infinite loading state.
- Overview is read-only and exposes no approve, reject, cancel, or manual-completion actions.
- Provider summary uses catalog records without credentials; channel summary uses actual channel records.
- 8D-F01 remains unresolved for channel counts because the source is paginated.

## Providers and OwnPay

- Provider catalog is backend-driven through `GET /api/v1/admin/payments/providers`; provider cards render returned entries generically and do not fabricate JayaPay or AgentPay.
- Installed, configured, and enabled state are rendered from backend installation metadata; post-configuration refetches providers.
- Capabilities are rendered from backend metadata. No direct provider request is made from the browser.
- OwnPay form exposes API Key, Gateway, Webhook Secret, and callback alias. It does not expose base URL, endpoint, adapter class, or arbitrary provider code. Base URL remains platform-controlled.
- API Key and Webhook Secret use password inputs, are not fetched or rendered from provider responses, are cleared on successful save and dialog close, and are not placed in browser storage, route parameters, or logs.
- Configuration uses the backend credential endpoint and sends no base URL or tenant authority. The backend Request permits exactly the OwnPay credential keys and callback alias; the frontend sends those fields.
- Duplicate credential submission is guarded by `saving` and uses an idempotency key.
- A remaining architectural limitation is that the provider form discovers the first matching paginated channel to call the channel credential endpoint; this is backend-contract-compatible for the current catalog but is not independently tested for multiple matching channels.

## Channels

- Channel list uses the backend `PaymentChannelResource` fields and server pagination.
- Enable/disable uses the exact POST endpoints and idempotency header, confirms the action, blocks concurrent mutation, and refetches after success.
- Channel status and provider association are server-derived; no BCA, MANDIRI, or AgentPay records are fabricated.
- The page does not provide arbitrary provider-code input; provider credential selection is backend-authorized.
- Existing backend channel endpoints are present and methods/paths match the frontend API module.
- Channel global count display is not authoritative on Overview (finding 8D-F01).

## Deposits

- List and detail use the backend `DepositResource` fields, exact decimal strings, public IDs, and safe proof metadata field shape. No frontend financial calculation authority is introduced.
- List uses the backend paginated endpoint and `meta.total`.
- Backend ordering is newest-first by descending ID.
- Review, approve, and reject use the correct POST routes, empty payloads, idempotency headers, confirmation, duplicate-action guard, detail refetch, and list refetch.
- Deposit cancel is a real backend route but is not exposed (8D-F03).
- Status/search UI filters are not supported by the current backend list controller (8D-F02).
- No arbitrary amount, wallet balance, member wallet ID, provider order ID, or invented completed status is submitted.

## Withdrawals

- List and detail use the backend `WithdrawalResource`; amount is an exact decimal string and recipient data is limited to `destination_method` and `masked_account`.
- Backend ordering is newest-first by descending ID.
- Review, approve, and reject use the correct routes with confirmation, idempotency, and authoritative refetch.
- Withdrawal cancel and manual completion are backend-supported routes but are not exposed (8D-F03). Manual completion therefore cannot be accidentally launched from Overview or list, but the claimed withdrawal operations surface is incomplete.
- No frontend field can replace the canonical recipient, bank account, bank code, amount, or immutable withdrawal snapshot. The frontend never decrypts recipient data.
- Status rendering is fail-closed: completed/approved are success, known negative states are danger, and unknown values use a neutral info tag.
- Status/search filters are not supported globally by the current backend controller (8D-F02).

## Auth, tenancy, API, and security

- Payment pages use the established same-origin Axios client, including the existing bearer interceptor and centralized 401/403/404/422 handling. No parallel payment HTTP abstraction exists.
- No `tenant_id`, `X-Tenant-ID`, `X-Brand-ID`, or custom tenancy header is sent. Host/domain remains tenancy authority.
- No Platform Admin or Member/Passport auth store is mixed into the payment implementation; the existing Tenant Admin user/token store is used.
- Direct OwnPay, GSPay, and JayaPay browser calls are absent. No provider host URL or provider secret is embedded in payment runtime code.
- No payment secrets or full payout account details are persisted in localStorage, sessionStorage, Pinia persistence, route query, URLs, or console output. No unsafe payment debug logging exists.
- Static component allowlisting prevents backend-supplied executable route/component paths.
- Payment routes are registered beneath the authenticated `/admin` layout. Backend permission middleware remains authoritative, but frontend permission gating is incomplete (8D-F04).
- User logout clears the existing user/navigation/session caches; payment data is local component state and is not persisted across sessions.
- Global 404 handling displays a safe resource-not-found message rather than claiming that every 404 means a missing backend route.

## Backend contract review

At authority commit `ebaa881a1fc74fed8db69dc2f7971982fab1ca28`, `php artisan route:list --path=api/v1/admin/payments` shows the provider and channel routes used by the frontend. Deposit and withdrawal admin routes are present under `/api/v1/admin/deposits` and `/api/v1/admin/withdrawals`, including review, approve, reject, cancel, and withdrawal manual completion.

The frontend resource types match the current backend resources for providers/channels/deposits/withdrawals. The core payment types are substantially strict and avoid `any`; `Record<string, unknown>` is limited to backend metadata and credentials. API calls use the project base URL/client, so the effective API prefix is supplied by the established client configuration.

Backend worktree status was pre-existing and unrelated to Phase 8D: `.env.example` modified and `scripts/test-ownpay-terminal.sh` untracked. No backend file was changed in the Phase 8D frontend range.

## Test and build evidence

- Focused payment tests: 4 passed across 2 files (`index.test.ts`, `overview.test.ts`).
- Broader frontend tests: 74 passed across 8 files with one worker.
- TypeScript: PASS (`NODE_OPTIONS=--max-old-space-size=896 npm run type-check`).
- Lint: PASS (`NODE_OPTIONS=--max-old-space-size=640 npm run lint`).
- Production build: PASS (`NODE_OPTIONS=--max-old-space-size=1152 npm run build`).

Low evidence gaps:

- Provider component behavior, secret reset, capability/state rendering, and configuration/refetch are not materially covered by component tests.
- Channel server association, mutation/refetch, and arbitrary-provider-input rejection are not materially covered.
- Deposit and withdrawal detail/action confirmation, payload, error, permission, and refetch behavior are not materially covered; manual completion has no test because it is not exposed.
- Overview tests cover catalog/channel/recent rows, `meta.total`, and absence of direct-provider calls, but not navigation, empty/error states, or the paginated channel-count limitation.

## Required decisions A-CF

| Decision | Result | Decision | Result |
|---|---|---|---|
| A. Exact final commit resolved | YES | B. Review range correct | YES |
| C. Frontend clean before review | YES | D. Backend unchanged by 8D | YES |
| E. Overview route exists | YES | F. Five payment navigation pages | YES |
| G. Main dashboard omission acceptable | YES | H. Provider counts authoritative | YES |
| I. Channel counts authoritative | NO — 8D-F01 | J. Deposit total uses `meta.total` | YES |
| K. Withdrawal total uses `meta.total` | YES | L. No paginated amount sum | YES |
| M. No fake status aggregate | YES | N. Recent deposits newest-first | YES |
| O. Recent withdrawals newest-first | YES | P. Overview empty/error/loading safe | YES |
| Q. Overview read-only | YES | R. Provider catalog backend-driven | YES |
| S. Future providers generic | YES | T. No fake JayaPay/AgentPay | YES |
| U. OwnPay contract exact | YES | V. Tenant base URL absent | YES |
| W. API key write-only | YES | X. Webhook secret write-only | YES |
| Y. Secrets absent storage/logs/URLs | YES | Z. Capabilities metadata accurate | YES |
| AA. Provider state refetched | YES | AB. Channel API contract exact | YES |
| AC. Channel binding backend-authoritative | YES | AD. Multiple-provider architecture preserved | YES |
| AE. Deposit list exact | YES | AF. Deposit detail exact | YES |
| AG. Deposit review correct | YES | AH. Deposit approve correct | YES |
| AI. Deposit reject correct | YES | AJ. Deposit cancel correct | NO — not exposed, 8D-F03 |
| AK. Deposit actions confirmed | YES for exposed actions | AL. Deposit double-submit protected | YES |
| AM. Withdrawal list exact | YES | AN. Masked PII safe | YES |
| AO. Withdrawal detail safe | YES | AP. Withdrawal review correct | YES |
| AQ. Withdrawal approve correct | YES | AR. Withdrawal reject correct | YES |
| AS. Withdrawal cancel correct | NO — not exposed, 8D-F03 | AT. Manual completion exact/authorized | NO — not exposed |
| AU. Manual completion strong confirmation | NO — not exposed | AV. Canonical recipient cannot be changed | YES |
| AW. Unknown statuses fail closed | YES | AX. 401 appropriate | YES |
| AY. 403 appropriate | YES globally; UI gating incomplete | AZ. 404 safe | YES |
| BA. Tenant Admin auth only | YES | BB. Host tenancy preserved | YES |
| BC. No tenant header authority | YES | BD. Platform auth not mixed | YES |
| BE. Member auth not mixed | YES | BF. Same-origin Laravel API only | YES |
| BG. Direct OwnPay absent | YES | BH. Direct GSPay absent | YES |
| BI. Direct JayaPay absent | YES | BJ. No provider secrets in bundle/state | YES |
| BK. No full account PII leakage | YES | BL. No unsafe console logging | YES |
| BM. Mocks match resources | PARTIAL — fixtures are minimal | BN. All used routes exist | YES |
| BO. Core types sufficiently strict | YES | BP. Payment state cannot leak session | YES |
| BQ. Provider tests sufficient | NO — Low evidence gap | BR. Channel tests sufficient | NO — Low evidence gap |
| BS. Deposit tests sufficient | NO — Low evidence gap | BT. Withdrawal tests sufficient | NO — Low evidence gap |
| BU. Overview tests sufficient | NO — Low evidence gap | BV. Focused/broader tests green | YES |
| BW. TypeScript green | YES | BX. Lint green | YES |
| BY. Production build green | YES | BZ. Unresolved Critical | NO |
| CA. Unresolved High | NO | CB. Unresolved Medium | YES — 8D-F01 through F04 |
| CC. Unresolved Low | YES — evidence gaps | CD. Phase 8D complete | NO |
| CE. Phase 8D may be CLOSED | NO | CF. Phase 8E allowed | NO |

## Verdict

**CHANGES REQUIRED — PHASE 8D NOT CLOSED; PHASE 8E REMAINS BLOCKED**

The frontend preserves Tenant Admin tenancy, same-origin API authority, provider secrecy, masked payout PII, backend-authoritative financial mutation payloads, and extensible provider rendering. However, the non-authoritative paginated channel metrics, unsupported transaction filters, incomplete claimed lifecycle actions, and missing frontend permission gating are current Medium findings under the requested closure standard.
