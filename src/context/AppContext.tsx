'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Lock, TransactionState }  from '../lib/nockchain/types';

interface AppContextType {
  // Wallet state
  walletPkh: string | null;
  setWalletPkh: (pkh: string | null) => void;
  
  // Locks state
  locks: Lock[];
  addLock: (lock: Lock) => void;
  removeLock: (lockId: string) => void;
  updateLock: (lockId: string, updates: Partial<Lock>) => void;
  
  // Transaction state
  transactionState: TransactionState;
  updateTransactionState: (state: Partial<TransactionState>) => void;
  
  // UI state
  isConnecting: boolean;
  setIsConnecting: (connecting: boolean) => void;
  
  // Clear all state
  reset: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within AppProvider');
  }
  return context;
};

interface AppProviderProps {
  children: ReactNode;
}

export const AppProvider = ({ children }: AppProviderProps) => {
  const [walletPkh, setWalletPkh] = useState<string | null>(null);
  const [locks, setLocks] = useState<Lock[]>([]);
  const [transactionState, setTransactionState] = useState<TransactionState>({
    nockchainTx: null,
    signedTx: null,
    signedTxId: null,
    isValid: false,
    validationError: '',
  });
  const [isConnecting, setIsConnecting] = useState(false);

  const addLock = (lock: Lock) => {
    setLocks(prev => [...prev, lock]);
  };

  const removeLock = (lockId: string) => {
    setLocks(prev => prev.filter(l => l.id !== lockId));
  };

  const updateLock = (lockId: string, updates: Partial<Lock>) => {
    setLocks(prev =>
      prev.map(l => (l.id === lockId ? { ...l, ...updates } : l))
    );
  };

  const updateTransactionState = (updates: Partial<TransactionState>) => {
    setTransactionState(prev => ({ ...prev, ...updates }));
  };

  const reset = () => {
    setWalletPkh(null);
    setLocks([]);
    setTransactionState({
      nockchainTx: null,
      signedTx: null,
      signedTxId: null,
      isValid: false,
      validationError: '',
    });
    setIsConnecting(false);
  };

  return (
    <AppContext.Provider
      value={{
        walletPkh,
        setWalletPkh,
        locks,
        addLock,
        removeLock,
        updateLock,
        transactionState,
        updateTransactionState,
        isConnecting,
        setIsConnecting,
        reset,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};