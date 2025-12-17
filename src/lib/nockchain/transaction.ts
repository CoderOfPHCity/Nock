import { Spend, Lock, TransactionState }  from '../nockchain/types';
import { validationUtils } from '../utils/validation';

export class TransactionBuilder {
  constructor(private wasm: any) {}

  /**
   * Build transaction from spends
   */
  buildTransaction(
    spends: Spend[],
    locks: Lock[],
    preimages: Map<string, Uint8Array>
  ): TransactionState {
    const state: TransactionState = {
      nockchainTx: null,
      signedTx: null,
      signedTxId: null,
      isValid: false,
      validationError: '',
      missingUnlocks: [],
    };

    // Validate all spends are balanced
    const unbalanced = spends.find(s => !validationUtils.isSpendBalanced(s));
    if (unbalanced) {
      state.validationError = 'All spends must be balanced';
      return state;
    }

    try {
      const feePerWord = BigInt(32768); // 0.5 NOCK per word
      const builder = new this.wasm.TxBuilder(feePerWord);

      for (const spend of spends) {
        const lock = locks.find(l => l.id === spend.input.lockId);
        if (!lock) {
          state.validationError = `Lock not found: ${spend.input.lockId}`;
          return state;
        }

        this.addSpendToBuilder(builder, spend, lock, locks);
      }

      // Apply preimages
      for (const [_, jam] of preimages) {
        try {
          builder.addPreimage(jam);
        } catch (e) {
          console.warn('Failed to apply preimage:', e);
        }
      }

      // Get missing unlocks before building
      state.missingUnlocks = this.getMissingUnlocks(builder);

      // Try to validate and build
      try {
        builder.validate();
        state.nockchainTx = builder.build();
        state.isValid = true;
      } catch (error) {
        state.validationError = error instanceof Error 
          ? error.message 
          : String(error);
      }

      return state;
    } catch (error) {
      state.validationError = error instanceof Error 
        ? error.message 
        : String(error);
      return state;
    }
  }

  private addSpendToBuilder(
    builder: any,
    spend: Spend,
    lock: Lock,
    allLocks: Lock[]
  ): void {
    // Determine refund lock
    const refundLockProtobuf = spend.seeds.length > 0
      ? allLocks.find(l => l.id === spend.seeds[0].lockId)?.spendConditionProtobuf
      : lock.spendConditionProtobuf;

    // Create fresh WASM instances
    const noteClone = this.wasm.Note.fromProtobuf(
      spend.input.note.note.toProtobuf()
    );
    const spendConditionClone = this.wasm.SpendCondition.fromProtobuf(
      lock.spendConditionProtobuf
    );
    const refundLockClone = refundLockProtobuf
      ? this.wasm.SpendCondition.fromProtobuf(refundLockProtobuf)
      : null;

    const spendBuilder = new this.wasm.SpendBuilder(
      noteClone,
      spendConditionClone,
      refundLockClone
    );

    // Add seeds
    for (const seed of spend.seeds) {
      const seedLock = allLocks.find(l => l.id === seed.lockId);
      if (seedLock) {
        const seedSpendCondition = this.wasm.SpendCondition.fromProtobuf(
          seedLock.spendConditionProtobuf
        );
        const seedObj = new this.wasm.Seed(
          null,
          this.wasm.LockRoot.fromSpendCondition(seedSpendCondition),
          seed.amount,
          this.wasm.NoteData.empty(),
          spend.input.note.note.hash()
        );
        spendBuilder.seed(seedObj);
      }
    }

    if (spend.fee > 0) {
      spendBuilder.fee(spend.fee);
    }

    spendBuilder.computeRefund(false);
    builder.spend(spendBuilder);
  }

  /**
   * Get missing unlocks for transaction
   */
  getMissingUnlocks(builder: any): any[] {
    const spends = builder.allSpends();
    const allMissing: any[] = [];
    const seen = new Set<string>();

    for (const spend of spends) {
      const missing = spend.missingUnlocks();
      for (const unlock of missing) {
        const key = JSON.stringify(unlock);
        if (!seen.has(key)) {
          seen.add(key);
          allMissing.push(unlock);
        }
      }
      spend.free();
    }

    return allMissing;
  }

  /**
   * Sign transaction using wallet provider
   */
  async signTransaction(
    transaction: any,
    provider: any,
    builder: any
  ): Promise<{ signedTx: any; signedTxId: string } | { error: string }> {
    try {
      const txNotes = builder.allNotes();
      
      const signedTxProtobuf = await provider.signRawTx({
        rawTx: transaction.toRawTx(),
        notes: txNotes.notes,
        spendConditions: txNotes.spendConditions,
      });

      const signedRawTx = this.wasm.RawTx.fromProtobuf(signedTxProtobuf);
      const signedTx = signedRawTx.toNockchainTx();
      
      return {
        signedTx,
        signedTxId: signedTx.id.value,
      };
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }

  /**
   * Check if transaction needs our signature
   */
  needsOurSignature(missingUnlocks: any[], walletPkh: string): boolean {
    return missingUnlocks.some(unlock => {
      if (unlock.Pkh) {
        const sigOf = Array.from(unlock.Pkh.sig_of || []) as string[];
        return sigOf.includes(walletPkh);
      }
      return false;
    });
  }
}