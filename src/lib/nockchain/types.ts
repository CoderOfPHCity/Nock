export const nockchainTypes = {
    isNote(obj: any): obj is NoteData {
      return obj && typeof obj.assets === 'bigint' && obj.firstName && obj.lastName;
    },
  
    isLock(obj: any): obj is Lock {
      return obj && obj.id && obj.name && obj.spendConditionProtobuf instanceof Uint8Array;
    },
  
    isSpend(obj: any): obj is Spend {
      return obj && obj.inputId && obj.input && Array.isArray(obj.seeds);
    },
  };

  export interface Lock {
    id: string;
    name: string;
    spendConditionProtobuf: Uint8Array;
    expanded?: boolean;
    createdAt: number;
  }
  
  export interface NoteData {
    note: any; // wasm.Note
    assets: bigint;
    firstName: string;
    lastName: string;
  }
  
  export interface SelectedInput {
    lockId: string;
    note: NoteData;
    id: string;
  }
  
  export interface Seed {
    lockId: string;
    amount: bigint;
  }
  
  export interface Spend {
    inputId: string;
    input: SelectedInput;
    fee: bigint;
    seeds: Seed[];
  }
  
  export interface LockPrimitiveConfig {
    id: string;
    type: 'pkh' | 'tim' | 'hax' | 'brn';
    pkh?: {
      m: number;
      addrs: string[];
    };
    hax?: {
      hashes: string[];
    };
    tim?: {
      type: 'csv' | 'cltv';
      value: number;
    };
  }
  
  export interface TransactionState {
    nockchainTx: any | null;
    signedTx: any | null;
    signedTxId: string | null;
    isValid: boolean;
    validationError: string;
    missingUnlocks: any[];
  }
  
  export interface WalletInfo {
    walletPkh: string | null;
    grpcEndpoint: string | null;
    provider: any | null;
    grpcClient: any | null;
    connected: boolean;
  }