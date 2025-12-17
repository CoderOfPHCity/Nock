import { useState, useEffect } from 'react';
import { WalletInfo }  from '../nockchain/types';

export const useWallet = () => {
  const [walletInfo, setWalletInfo] = useState<WalletInfo>({
    walletPkh: null,
    grpcEndpoint: null,
    provider: null,
    grpcClient: null,
    connected: false,
  });
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string>('');

  const connect = async (wasm: any) => {
    if (!wasm) {
      setError('WASM not loaded');
      return;
    }

    setIsConnecting(true);
    setError('');

    try {
      // Simulate connection (replace with actual wallet connection)
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const mockPkh = 'pkh_' + Math.random().toString(36).substring(2) + '_' + 
        Math.random().toString(36).substring(2);
      const mockEndpoint = 'grpc.testnet.nockchain.io:443';
      
      const provider = new wasm.NockchainProvider();
      const grpcClient = new wasm.GrpcClient(mockEndpoint);
      
      setWalletInfo({
        walletPkh: mockPkh,
        grpcEndpoint: mockEndpoint,
        provider,
        grpcClient,
        connected: true,
      });

      localStorage.setItem('wallet-pkh', mockPkh);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect wallet');
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnect = () => {
    setWalletInfo({
      walletPkh: null,
      grpcEndpoint: null,
      provider: null,
      grpcClient: null,
      connected: false,
    });
    localStorage.removeItem('wallet-pkh');
  };

  // Load saved wallet on mount
  useEffect(() => {
    const savedPkh = localStorage.getItem('wallet-pkh');
    if (savedPkh) {
      // In a real app, you'd reconnect here
    }
  }, []);

  return {
    walletInfo,
    isConnecting,
    error,
    connect,
    disconnect,
  };
};