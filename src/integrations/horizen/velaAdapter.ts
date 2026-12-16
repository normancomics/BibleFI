/**
 * Horizen Vela adapter (@horizen/vela-common-ts).
 *
 * Loaded lazily via a non-literal dynamic import so the SDK (P-521/ECDH
 * crypto) never enters the default bundle and the app builds without it.
 *
 * TO GO LIVE
 *   1. `npm install @horizen/vela-common-ts` (ethers v6 is already a dependency)
 *   2. Obtain gated Base Sepolia access from Horizen and set the VITE_VELA_*
 *      env vars documented in src/config/horizen.ts.
 *
 * SAFETY: a txHash/requestId is returned only after the SDK confirms the
 * on-chain submission. Any failure (including SDK not installed or not
 * configured) returns `{ error }` with no hash — never a fabricated success.
 * Payload encoding is defined by the deployed WASM app (e.g. vela-nova), so
 * callers pass already-serialised bytes.
 */
import type { Signer } from '@/lib/ethers-compat';
import { getVelaConfig, isVelaLive, VELA_PROTOCOL_VERSION, VELA_REQUEST_TYPE } from '@/config/horizen';

interface VelaReceipt { requestId: string; transactionReceipt: { hash: string } }
interface VelaTx { hash: string; wait(): Promise<unknown> }
interface VelaClientLike {
  encryptForTee(data: Uint8Array): Promise<Uint8Array>;
  submitRequestAndWaitForRequestId(
    protocolVersion: number, applicationId: bigint, requestType: number, payload: Uint8Array,
    tokenAddress: string, assetAmount: bigint, maxFeeValue: bigint,
  ): Promise<VelaReceipt>;
  approveToken(tokenAddress: string, amount: bigint): Promise<VelaTx>;
  getPendingClaims(tokenAddress: string, payee: string): Promise<bigint>;
  claim(tokenAddress: string, payee: string): Promise<VelaTx>;
}
interface VelaSdkModule {
  VelaClient: new (signer: unknown, useAlternativeSign: boolean, tee: string, endpoint: string) => VelaClientLike;
  ETH_TOKEN: string;
}

// Non-literal specifier keeps tsc/Vite from resolving the optional package.
const VELA_SDK_MODULE = '@horizen/vela-common-ts';

async function open(signer: Signer): Promise<{ sdk: VelaSdkModule; client: VelaClientLike; appId: bigint }> {
  if (!isVelaLive()) throw new Error('Vela is in preview mode (not configured, or VITE_VELA_LIVE is not "true")');
  const cfg = getVelaConfig();
  const sdk = (await import(/* @vite-ignore */ VELA_SDK_MODULE)) as unknown as VelaSdkModule;
  const client = new sdk.VelaClient(signer, false, cfg.teeAuthenticator as string, cfg.processorEndpoint as string);
  return { sdk, client, appId: cfg.applicationId as bigint };
}

const fail = (e: unknown, fallback: string) => ({ error: e instanceof Error ? e.message : fallback });

export interface VelaSubmitArgs {
  signer: Signer;
  payload: Uint8Array;
  /** ERC-20 address, or omit for native ETH. */
  token?: string;
  /** Deposit amount in base units (0n for no deposit). */
  amount?: bigint;
  /** Max fee in wei the request may spend (must be >= minFeePerRequest). */
  maxFeeValue: bigint;
}

export const velaAdapter = {
  /** Submit an encrypted PROCESS request (deposit / private transfer / withdraw, per the app's payload). */
  async submitPrivateRequest(a: VelaSubmitArgs): Promise<{ requestId?: string; txHash?: string; error?: string }> {
    try {
      const { sdk, client, appId } = await open(a.signer);
      const encrypted = await client.encryptForTee(a.payload);
      const r = await client.submitRequestAndWaitForRequestId(
        VELA_PROTOCOL_VERSION, appId, VELA_REQUEST_TYPE.PROCESS, encrypted,
        a.token ?? sdk.ETH_TOKEN, a.amount ?? 0n, a.maxFeeValue,
      );
      return { requestId: r.requestId, txHash: r.transactionReceipt.hash };
    } catch (e) { return fail(e, 'Vela request failed'); }
  },

  /** ERC-20 approval for ProcessorEndpoint (required before the first token deposit). */
  async approve(signer: Signer, token: string, amount: bigint): Promise<{ txHash?: string; error?: string }> {
    try {
      const { client } = await open(signer);
      const tx = await client.approveToken(token, amount);
      await tx.wait();
      return { txHash: tx.hash };
    } catch (e) { return fail(e, 'Vela approval failed'); }
  },

  /** Funds withdrawn from the TEE that are awaiting claim at ProcessorEndpoint. */
  async pendingClaims(signer: Signer, token?: string): Promise<{ amount?: bigint; error?: string }> {
    try {
      const { sdk, client } = await open(signer);
      return { amount: await client.getPendingClaims(token ?? sdk.ETH_TOKEN, await signer.getAddress()) };
    } catch (e) { return fail(e, 'Vela pending-claims read failed'); }
  },

  /** Pull pending withdrawn funds to the wallet (completes a withdrawal). */
  async claim(signer: Signer, token?: string): Promise<{ txHash?: string; error?: string }> {
    try {
      const { sdk, client } = await open(signer);
      const tx = await client.claim(token ?? sdk.ETH_TOKEN, await signer.getAddress());
      await tx.wait();
      return { txHash: tx.hash };
    } catch (e) { return fail(e, 'Vela claim failed'); }
  },
};
