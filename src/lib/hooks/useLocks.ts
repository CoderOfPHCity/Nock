import { useState, useCallback, useEffect } from 'react';
import { Lock, LockPrimitiveConfig }  from '../nockchain/types';
import { LockService } from '../nockchain/lock';

export const useLocks = (wasm: any, walletPkh?: string) => {
  const [locks, setLocks] = useState<Lock[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const lockService = wasm ? new LockService(wasm) : null;

  const fetchLocks = useCallback(async () => {
    if (!lockService || !walletPkh) return;
    
    setIsLoading(true);
    try {
      // Load from localStorage
      const savedLocks = localStorage.getItem('nockchain-locks');
      if (savedLocks) {
        const parsedLocks = lockService.importLocks(savedLocks);
        setLocks(parsedLocks);
      } else {
        // Create default locks
        const defaultLocks = lockService.createDefaultLocks(walletPkh);
        setLocks(defaultLocks);
        localStorage.setItem('nockchain-locks', lockService.exportLocks(defaultLocks));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load locks');
    } finally {
      setIsLoading(false);
    }
  }, [lockService, walletPkh]);

  const createLock = useCallback(async (
    name: string,
    primitives: LockPrimitiveConfig[]
  ): Promise<Lock | { error: string }> => {
    if (!lockService) return { error: 'Lock service not initialized' };
    
    try {
      const result = lockService.createLock(name, primitives);
      if ('error' in result) return result;
      
      const updatedLocks = [...locks, result];
      setLocks(updatedLocks);
      localStorage.setItem('nockchain-locks', lockService.exportLocks(updatedLocks));
      
      return result;
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Unknown error' };
    }
  }, [lockService, locks]);

  const deleteLock = useCallback((lockId: string) => {
    const updatedLocks = locks.filter(lock => lock.id !== lockId);
    setLocks(updatedLocks);
    if (lockService) {
      localStorage.setItem('nockchain-locks', lockService.exportLocks(updatedLocks));
    }
  }, [locks, lockService]);

  const toggleLockExpansion = useCallback((lockId: string) => {
    setLocks(prev => prev.map(lock => 
      lock.id === lockId 
        ? { ...lock, expanded: !lock.expanded }
        : lock
    ));
  }, []);

  const exportLocks = useCallback(() => {
    if (!lockService) return '';
    return lockService.exportLocks(locks);
  }, [locks, lockService]);

  const importLocks = useCallback((data: string) => {
    if (!lockService) return;
    try {
      const importedLocks = lockService.importLocks(data);
      setLocks(importedLocks);
      localStorage.setItem('nockchain-locks', data);
    } catch (error) {
      console.error('Failed to import locks:', error);
    }
  }, [lockService]);

  useEffect(() => {
    fetchLocks();
  }, [fetchLocks]);

  return {
    locks,
    isLoading,
    error,
    createLock,
    deleteLock,
    toggleLockExpansion,
    exportLocks,
    importLocks,
    refetch: fetchLocks,
  };
};