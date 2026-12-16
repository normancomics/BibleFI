/**
 * Horizen Vela configuration — https://docs.horizen.io
 *
 * Vela is a TEE-based confidential coprocessor: WASM logic runs inside a
 * hardware enclave, state stays encrypted, and results settle on Base through
 * the ProcessorEndpoint contract. Used by BibleFi for private tithing
 * (balances/strategies hidden from front-running and copy-trading).
 *
 * STATUS (per docs "Roadmap"): Base Sepolia is gated/early access (deployment
 * is done by the Vela team); self-service deployment is not yet open. The
 * contract addresses below are therefore NOT hard-coded — supply them via env
 * once Horizen gives you access. Until then the integration runs in PREVIEW
 * mode and never sends a transaction or claims funds moved.
 *
 * Env (all optional):
 *   VITE_VELA_LIVE=true                 enable real requests
 *   VITE_VELA_PROCESSOR_ENDPOINT=0x…    ProcessorEndpoint address
 *   VITE_VELA_TEE_AUTHENTICATOR=0x…     TeeAuthenticator address
 *   VITE_VELA_APPLICATION_ID=<bigint>   deployed WASM application id
 *   VITE_VELA_AUTHORITY_URL=https://…   Authority Service (compliance reports)
 *   VITE_VELA_SUBGRAPH_URL=https://…    Vela subgraph
 *   VITE_VELA_CHAIN_ID=84532|8453       target chain (default Base Sepolia)
 */
import type { Address } from 'viem';

export const VELA_SDK_PACKAGE = '@horizen/vela-common-ts';
export const VELA_PROTOCOL_VERSION = 0;

/** Request types accepted by ProcessorEndpoint.submitRequest (docs: Smart Contracts Reference). */
export const VELA_REQUEST_TYPE = {
  DEPLOYAPP: 0,
  PROCESS: 1,
  DEANONYMIZATION: 2,
  ASSOCIATEKEY: 3,
  TRUSTPROCESS: 4, // trigger contracts only — users cannot submit
} as const;

/** Local docker starter-kit chain (Anvil). Dev only. */
export const VELA_LOCAL_CHAIN_ID = 31337;

function env(key: string): string | undefined {
  try {
    const v = (import.meta.env as Record<string, string | undefined>)?.[key];
    return typeof v === 'string' && v.length ? v : undefined;
  } catch {
    return undefined;
  }
}

const isAddress = (v?: string): v is Address => !!v && /^0x[0-9a-fA-F]{40}$/.test(v);

export interface VelaConfig {
  chainId: number;
  processorEndpoint: Address | null;
  teeAuthenticator: Address | null;
  applicationId: bigint | null;
  authorityUrl: string | null;
  subgraphUrl: string | null;
}

export function getVelaConfig(): VelaConfig {
  const chainId = Number(env('VITE_VELA_CHAIN_ID') ?? 84532);
  const pe = env('VITE_VELA_PROCESSOR_ENDPOINT');
  const tee = env('VITE_VELA_TEE_AUTHENTICATOR');
  const app = env('VITE_VELA_APPLICATION_ID');
  return {
    chainId: Number.isFinite(chainId) ? chainId : 84532,
    processorEndpoint: isAddress(pe) ? pe : null,
    teeAuthenticator: isAddress(tee) ? tee : null,
    applicationId: app && /^\d+$/.test(app) ? BigInt(app) : null,
    authorityUrl: env('VITE_VELA_AUTHORITY_URL') ?? null,
    subgraphUrl: env('VITE_VELA_SUBGRAPH_URL') ?? null,
  };
}

/** Live only when explicitly enabled AND fully configured; otherwise PREVIEW. */
export function isVelaLive(): boolean {
  if (env('VITE_VELA_LIVE') !== 'true') return false;
  const c = getVelaConfig();
  return !!(c.processorEndpoint && c.teeAuthenticator && c.applicationId !== null);
}
