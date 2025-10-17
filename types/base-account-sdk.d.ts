declare module "@base-org/base-account-sdk" {
  export interface BaseAccountClientOptions {
    network?: string;
  }

  export interface ConnectResult {
    address: string;
  }

  export interface BaseAccount {
    address: string;
  }

  export interface SubAccount {
    address: string;
    label?: string;
  }

  export interface CreateSubAccountParams {
    label: string;
    allowance: unknown;
    spender: string;
  }

  export interface AuthorizeAutoSpendParams {
    subAccountAddress: string;
    allowance: unknown;
  }

  export interface AutoSpendParams {
    subAccountAddress: string;
    amount: unknown;
    to: string;
    data?: string;
  }

  export class BaseAccountClient {
    constructor(options?: BaseAccountClientOptions);
    connect(): Promise<ConnectResult>;
    baseAccount(): Promise<BaseAccount>;
    createSubAccount(params: CreateSubAccountParams): Promise<SubAccount>;
    listSubAccounts?(): Promise<SubAccount[]>;
    authorizeAutoSpend(params: AuthorizeAutoSpendParams): Promise<void>;
    autoSpend(params: AutoSpendParams): Promise<void>;
    getBalance(address: string): Promise<{ eth: string } | string>;
  }

  export function parseEther(value: string): string;
}
