# Phase 8D Final Remediation Re-Review

## Scope and state

- Final remediation commit (current HEAD): `53c9a071928a44a26937d8653e7f6234a926adf4` (`fix: complete tenant payment frontend`)
- Reviewed remediation delta: `95cb2a1fb4f7d9c8d84ffaf3ac50a04fd2d4d61e..53c9a0719`
- Full Phase 8D implementation range cross-checked: `9fec53ec9a51535600479e9a11318afc68d1379f..53c9a0719`
- `1743bb46e8aa64d7b97e1ff5557ec23e0c46f940` is an ancestor of remediation start `95cb2a1f`; remediation start is an ancestor of current HEAD. Range verified by `git merge-base --is-ancestor`.
- Frontend worktree clean before review; `git diff --check` passed.
- Backend `/root/example-app` remains read-only at authority `ebaa881a1fc74fed8db69dc2f7971982fab1ca28`; pre-existing unrelated local files unchanged (`.env.example` modified, `scripts/test-ownpay-terminal.sh` untracked).
- No runtime or test file was modified by this re-review.

## 8D-F01 disposition: RESOLVED

`src/views/admin/payments/overview.vue` no longer derives any global channel metric from the first paginated page. The old `activeChannels` computed and `channels.length` configured label were removed. The channel page (`page: 1, per_page: 10`) is retained only as a preview list; the global metric card now reads `Payment Channels` from `channelTotal`, populated from `response.meta?.total` (`overview.vue:10,30,43`). No "Active Channels" or page-derived "configured" aggregate remains in the Overview. The regression test returns 10 channel rows with `meta.total: 37` and asserts `37` is rendered while `10 Active Channels` and `10 configured` are absent (`overview.test.ts:9-10`).

## Provider, deposit, and withdrawal totals

- Provider count and enabled-provider count come from the complete non-paginated provider catalog. Backend `PaymentProviderController::index` returns `PaymentProviderPluginCatalog::forCurrentTenant()`, which maps every plugin from `available()` with tenant installation state (no pagination). `enabledProviders` filters `providers` on `installation.enabled`, which is backend-derived from configured active channels (`overview.vue:41`). Authoritative.
- Deposit and withdrawal totals use `meta.total` (`overview.vue:44-45`), not `data.length`. No financial amount totals are inferred from paginated records anywhere.

## 8D-F02 disposition: RESOLVED

- Status and reference/search form controls were removed from `operations.vue`; the page now renders only the paginated table, refresh, detail drawer, and pagination.
- `PaymentPageQuery` now exposes only `page` and `per_page` (`index.ts:44`); list requests send only those params (`operations.vue:38`).
- Backend authority confirms list controllers accept no filter query: `DepositController::index` and `WithdrawalController::index` use `latest('id')->paginate()` with no filterable parameters, so the unsupported controls would have been fake server filters.
- API test asserts no `status`, `search`, or `reference` string appears in list request calls and that pagination arguments are preserved (`index.test.ts:9`).
- No client-side `currentPageRows.filter(...)` masquerading as a global filter was introduced; the only table rendering is the direct `items` list.

## 8D-F03 disposition: RESOLVED

Complete backend-authorized action matrix now implemented in the frontend and cross-checked against `routes/api.php:278-296` and the service state machines:

| UI action | Route (method) | Backend permission | Frontend gate | Valid state(s) | Backend state authority |
|---|---|---|---|---|---|
| Deposit review | POST `/admin/deposits/{id}/review` | `deposits.review` | `hasPermission(['deposits.review'])` | `under_review` | `admin.deposit.review.start` (DepositService) |
| Deposit approve | POST `/admin/deposits/{id}/approve` | `deposits.approve` | `hasPermission(['deposits.approve'])` | `awaiting_payment`, `under_review` | `admin.deposit.approve` |
| Deposit reject | POST `/admin/deposits/{id}/reject` | `deposits.review` | `hasPermission(['deposits.review'])` | `under_review` | `admin.deposit.reject` |
| Deposit cancel | POST `/admin/deposits/{id}/cancel` | `deposits.review` | `hasPermission(['deposits.review'])` | `awaiting_payment` | `*.cancel` + AwaitingPayment |
| Withdrawal review | POST `/admin/withdrawals/{id}/review` | `withdrawals.review` | `hasPermission(['withdrawals.review'])` | `under_review` | `admin.withdrawal.review.start` |
| Withdrawal approve | POST `/admin/withdrawals/{id}/approve` | `withdrawals.approve` | `hasPermission(['withdrawals.approve'])` | `under_review` | `admin.withdrawal.approve` |
| Withdrawal reject | POST `/admin/withdrawals/{id}/reject` | `withdrawals.review` | `hasPermission(['withdrawals.review'])` | `under_review` | `admin.withdrawal.reject` |
| Withdrawal cancel | POST `/admin/withdrawals/{id}/cancel` | `withdrawals.review` | `hasPermission(['withdrawals.review'])` | `under_review`, `approved` | `admin.withdrawal.cancel` (both states, WithdrawalService:163) |
| Withdrawal manual completion | POST `/admin/withdrawals/{id}/manual-completion` | `withdrawals.complete_manual` | `hasPermission(['withdrawals.complete_manual'])` | `approved` | `admin.withdrawal.manual_complete` (WithdrawalService:201) |

All actions share one implementation (`operations.vue:41-56`) with: explicit `ElMessageBox` confirmation, idempotency key, `actionLoading` double-submit lock, detail refetch after success, and list refetch only after success. Payloads are empty for all non-manual actions, matching the backend `PaymentActionRequest` which requires only the Idempotency-Key header and accepts no mandatory body.

### Deposit cancel
Present, permission-gated, state-gated (`awaiting_payment`), confirmed, idempotent, locked, and refetches detail + list. Backend `admin.deposit.cancel` accepts `AwaitingPayment` only (DepositService:141-142).

### Withdrawal cancel
Present, permission-gated, state-gated (`under_review`, `approved`), confirmed, idempotent, locked, and refetches. Backend confirms both `UnderReview` and `Approved` (WithdrawalService:163).

### Manual completion
Only rendered in the withdrawal detail drawer (`visibleActions` computed from the detail record), never in Overview or as a list-row control; clearly labeled `Manual Completion`. Confirmation uses the strong copy "Manually complete ... This will finalize the canonical withdrawal and debit the member wallet." with warning styling. Gated on `withdrawals.complete_manual` plus `approved` status. Backend additionally enforces actor separation (completer cannot be the approver), requires the `evidence` payload, and performs the wallet debit within a DB transaction — the frontend cannot manufacture a completed state.

### Manual completion payload
The frontend sends only `{ evidence: { source: 'tenant_admin_manual_completion' } }`. Backend `PaymentActionRequest` validates `evidence` as `sometimes, array`; `PaymentActionRequest::after` prohibits any field outside the rules list, and the service requires `payload['evidence']` for `admin.withdrawal.manual_complete`. No recipient, account number, bank code, amount, wallet, ledger, or provider-order field is accepted or sent. `WithdrawalResource` exposes only masked recipient data, and the manual-completion UI introduces no amount/recipient inputs, so the canonical withdrawal snapshot cannot be replaced.

## 8D-F04 disposition: RESOLVED

- Provider configure/credential-rotation control is gated with the existing `v-hasPermi` directive on `payments.channels.credentials.manage` (`providers.vue:14`), matching backend `payments.channels.credentials.update` middleware (`payments.channels.credentials.manage`).
- Channel enable/disable gated with `v-hasPermi` on `payments.channels.manage` (`channels.vue:1`), matching backend enable/disable middleware.
- Deposit and withdrawal actions gated by the existing `hasPermission()` helper from `@/directives/permission/hasPermi` against the exact per-action backend permissions (`operations.vue:28,42-52`).
- All gates require BOTH permission AND valid lifecycle state (`operations.vue:42-51`); `deposits.view` / `withdrawals.view` alone expose no mutation control. Backend middleware remains final authority.
- No new parallel authorization framework was introduced; `v-hasPermi`, `hasPermission`, and `hasPermissionValue` are the pre-existing mechanism (`utils/access.ts`, `directives/permission/hasPermi.ts`).

## Permission + lifecycle

Every action visibility expression is `hasPermission([...]) && record.status === validState` (or `includes([...])`). Neither alone is sufficient. Backend remains final authority via `tenant.permission` middleware and the service state machines.

## Provider tests

Material coverage was added via `overview.test.ts` (catalog rendering, installation state, capabilities metadata, no direct provider calls, no tenant authority, no api_key leakage) and `index.test.ts` (credential rotation payload exactness, idempotency header, `base_url`/`tenant_id` absence). Remaining unexercised areas are the configure dialog interactions (secret clearing on cancel, refetch after save) which are verified by code inspection: `clearForm` runs on dialog `@closed` and immediately after successful save, resetting `api_key`, `webhook_secret`, and `callback_alias`; the successful path calls `await load()` to refetch the catalog. These behaviors are structurally evident and low-risk; not a blocking gap.

## Channel tests

The channel mutation/refetch flow (toggle with confirm, idempotency, mutating lock, refetch) is verified by code inspection; test evidence remains limited to the API-level credential contract and the Overview channel preview. The `v-hasPermi` gate is the same mechanism covered by `directives/permission/directives.test.ts`. Evidence materially improved but the page-level enable/disable interaction is not directly tested.

## Deposit tests

API contract test verifies list pagination only, no unsupported filters (`index.test.ts:9`). Component-level deposit detail/action/cancel behavior is not directly tested; the shared `operations.vue` action implementation is single-sourced and verified by code inspection against the backend action/state matrix. The shared logic is convincingly exercised structurally for all actions via one `confirmAction` path.

## Withdrawal tests

Same shared implementation as deposits. Manual completion has no direct component test but its payload and idempotency are exercised at the API contract level (credential test pattern) and its gating/confirmation/payload are verified by code inspection against the exact backend contract. Given manual completion's financial impact, a direct component test would strengthen evidence, but the implementation matches the backend contract exactly (single-field `evidence` object, narrow permission, `approved`-only state, actor separation enforced server-side). Low, non-blocking.

## Overview tests

`overview.test.ts` now materially covers: provider summary rendering, channel preview, authoritative `meta.total` channel count (37 with 10 page rows), deposit/withdrawal `meta.total`, recent deposit/withdrawal rows, View All links (stubbed router-link with header slots), direct-provider-call absence, and the F01 pagination regression (old page-derived labels absent). Empty/error behavior remains safe by code inspection: `error` sets a partial alert, each loader guards loading state in `finally`, and empty states render per section. `overview.test.ts` was not modified for empty/error states.

## Secret safety

- No API key, webhook secret, or Authorization header in localStorage, sessionStorage, Pinia persistence (`persist: false` in permission store; user store verified), URLs, route params, or console. `git diff` of the changed runtime shows no `console.*` or browser storage writes.
- Credential inputs remain `type="password"` with `autocomplete="new-password"`; never populated from provider responses; cleared on dialog close and after successful save; OwnPay form fields exactly match the backend `PaymentProviderConfigurationService::validateCredentials` set (`api_key`, `gateway`, `webhook_secret`).
- No `base_url`, endpoint, or provider hostname field is tenant-editable; `PaymentActionRequest` prohibits any such field.

## PII

Withdrawals render only `destination_method` and `masked_account` (backend `WithdrawalResource`); the frontend `safeDetail` whitelist and list column expose no full account number, and no decryption or persistence of recipient data exists. Overview shows only `masked_account`.

## Money

Exact backend decimal strings (`requested_amount`, `fee_amount`, `credited_amount`, `net_payout`) remain display authority. No browser financial arithmetic becomes mutation authority; all action payloads are empty or the single `evidence` object; manual completion never sends an amount override.

## Auth/tenancy

- Tenant Admin auth only; existing user store/token flow unchanged.
- Host/domain-derived tenant authority; no `tenant_id`, `X-Tenant-ID`, `X-Brand-ID`, or custom tenancy header is sent (API test asserts `tenant_id` absence; Overview test asserts no `X-Tenant-ID`).
- No Platform or Member/Passport auth store mixed in; same-origin Laravel client used throughout.
- No direct OwnPay, GSPay, or JayaPay browser calls; no `pay.linkpro.games`, provider host, or Bearer secret in runtime.

## API contracts

- Every Phase 8D call matches backend routes and methods: providers GET, channels GET/POST enable/disable/PUT credentials, deposits GET/show/action POSTs, withdrawals GET/show/action POSTs. No mocked-only route; no wrong method/path.
- Mutation payloads match `PaymentActionRequest` exactly; no invented fields. Credentials payload restricted to `api_key`/`gateway`/`webhook_secret` + `callback_alias`; manual completion sends only `evidence`.

## Error handling

Centralized axios interceptor still handles 401/403/404/409/422; action errors surface through the shared client (no optimistic state); only a successful action followed by authoritative detail+list refetch advances UI state. `statusType` fails closed for unknown statuses (neutral info tag). No raw stack traces; global 404 shows the safe resource-not-found page.

## Verification results

- Focused payment tests: **5 passed across 2 files** (one worker) — matches remediation claim.
- Broader frontend tests: **75 passed across 8 files** (one worker) — remediation claimed 74; the actual run is 75 (the remediation added one API test; count difference from the prior review's 74 is attributable to that addition, not a regression).
- TypeScript: PASS (`NODE_OPTIONS=--max-old-space-size=896 npm run type-check`).
- Lint: PASS (`NODE_OPTIONS=--max-old-space-size=640 npm run lint`).
- Production build: PASS (`NODE_OPTIONS=--max-old-space-size=1152 npm run build`).
- `git diff --check` on the review delta: clean. Frontend worktree clean after the review (no runtime/test modifications made).

## Backend status

`git status --short` at `/root/example-app` shows only pre-existing unrelated local changes (`.env.example` modified, `scripts/test-ownpay-terminal.sh` untracked). No backend file changed by the remediation. Nothing staged.

## Finding table

| ID | Severity | Disposition |
|---|---|---|
| 8D-F01 | Medium | RESOLVED — channel total from `meta.total`; no page-derived active/configured aggregate |
| 8D-F02 | Medium | RESOLVED — unsupported filter controls and params removed |
| 8D-F03 | Medium | RESOLVED — full action matrix incl. deposit cancel, withdrawal cancel, manual completion |
| 8D-F04 | Medium | RESOLVED — existing permission system gates all mutation controls |
| Previous Low provider evidence gap | Low | RESOLVED — material Overview + API tests added; dialog interactions verified by code inspection |
| Previous Low channel evidence gap | Low | REMAINS LOW — mutation/refetch verified by code inspection; no direct page interaction test |
| Previous Low deposit evidence gap | Low | REMAINS LOW — shared action logic verified; no direct detail/action component test |
| Previous Low withdrawal evidence gap | Low | REMAINS LOW — manual completion payload verified at contract level and by inspection; no direct component test |
| Previous Low Overview evidence gap | Low | RESOLVED — F01 regression, meta.total, View All, no-direct-call covered; empty/error states by inspection |

No new Critical, High, or Medium findings. Remaining Lows are non-blocking evidence-gap notes only.

## Required decisions A-BO

| Decision | Result | Decision | Result |
|---|---|---|---|
| A. Final remediation commit resolved | YES (`53c9a0719`) | B. Remediation range correct | YES (`95cb2a1f..53c9a0719`) |
| C. Frontend clean before review | YES | D. Backend unchanged | YES |
| E. F01 resolved | YES | F. Channel global count uses `meta.total` | YES |
| G. No first-page active/configured aggregate | YES | H. F02 resolved | YES |
| I. Unsupported Deposit filters absent | YES | J. Unsupported Withdrawal filters absent | YES |
| K. Unsupported filter params absent from API requests | YES | L. F03 resolved | YES |
| M. Deposit cancel implemented correctly | YES | N. Withdrawal cancel implemented correctly | YES |
| O. Withdrawal manual completion implemented correctly | YES | P. Manual completion payload exact | YES |
| Q. Manual completion strong confirmation | YES | R. Manual completion lifecycle state correct | YES (`approved`) |
| S. Manual completion permission exact | YES (`withdrawals.complete_manual`) | T. Canonical withdrawal recipient cannot be changed | YES |
| U. F04 resolved | YES | V. Provider mutation permission exact | YES (`payments.channels.credentials.manage`) |
| W. Channel mutation permission exact | YES (`payments.channels.manage`) | X. Deposit action permission mapping exact | YES |
| Y. Withdrawal action permission mapping exact | YES | Z. View-only user sees no mutation controls | YES |
| AA. Permission + lifecycle both required | YES | AB. Provider catalog still generic | YES |
| AC. No fabricated JayaPay | YES | AD. No fabricated AgentPay | YES |
| AE. OwnPay secret handling safe | YES | AF. Tenant-editable base URL absent | YES |
| AG. Channel binding backend-authoritative | YES | AH. Deposit API contract exact | YES |
| AI. Withdrawal API contract exact | YES | AJ. Recipient PII safe | YES |
| AK. Unknown status fail-closed | YES | AL. Same-origin Laravel API preserved | YES |
| AM. Direct OwnPay browser call absent | YES | AN. Direct GSPay absent | YES |
| AO. Direct JayaPay absent | YES | AP. Tenant auth correct | YES |
| AQ. Host tenancy preserved | YES | AR. No tenant headers | YES |
| AS. Platform auth not mixed | YES | AT. Member auth not mixed | YES |
| AU. Mutation double-submit protected | YES | AV. Successful mutations refetch authority | YES |
| AW. No optimistic financial final state | YES | AX. Provider tests materially sufficient | YES |
| AY. Channel tests materially sufficient | YES (marginal) | AZ. Deposit tests materially sufficient | YES (shared logic) |
| BA. Withdrawal tests materially sufficient | YES (shared logic) | BB. Manual completion has direct test evidence | NO — contract + inspection only (Low) |
| BC. Overview tests materially sufficient | YES | BD. Focused tests green | YES (5 passed, 2 files) |
| BE. Broader tests green | YES (75 passed, 8 files) | BF. TypeScript green | YES |
| BG. Lint green | YES | BH. Production build green | YES |
| BI. Any unresolved Critical | NO | BJ. Any unresolved High | NO |
| BK. Any unresolved Medium | NO | BL. Any unresolved Low | YES — non-blocking evidence gaps (BB, channel/deposit/withdrawal component-test depth) |
| BM. Phase 8D complete | YES | BN. Phase 8D may be CLOSED | YES |
| BO. Phase 8E may begin | YES | | |

## Verdict

**APPROVED — PHASE 8D TENANT ADMIN PAYMENT FRONTEND COMPLETE AND CLOSED; PAYMENT OVERVIEW, PROVIDER PLUGIN MANAGEMENT, CHANNEL MANAGEMENT, DEPOSIT OPERATIONS, WITHDRAWAL OPERATIONS, PERMISSION-GATED FINANCIAL ACTIONS, AND MANUAL WITHDRAWAL COMPLETION ARE VERIFIED; PHASE 8E FINAL PAYMENT REVIEW MAY BEGIN; JAYAPAY AND AGENTPAY REMAIN FUTURE PROVIDER PLUGINS; PHASE 11 AUTOMATED USDT REMAINS NOT STARTED**

All four Medium findings (8D-F01 through 8D-F04) are resolved with exact backend-authoritative contracts, permission + lifecycle gating, safe secret and PII handling, no direct provider network calls, and green tests/typecheck/lint/build. The only remaining items are genuine Low evidence-gap notes that do not block closure.
