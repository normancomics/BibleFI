# Horizen Vela integration

Source: https://docs.horizen.io (Vela, a TEE confidential coprocessor settling on Base).

## What is integrated
| Vela capability | BibleFi use | Where |
|---|---|---|
| `@horizen/vela-common-ts` `VelaClient` | Private tithe / strategy requests (PROCESS) | `src/integrations/horizen/velaAdapter.ts` |
| ERC-20 allowlist + `approveToken` | Approve before first token deposit | `velaAdapter.approve` |
| Withdraw → pending claims → `claim()` | Complete private withdrawals | `velaAdapter.pendingClaims` / `claim` |
| Request types, env-driven addresses | Config & preview/live gate | `src/config/horizen.ts` |

## Not integrable yet (per docs Roadmap)
- Self-service deployment: Base Sepolia is gated; the Vela team deploys. Contract addresses are therefore supplied via `VITE_VELA_*` env vars, not hard-coded.
- Writing your own WASM app (TinyGo), trigger contracts, DEANONYMIZATION (auditor-only) and `submitRequestFor` meta-transactions (needs a facilitator service) are backend/contract work outside the frontend.
- ZEN/tZEN token addresses: the docs "Token Addresses" page was not available; add them to `TOKENS_BY_CHAIN` in `useWalletAssets.ts` once verified.

## Go live
1. `npm install @horizen/vela-common-ts`
2. Set `VITE_VELA_LIVE=true`, `VITE_VELA_PROCESSOR_ENDPOINT`, `VITE_VELA_TEE_AUTHENTICATOR`, `VITE_VELA_APPLICATION_ID`.
3. Local dev: run `vela-starterkit` (`docker compose up`, chain id 31337).

Until configured the adapter returns `{ error }` and never reports a transaction that did not happen.
