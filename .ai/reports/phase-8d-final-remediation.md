# Phase 8D Final Remediation

## Scope

- Remediation starting HEAD: `95cb2a1fb4f7d9c8d84ffaf3ac50a04fd2d4d61e`
- Final Phase 8D implementation ancestor: `1743bb46e8aa64d7b97e1ff5557ec23e0c46f940`
- Backend modified: NO

## 8D-F01

Root cause was deriving active/configured channel cards from the first paginated page. The Overview now retains that page only as a preview and displays `Payment Channels` from the channel response `meta.total`. It does not infer active or configured tenant-wide counts. The Overview test returns ten page rows with `meta.total: 37`, verifies 37 is rendered, and verifies the old page-derived labels are absent.

Final Overview metrics are complete provider catalog count, enabled provider catalog count, authoritative total channels, authoritative deposit records, and authoritative withdrawal records. Deposit and withdrawal totals use their respective `meta.total` values.

## 8D-F02

Status and reference/search controls were removed from Deposits and Withdrawals. `PaymentPageQuery` now exposes only supported pagination inputs, and list requests send only `page` and `per_page`. API tests verify no `status`, `search`, or `reference` parameters are sent. Pagination, refresh, detail navigation, and page totals remain available.

## 8D-F03 action matrix

| UI action | Backend route | Backend permission | Frontend gate | Valid state |
|---|---|---|---|---|
| Deposit review | `POST /admin/deposits/{id}/review` | `deposits.review` | `hasPermission(['deposits.review'])` | `under_review` |
| Deposit approve | `POST /admin/deposits/{id}/approve` | `deposits.approve` | `hasPermission(['deposits.approve'])` | `awaiting_payment`, `under_review` |
| Deposit reject | `POST /admin/deposits/{id}/reject` | `deposits.review` | `hasPermission(['deposits.review'])` | `under_review` |
| Deposit cancel | `POST /admin/deposits/{id}/cancel` | `deposits.review` | `hasPermission(['deposits.review'])` | `awaiting_payment` |
| Withdrawal review | `POST /admin/withdrawals/{id}/review` | `withdrawals.review` | `hasPermission(['withdrawals.review'])` | `under_review` |
| Withdrawal approve | `POST /admin/withdrawals/{id}/approve` | `withdrawals.approve` | `hasPermission(['withdrawals.approve'])` | `under_review` |
| Withdrawal reject | `POST /admin/withdrawals/{id}/reject` | `withdrawals.review` | `hasPermission(['withdrawals.review'])` | `under_review` |
| Withdrawal cancel | `POST /admin/withdrawals/{id}/cancel` | `withdrawals.review` | `hasPermission(['withdrawals.review'])` | `under_review`, `approved` |
| Withdrawal manual completion | `POST /admin/withdrawals/{id}/manual-completion` | `withdrawals.complete_manual` | `hasPermission(['withdrawals.complete_manual'])` | `approved` |

All actions use the exact endpoint, an idempotency key, explicit confirmation, pending-action locking, detail refetch, and list refetch only after success. Manual completion uses a strong confirmation and sends only the backend-required `evidence` object; it never accepts replacement recipient, account number, bank code, amount, wallet, ledger, or provider-order fields. It is only offered in withdrawal detail and clearly labeled `Manual Completion`.

## 8D-F04 permission mapping

| UI action | Backend route | Backend permission | Frontend gate |
|---|---|---|---|
| Provider catalog view | `GET /admin/payments/providers` | `payments.channels.view` | route permission |
| OwnPay configure/credential rotation | `PUT /admin/payments/channels/{id}/credentials` | `payments.channels.credentials.manage` | `v-hasPermi` |
| Channel enable/disable | `POST /admin/payments/channels/{id}/enable|disable` | `payments.channels.manage` | `v-hasPermi` |
| Deposit mutations | deposit action routes | `deposits.review` or `deposits.approve` | `hasPermission` plus lifecycle state |
| Withdrawal mutations | withdrawal action routes | `withdrawals.review`, `withdrawals.approve`, or `withdrawals.complete_manual` | `hasPermission` plus lifecycle state |

View-only users can load pages and records but do not receive provider configuration, channel mutation, deposit mutation, or withdrawal mutation controls. Backend authorization remains final.

## Component and Overview evidence

- Provider page continues to render backend metadata, installation/configuration/enabled state, capabilities, and supported channels. Credential inputs are password fields, never populated from provider responses, and cleared on close/success. The configure control is permission-gated and the successful mutation refetches the provider catalog.
- Channel page renders backend provider-associated channel fields and state, has confirmation, idempotency, pending locking, refetch, and a permission-gated enable/disable control. No arbitrary provider input exists.
- Deposit and withdrawal pages retain list/detail/refetch/error-safe behavior and now expose all backend-supported actions with state and permission gates. Withdrawals display only masked recipient data and manual completion has no recipient mutation fields.
- Overview tests cover provider summary, channel preview, authoritative `meta.total`, recent deposit and withdrawal rows, View All links, direct-provider-call absence, and the non-authoritative page-count regression.
- API/component runtime preserves write-only API key and webhook secret handling, no base URL field, no secret storage/logging, masked payout PII, same-origin API, Tenant Admin auth, host tenancy, and no tenant headers.

## Verification

- Focused payment tests: **5 passed across 2 files**, one worker.
- Broader frontend tests: **74 passed across 8 files**, one worker.
- TypeScript: **PASS** (`NODE_OPTIONS=--max-old-space-size=896 npm run type-check`)
- Lint: **PASS** (`NODE_OPTIONS=--max-old-space-size=640 npm run lint`)
- Production build: **PASS** (`NODE_OPTIONS=--max-old-space-size=1152 npm run build`)
- Secret/security search: no `OWNPAY_API_KEY`, provider authorization header, provider host, tenant headers, unsafe console logging, or full account number added.
- Direct OwnPay: NO
- Direct GSPay: NO
- Direct JayaPay: NO
- Recipient PII: PASS; only backend `masked_account` is rendered.
- Tenant Admin auth: PASS
- Host tenancy: PASS
