import { useState, useCallback } from 'react';
import { SelectedInput, Spend, Seed, TransactionState, Lock }  from '../nockchain/types';
import { TransactionBuilder } from '../nockchain/transaction';
import { validationUtils } from '../utils/validation';
import { formatUtils } from '../utils/format';

export const useTransaction = (wasm: any) => {
  const [transactionState, setTransactionState] = useState<TransactionState>({
    nockchainTx: null,
    signedTx: null,
    signedTxId: null,
    isValid: false,
    validationError: '',
    missingUnlocks: [],
  });
  
  const [spends, setSpends] = useState<Spend[]>([]);
  const [selectedInputs, setSelectedInputs] = useState<SelectedInput[]>([]);
  const [preimages, setPreimages] = useState<Map<string, Uint8Array>>(new Map());
  const [builder, setBuilder] = useState<any>(null);

  const transactionBuilder = wasm ? new TransactionBuilder(wasm) : null;

  const addSpend = useCallback((
    input: SelectedInput,
    fee: bigint,
    seeds: Seed[]
  ) => {
    const newSpend: Spend = {
      inputId: input.id,
      input,
      fee,
      seeds,
    };
    
    if (!validationUtils.isSpendBalanced(newSpend)) {
      throw new Error('Spend is not balanced');
    }
    
    setSpends(prev => [...prev.filter(s => s.inputId !== input.id), newSpend]);
  }, []);

  const removeSpend = useCallback((inputId: string) => {
    setSpends(prev => prev.filter(s => s.inputId !== inputId));
    setSelectedInputs(prev => prev.filter(input => input.id !== inputId));
  }, []);

  const addSeedToSpend = useCallback((inputId: string, seed: Seed) => {
    setSpends(prev => prev.map(spend => {
      if (spend.inputId === inputId) {
        const existingSeed = spend.seeds.find(s => s.lockId === seed.lockId);
        if (existingSeed) {
          return {
            ...spend,
            seeds: spend.seeds.map(s => 
              s.lockId === seed.lockId ? seed : s
            ),
          };
        } else {
          return {
            ...spend,
            seeds: [...spend.seeds, seed],
          };
        }
      }
      return spend;
    }));
  }, []);

  const buildTransaction = useCallback((locks: Lock[]) => {
    if (!transactionBuilder) return;
    
    const state = transactionBuilder.buildTransaction(spends, locks, preimages);
    setTransactionState(state);
    setBuilder(state.nockchainTx ? transactionBuilder : null);
    
    return state;
  }, [transactionBuilder, spends, preimages]);

  const signTransaction = useCallback(async (provider: any) => {
    if (!transactionBuilder || !transactionState.nockchainTx || !builder) {
      return { error: 'Transaction not built' };
    }
    
    const result = await transactionBuilder.signTransaction(
      transactionState.nockchainTx,
      provider,
      builder
    );
    
    if ('signedTx' in result) {
      setTransactionState(prev => ({
        ...prev,
        signedTx: result.signedTx,
        signedTxId: result.signedTxId,
      }));
    }
    
    return result;
  }, [transactionBuilder, transactionState.nockchainTx, builder]);

  const addPreimage = useCallback((hash: string, jamBytes: Uint8Array) => {
    setPreimages(prev => new Map(prev).set(hash, jamBytes));
  }, []);

  const removePreimage = useCallback((hash: string) => {
    setPreimages(prev => {
      const newMap = new Map(prev);
      newMap.delete(hash);
      return newMap;
    });
  }, []);

  const clearTransaction = useCallback(() => {
    setSpends([]);
    setSelectedInputs([]);
    setPreimages(new Map());
    setBuilder(null);
    setTransactionState({
      nockchainTx: null,
      signedTx: null,
      signedTxId: null,
      isValid: false,
      validationError: '',
      missingUnlocks: [],
    });
  }, []);

  return {
    transactionState,
    spends,
    selectedInputs,
    preimages,
    builder,
    addSpend,
    removeSpend,
    addSeedToSpend,
    setSelectedInputs,
    addPreimage,
    removePreimage,
    buildTransaction,
    signTransaction,
    clearTransaction,
  };
};