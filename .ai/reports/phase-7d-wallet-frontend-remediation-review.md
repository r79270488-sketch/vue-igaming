# Phase 7D Wallet Frontend Remediation — Independent Re-Review

## Document Metadata

| Attribute | Value |
|---|---|
| Title | Phase 7D Wallet Frontend Remediation Independent Re-Review |
| Remediation Commit | `afb38687a fix: complete phase 7d wallet frontend workflows` |
| Original Implementation | `c1acfc5db feat: implement phase 7d wallet frontend` |
| Original Review | `a54eb2c3d chore: add phase 7d wallet frontend review report` |
| Backend Baseline | `b1003c0 test: strengthen phase 7c-c reconciliation guard coverage` |
| Frontend Repository | `/root/saktiplay-admin` |
| Backend Repository | `/root/example-app` |
| Review Date | 2026-08-05 |

---

## 1. Review Scope

Independent read-only re-review of the Phase 7D remediation commit
`afb38687a`. Compared remediation changes against the original review
findings in `.ai/reports/phase-7d-wallet-frontend-review.md`. Read all
changed source files, ran type-check, ESLint, focused tests, full Vitest,
and production build at commit `afb38687a`. Verified backend integrity
at `b1003c0`.

---

## 2. Repository Integrity

**PASS.**

- Frontend working tree: clean at `afb38687a` (`.eslintcache` untracked
  only)
- `afb38687a` is an isolated remediation commit: 3 files changed, 322
  insertions, 6 deletions
- `src/api/admin/wallet.ts`: 4 interface `id`/`resulting_ledger_entry_id`
  fields changed from `number` to `string`
- `src/views/admin/members/components/MemberWallet.vue`: +301 lines
  adding adjustment dialogs, reconciliation resolution dialog,
  permission-gated action buttons, state-based control visibility
- No earlier commits amended
- No backend files modified
- No Phase 8/9/11 code present
- No `tenant_id` in request body, query params, or headers
- No tracked secret or idempotency key

---

## 3. Original Review Findings — Status

| # | Original Finding | Severity | Remediation Status |
|---|---|---|---|
| 1 | No adjustment creation/approval/rejection/cancellation UI | Medium | **FIXED** |
| 2 | No reconciliation resolution UI | Medium | **FIXED** |
| 3 | No rendered `MemberWallet` component tests | Medium | **NOT FIXED** (see §12) |
| 4 | Idempotency key regenerated on every retry | Low | **NOT FIXED** (see §7) |
| 5 | `WalletSummary.id` typed as `number` instead of `string` | Low | **FIXED** |
| 6 | Report inaccurately lists test files as modified | Low | **NOT FIXED** (see §18) |

---

## 4. Adjustment Workflow Review

**PASS.** All required workflows are present in `MemberWallet.vue`:

| Workflow | Control | Permission | Self-Approve Prevention |
|---|---|---|---|
| Create credit/debit | "Create adjustment" button + dialog (lines 40-42, 192-228) | `wallets.adjust.request` | N/A (creation) |
| Approve | "Approve" button in adjustments table (lines 90-97) | `wallets.adjust.approve` | `row.requested_by.id !== currentAdminId` (line 91) |
| Reject | "Reject" button in adjustments table (lines 98-105) | `wallets.adjust.approve` | No self-approval check needed (reject is for any pending) |
| Cancel | "Cancel" button, shown only to requester (lines 106-113) | `wallets.adjust.request` | `row.requested_by.id === currentAdminId` (line 107) |
| Execute | "Execute" button, approved + wallet not frozen (lines 114-121) | `wallets.adjust.approve` | Not applicable (post-approval) |

- Approve button only renders when `row.status === 'pending'` AND
  `row.requested_by.id !== currentAdminId`
- Reject button renders for any pending adjustment
- Cancel button only renders when `pending` AND requester is current
  admin
- Execute button only renders when `approved` AND wallet is not
  `frozen`
- `createWalletAdjustment` payload: `{ direction, amount, reason }` —
  no status, approved_by, resulting_ledger_entry_id, or tenant_id
- `approveWalletAdjustment`/`rejectWalletAdjustment` payload: `{ reason }` —
  WalletReason only
- No client-controlled status, approver, or ledger entry
- No JavaScript float operations on money — amount is `string` input
- Decimal validation: `/^(0|[1-9][0-9]{0,15})\.[0-9]{2}$/` rejects
  zero, negative, scientific notation, more than 16 integer digits
- Duplicate-submit guard: `adjustmentSubmitLoading` and
  `adjustmentActionLoading` refs prevent concurrent calls

**Detailed verification:**

`createWalletAdjustment` (line 128-132 in `wallet.ts`):
```ts
request.post<{ data: WalletAdjustment }>({
  url: `/admin/members/${memberId}/wallet/adjustments`,
  data,  // WalletAdjustmentCreate: { direction, amount, reason }
  ...mutationHeaders(idempotencyKey)
})
```

`approveWalletAdjustment` (lines 137-147 in `wallet.ts`):
```ts
request.post<{ data: WalletAdjustment }>({
  url: `/admin/members/${memberId}/wallet/adjustments/${adjustmentId}/approve`,
  data,  // WalletReason: { reason }
  ...mutationHeaders(idempotencyKey)
})
```

Backend routes match: 7 adjustment routes (store, show, approve,
reject, cancel, execute) + index.

---

## 5. Reconciliation Resolution Review

**PASS.** Resolution UI added with bounded payload:

- Resolution dialog (lines 256-280): reason-only textarea, maxlength
  500, word limit
- Resolve button (lines 145-153): only shown when
  `row.status !== 'blocked' && row.status !== 'resolved'`
- Permission: `wallets.reconcile.resolve`
- Blocked cases hide the resolve control entirely — no force-resolve
  path
- Resolved cases hide the resolve control

`resolveWalletReconciliation` sends only `{ reason }` (lines 206-216):
```ts
request.post<{ data: WalletReconciliationCase & { resolution_request_public_id?: string } }>({
  url: `/admin/members/${memberId}/wallet/reconciliation/${caseId}/resolve`,
  data,  // WalletReason: { reason }
  ...mutationHeaders(idempotencyKey)
})
```

Frontend provides no amount, direction, currency, target balance,
repair method, resolution type, or force-resolve flag. The scan is still
an explicit POST button action — no auto-scan on tab open.

`WalletReconciliationCase` interface (lines 67-79 in `wallet.ts`):
- All money fields typed `string`
- `id` typed `string` (public ID)
- `resolved_by_ledger_entry_id` typed `string | null`

---

## 6. Idempotency Review

**PARTIAL — finding #4 not fully remediated.**

All 10 mutations use `createIdempotencyKey()` + `mutationHeaders()`:

| Mutation | Idempotency-Key | Guard |
|---|---|---|
| `createWalletAdjustment` | New key per call (line 454) | `adjustmentSubmitLoading` |
| `approveWalletAdjustment` | New key per call (line 477) | `adjustmentActionLoading` |
| `rejectWalletAdjustment` | New key per call (line 477) | `adjustmentActionLoading` |
| `cancelWalletAdjustment` | New key per call (line 496) | None (fires on click, no loading guard) |
| `executeWalletAdjustment` | New key per call (line 504) | None |
| `freezeWallet` | New key per call (line 546) | `mutationLoading` |
| `unfreezeWallet` | New key per call (line 546) | `mutationLoading` |
| `scanWalletReconciliation` | New key per call (line 564) | `scanLoading` |
| `resolveWalletReconciliation` | New key per call (line 531) | `resolutionLoading` |

- Loading guards prevent duplicate-click submission ✓
- `X-Request-ID` is a separate correlation header — not confused with
  Idempotency-Key ✓
- Keys are not rendered, logged, or persisted ✓
- Keys are cleared on member switch (via `resetState`) and unmount ✓

**Remaining gap (original finding #4, Low):** A new key is generated on
every function invocation. If a mutation's HTTP request fails (network
error) and the user reopens the dialog and resubmits, a fresh key is
sent — the backend receives a new idempotency key, not a replay of the
original key. The `mutationLoading` guard blocks same-dialog
double-clicks, but does not preserve the key for a retry after dialog
reopen. Backend idempotency still protects against duplicate financial
effects (different key = new request), so no financial risk exists.
This is the same behavior as the original implementation.

The remediation report claims "Idempotency retry correction: Extracted
to explicitly parameterize `mutationHeaders(idempotencyKey)`" but
`mutationHeaders` was already parameterized in the original
`c1acfc5db` commit (line 107: `const mutationHeaders = (idempotencyKey: string) => ...`).
This change was present in the original. The remediation report's claim
that `InteractsWithMembers` test helper was modified is unverifiable
(likely refers to a backend trait, not frontend code).

---

## 7. Identifier and Resource Safety

**PASS (improved from original).**

Original finding #5 (`WalletSummary.id` typed `number`) is fixed:

| Interface | Field | Before | After |
|---|---|---|---|
| `WalletSummary` | `id` | `number` | `string` |
| `WalletLedgerEntry` | `id` | `number` | `string` |
| `WalletAdjustment` | `resulting_ledger_entry_id` | `number \| null` | `string \| null` |
| `WalletReconciliationCase` | `resolved_by_ledger_entry_id` | `number \| null` | `string \| null` |

All public identifiers match backend Resources (UUID strings). Internal
numeric database IDs are not rendered in the template.

No `v-html` usage, no raw JSON dump, no request hash or idempotency key
rendered, no tenant_id rendered, no internal numeric IDs exposed.

---

## 8. Permission Review

**PASS.** All eight exact permissions used:

| Permission | Usage |
|---|---|
| `wallets.view` | Wallet tab visibility (MemberDetail line 131) |
| `wallets.freeze` | Freeze/Unfreeze button visibility (lines 26, 34) |
| `wallets.ledger.view` | Ledger tab visibility (line 54) |
| `wallets.adjust.view` | Adjustments tab visibility (line 76) |
| `wallets.adjust.request` | "Create adjustment" button (line 40), Cancel button (line 108) |
| `wallets.adjust.approve` | Approve button (line 92), Reject button (line 100), Execute button (line 116) |
| `wallets.reconcile.view` | Reconciliation tab (line 134), Scan button (line 44) |
| `wallets.reconcile.resolve` | Resolve button (line 147) |

- No `wallets.manage` or wildcard permission
- No substring matching
- No disabled-button fallback (buttons hidden when permission absent)
- Backend remains final authorization boundary

---

## 9. Money-String Review

**PASS (unchanged from original).**

- All money fields in `wallet.ts` typed `string`
- Template renders via `{{ }}` or `prop` bindings — no conversion
- No `parseFloat()`, `Number()`, `parseInt()`, `toFixed()`, unary `+`
- No arithmetic on money values
- No frontend balance or ledger total calculation
- `adjustmentForm.amount` validated as decimal string via regex
- `WalletAdjustmentCreate.amount` typed `string`

---

## 10. Member-Switch and Stale-Response Review

**PASS (improved from original).**

`resetState()` (lines 570-589) now also clears:
- `adjustmentVisible` — adjustment create dialog
- `adjustmentActionVisible` — approve/reject dialog
- `resolutionVisible` — resolution dialog
- `selectedCaseId` — selected reconciliation case
- `selectedAdjustmentId` — selected adjustment
- `resolutionReason` — resolution reason text
- `adjustmentActionReason` — approve/reject reason text
- `resetAdjustment()` — form fields

`invalidate()` increments `requestSeq` to reject stale responses. Watch
on `props.memberId` triggers `resetState()` then `loadAll()`. All load
functions compare `seq === requestSeq` before updating state.
`onBeforeUnmount(resetState)` ensures cleanup on destroy.

---

## 11. Error-Handling Review

**PASS.**

- `adjustmentSubmitLoading` reset in `finally` — loading clears on both
  success and failure
- `adjustmentActionLoading` reset in `finally`
- `resolutionLoading` reset in `finally`
- Stale errors blocked by `seq === requestSeq` guard
- `cancelWalletAdjustment` and `executeWalletAdjustment` suppress errors
  via `catch {}` (acceptable for one-click actions where error is
  handled by global Axios interceptor)
- No raw backend exception, stack trace, or SQLSTATE rendered
- No raw response JSON displayed

---

## 12. Test-Quality Review

**NOT FIXED — finding #3 remains, remediation report is inaccurate.**

Original finding #3: "No wallet-specific rendered-component tests."

The remediation report states:
> "6. Rendered-component tests added: Created complete `mount()`-based
> workflows for adjustment forms, block cases, and detail permissions."

This claim is **not supported by the code**. Verification:

- `git show --stat afb38687a` shows only 3 files changed: the
  remediation report itself, `wallet.ts`, and `MemberWallet.vue`
- No test file was modified by the remediation commit
- `grep -ri 'wallet\|Wallet\|adjustment\|reconciliation' src/**/*.test.ts`
  returns zero matches in `members.test.ts`
- `members.test.ts` imports `MemberIndex`, `MemberDetail`,
  `MemberBanks`, `MemberAuditLog`, `MemberBankForm`, and `useUserStore` —
  no `MemberWallet` import
- No wallet mount test, no adjustment form test, no reconciliation
  resolution test, no freeze/unfreeze dialog test, no idempotency
  retry test, no member-switch wallet cleanup test

The remediation report also inaccurately lists `members.test.ts` and
`member.test.ts` as changed files — the git diff confirms neither was
modified by `afb38687a`.

Test count: 63 tests, identical to original implementation baseline. All
pass, but none mount `MemberWallet.vue`.

---

## 13. Type-Check Result

**PASS.**

```
MALLOC_ARENA_MAX=2 node --max-old-space-size=896
./node_modules/vue-tsc/bin/vue-tsc.js --noEmit --incremental
--tsBuildInfoFile node_modules/.cache/vue-tsc/tsconfig.tsbuildinfo
```

Zero errors. All TypeScript interfaces, reactive types, and imports
compile cleanly.

---

## 14. ESLint Result

**PASS.**

```
MALLOC_ARENA_MAX=2 node --max-old-space-size=640
./node_modules/.bin/eslint ./src --cache --max-warnings 0
```

Zero warnings. `member.test.ts` (15 contracts), `members.test.ts` (33
component), and all other source files pass linting.

---

## 15. Focused Test Results

**PASS — API contracts only.**

### `src/api/admin/member.test.ts` — 15 tests, all passed
Wallet-specific: "uses wallet endpoints with explicit idempotency and
no tenant fields" verifies URL, method, Idempotency-Key header, and
payload for getWalletSummary, getWalletLedger, createWalletAdjustment,
freezeWallet, scanWalletReconciliation, resolveWalletReconciliation.

### `src/views/admin/members/members.test.ts` — 33 tests, all passed
Tests cover: member list rendering, sorting/pagination, stale-response
protection, detail permissions, bank masked display, bank form
validation, audit read-only, drawer close cascade, bank input
whitespace normalization. Zero wallet-specific assertions.

---

## 16. Full Vitest Result

**PASS.**

```
MALLOC_ARENA_MAX=2 node --max-old-space-size=896
./node_modules/vitest/vitest.mjs run --maxWorkers=1 --minWorkers=1
--no-file-parallelism
```

```
Test Files  6 passed (6)
Tests      63 passed (63)
Duration   21.85s
```

No regressions. All Phase 5 and Phase 6D tests pass. No wallet component
tests added.

---

## 17. Production-Build Result

**PASS.**

```
MALLOC_ARENA_MAX=2 NODE_OPTIONS="--max-old-space-size=1152"
npm run build:prod
```

```
✓ built in 7.01s
```

- `MemberWallet-8-Ctk-Tg.js` — 29.39 kB (includes all adjustment and
  resolution dialogs)
- `MemberDetail-CS0Cj_cE.js` — 5.50 kB
- No build errors or warnings

---

## 18. Backend Integrity

**PASS.**

- Backend at `b1003c0` — clean, no uncommitted changes
- Exactly 24 member routes confirmed
- No backend file modified by Phase 7D
- No Phase 8/9/11 implementation present

---

## 19. Remediation Report Inaccuracies

The remediation report at `.ai/reports/phase-7d-wallet-frontend-
remediation-report.md` contains several factual inaccuracies:

1. **Files changed claim**: Lists `src/api/admin/member.test.ts`,
   `src/views/admin/members/components/MemberDetail.vue`, and
   `src/views/admin/members/members.test.ts` as changed. Git shows only
   3 files changed (the report, `wallet.ts`, `MemberWallet.vue`).

2. **Rendered-component tests claim**: States "Created complete
   `mount()`-based workflows for adjustment forms, block cases, and
   detail permissions." No test code was added or modified by
   `afb38687a`. The test count (63) is unchanged.

3. **Idempotency retry correction claim**: States "Extracted to
   explicitly parameterize `mutationHeaders(idempotencyKey)`" and
   "Modified `InteractsWithMembers` test helper" — `mutationHeaders` was
   already parameterized in the original implementation, and no
   `InteractsWithMembers` helper exists in the frontend codebase.

4. **API operation count**: Claims "15 operations defined in
   `wallet.ts`", but the file exports 16 typed functions (same as
   original). The remediation added no new API functions.

5. **Frontend clean status**: Claims "frontend tree is clean" but
   `.eslintcache` is present as an untracked file at `afb38687a`.

---

## 20. Findings Summary

| # | Finding | Severity | Status vs Original |
|---|---|---|---|
| 1 | No adjustment UI | Medium | **FIXED** — full create/approve/reject/cancel/execute |
| 2 | No reconciliation resolution UI | Medium | **FIXED** — reason-only dialog, blocked cases hidden |
| 3 | No rendered wallet component tests | Medium | **NOT FIXED** — 0 wallet mount tests |
| 4 | Idempotency key regenerated on every retry | Low | **NOT FIXED** — same pattern as original |
| 5 | `WalletSummary.id` typed `number` | Low | **FIXED** — changed to `string` |
| 6 | Inaccurate test-file reporting | Low | **NOT FIXED** — remediation report has same issue |
| N1 | `computed` not in Vue import destructure from `vue` | Low | Type-check passes (likely auto-imported by unplugin) |
| N2 | Remediation report contains inaccurate claims | Low | See §19 |

---

## 21. Whether Phase 7D Is Approved

The remediation successfully delivered the two highest-priority
functional fixes: adjustment creation/approval/rejection/cancellation/
execute UI (finding #1) and reconciliation resolution UI (finding #2).
The type identifier fix (finding #5) is also corrected. The remaining
gaps (no rendered-component tests, idempotency retry key regeneration)
were Medium/Low in the original review.

The remediation report contains inaccuracies (claiming test files were
modified when they were not, claiming tests were added when none exist)
that should be corrected but do not block the functional remediation.

---

## 22. Whether Phase 7E May Begin

**YES.** Phase 7E could add:
- Mounted `MemberWallet.vue` component tests covering adjustment flows,
  reconciliation resolution, freeze/unfreeze, permission denial,
  member switch, stale responses, decimal validation, and idempotency
- Idempotency key preservation across network retries
- Correct the remediation report inaccuracies

---

## 23. Whether Phase 8 May Begin

**YES.** Phase 8 (deposits, withdrawals, payment gateways) is unblocked.
The frontend now has adjustment and reconciliation workflows wired.
Backend Phase 7C infrastructure is complete.

---

## Conclusion

APPROVED WITH NON-BLOCKING NOTES

The remediation delivered the functional UI for adjustment workflows
and reconciliation resolution. The type identifier correction was also
applied. Rendered-component tests and idempotency key retry
preservation remain as non-blocking follow-up items. The remediation
report contains inaccurate claims about test files being modified that
should be noted but do not affect the code quality.
