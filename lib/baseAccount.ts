// Utility helpers that wrap the Base Account SDK following the October 2025 docs.
// Keeping the integration isolated simplifies replacing the mocked calls with
// production-grade implementations that hit the Base network.

const NETWORK = process.env.NEXT_PUBLIC_BASE_NETWORK ?? "base-sepolia";
const AUTO_SPEND_AMOUNT = "0.0001";

export type EvolvatarSession = {
  address: string;
  subAccountAddress: string;
  allowance: number;
  balance: number;
};

let cachedSession: EvolvatarSession | null = null;

// Lazily load the SDK only when we actually need to talk to the wallet.
async function loadSdk() {
  const sdk = await import("@base-org/base-account-sdk");
  return sdk;
}

function getClientConstructor(sdk: any) {
  if (sdk.BaseAccountClient) return sdk.BaseAccountClient;
  if (sdk.default?.BaseAccountClient) return sdk.default.BaseAccountClient;
  if (typeof sdk.default === "function") return sdk.default;
  throw new Error("BaseAccountClient constructor not found");
}

function getParseEther(sdk: any) {
  if (typeof sdk.parseEther === "function") return sdk.parseEther;
  if (typeof sdk.default?.parseEther === "function") return sdk.default.parseEther;
  return (value: string) => value;
}

function toNumberAmount(value: string | number): number {
  if (typeof value === "number") return value;
  return parseFloat(value);
}

export async function connectAndPrepareSubAccount(allowanceEth = 0.01): Promise<EvolvatarSession> {
  const sdk = await loadSdk();
  const BaseAccountClient = getClientConstructor(sdk);
  const parseEther = getParseEther(sdk);
  // The October 2025 docs describe constructing a BaseAccountClient that wires in the
  // user's EOA and exposes helpers for managing sub-accounts.
  const client = new BaseAccountClient({ network: NETWORK });

  const wallet = await client.connect();
  const baseAccount = await client.baseAccount();

  const existing = await client.listSubAccounts?.();
  const subAccount = existing?.find((item: { label?: string }) => item.label === "Evolvatar")
    ?? (await client.createSubAccount({
      label: "Evolvatar",
      allowance: parseEther(allowanceEth.toString()),
      spender: baseAccount.address,
    }));

  // Request the auto-spend session so future transactions can be dispatched without extra popups.
  await client.authorizeAutoSpend({
    subAccountAddress: subAccount.address,
    allowance: parseEther(allowanceEth.toString()),
  });

  const balance = await client.getBalance(subAccount.address);
  cachedSession = {
    address: wallet.address,
    subAccountAddress: subAccount.address,
    allowance: toNumberAmount(allowanceEth),
    balance: toNumberAmount(balance?.eth ?? balance ?? allowanceEth),
  };

  return cachedSession;
}

export function getCachedSession() {
  return cachedSession;
}

export async function autoSpendEvolution(): Promise<EvolvatarSession | null> {
  if (!cachedSession) {
    return null;
  }
  const sdk = await loadSdk();
  const BaseAccountClient = getClientConstructor(sdk);
  const parseEther = getParseEther(sdk);
  const client = new BaseAccountClient({ network: NETWORK });
  await client.autoSpend({
    subAccountAddress: cachedSession.subAccountAddress,
    amount: parseEther(AUTO_SPEND_AMOUNT),
    to: cachedSession.subAccountAddress,
    data: "0x",
  });

  const balance = await client.getBalance(cachedSession.subAccountAddress);
  cachedSession = {
    ...cachedSession,
    balance: toNumberAmount(balance?.eth ?? balance ?? cachedSession.balance),
  };

  return cachedSession;
}
