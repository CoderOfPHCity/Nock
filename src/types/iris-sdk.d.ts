declare module '@nockbox/iris-sdk' {
    export const wasm: any;
    export class NockchainProvider {
      constructor();
      connect(): Promise<{ pkh: string; grpcEndpoint: string }>;
      signRawTx(params: any): Promise<Uint8Array>;
    }
  }