'use client';

import { useState, useEffect } from 'react';
import { WalletConnect } from '../components/WalletConnect';
import { LockManager } from '../components/LockManager';
import { TransactionBuilder } from '../components/TransactionBuilder';
import { SignaturePanel } from '../components/SignaturePanel';
import { useWallet } from '../lib/hooks/useWallet';
import { useLocks } from '../lib/hooks/useLocks';
import { useTransaction } from '../lib/hooks/useTransaction';
import { NockchainClient } from '../lib/nockchain/client';
import { formatUtils } from '../lib/utils/format';
//import { NockchainProvider, wasm } from "@nockbox/iris-sdk";

// Type declarations for the SDK
declare global {
  interface Window {
    wasm?: any;
  }
}

export default function Home() {
  const [sdk, setSdk] = useState<any>(null);
  const [wasm, setWasm] = useState<any>(null);
  const [provider, setProvider] = useState<any>(null);
  const [notes, setNotes] = useState<Map<string, any[]>>(new Map());
  const [isLoadingNotes, setIsLoadingNotes] = useState(false);
  const [sdkLoading, setSdkLoading] = useState(true);
  const [sdkError, setSdkError] = useState<string | null>(null);
  
  const { walletInfo, isConnecting: walletConnecting, connect, disconnect } = useWallet();
  const {
    locks,
    isLoading: locksLoading,
    createLock,
    deleteLock,
    toggleLockExpansion,
  } = useLocks(wasm, walletInfo.walletPkh || '');
  
  const {
    transactionState,
    spends,
    selectedInputs,
    preimages,
    addSpend,
    removeSpend,
    addSeedToSpend,
    setSelectedInputs,
    addPreimage,
    removePreimage,
    buildTransaction,
    signTransaction,
    clearTransaction,
  } = useTransaction(wasm);

  // Load WASM module and SDK
  useEffect(() => {
    const loadSDK = async () => {
      try {
        setSdkLoading(true);
        setSdkError(null);
        
        // Dynamically import the SDK
        const sdkModule = await import('@nockbox/iris-sdk');
        await sdkModule.wasm.default('/iris_wasm_bg.wasm');
        
        setSdk(sdkModule);
        setWasm(sdkModule.wasm);
        setProvider(new sdkModule.NockchainProvider());
        
        console.log('SDK loaded successfully');
      } catch (error) {
        console.error('Failed to load SDK:', error);
        setSdkError(error instanceof Error ? error.message : 'Failed to load Nockchain SDK');
      } finally {
        setSdkLoading(false);
      }
    };
    
    loadSDK();
  }, []);

  // Handle wallet connection using actual SDK
  const handleConnect = async () => {
    if (!provider) {
      alert('SDK not loaded yet. Please wait.');
      return;
    }

    try {
      // Use the actual NockchainProvider.connect() method from the example
      const info = await provider.connect();
      
      // Create gRPC client as shown in the example
      const grpcClient = new wasm.GrpcClient(info.grpcEndpoint);
      
      // Update wallet state with actual connection info
      connect({
        walletPkh: info.pkh,
        grpcEndpoint: info.grpcEndpoint,
        provider: provider,
        grpcClient,
        connected: true,
      });

      console.log('Connected to wallet:', info.pkh);
    } catch (error) {
      console.error('Failed to connect wallet:', error);
      alert(`Failed to connect: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleDisconnect = () => {
    disconnect();
    clearTransaction();
    setNotes(new Map());
  };

  // Load notes when wallet connects
  useEffect(() => {
    const loadNotes = async () => {
      if (!wasm || !walletInfo.walletPkh || !walletInfo.grpcClient || !walletInfo.grpcEndpoint) return;
      
      setIsLoadingNotes(true);
      
      try {
        const client = new NockchainClient();
        await client.initialize(wasm, walletInfo.grpcEndpoint);
        
        const notesMap = new Map();
        
        for (const lock of locks) {
          try {
            const lockNotes = await client.fetchNotesForLock(lock.spendConditionProtobuf, wasm);
            notesMap.set(lock.id, lockNotes);
          } catch (error) {
            console.error(`Failed to fetch notes for lock ${lock.id}:`, error);
          }
        }
        
        setNotes(notesMap);
      } catch (error) {
        console.error('Failed to initialize client:', error);
      } finally {
        setIsLoadingNotes(false);
      }
    };
    
    loadNotes();
  }, [wasm, walletInfo, locks]);

  const totalBalance = Array.from(notes.values()).reduce((sum, lockNotes) => {
    return sum + lockNotes.reduce((lockSum, note) => lockSum + note.assets, BigInt(0));
  }, BigInt(0));

  // Show SDK loading state
  if (sdkLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading Nockchain SDK...</p>
        </div>
      </div>
    );
  }

  // Show SDK error state
  if (sdkError) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 max-w-md mx-4">
          <h2 className="text-2xl font-bold text-red-600 dark:text-red-400 mb-4">
            SDK Loading Error
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{sdkError}</p>
          <p className="text-sm text-gray-500 dark:text-gray-500 mb-6">
            Make sure you have the correct WASM file at <code>/public/iris_wasm_bg.wasm</code>
          </p>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Nockchain Multisig Builder
              </h1>
              {walletInfo.walletPkh && (
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Connected: {formatUtils.truncateAddress(walletInfo.walletPkh)}
                </p>
              )}
              {!walletInfo.connected && sdk && (
                <p className="text-sm text-green-600 dark:text-green-400">
                  ✅ SDK Loaded - Ready to connect
                </p>
              )}
            </div>
            
            <div className="flex items-center gap-4">
              {walletInfo.walletPkh && (
                <div className="text-right">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Total Balance
                  </p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {formatUtils.formatNock(formatUtils.nicksToNock(totalBalance))} NOCK
                  </p>
                </div>
              )}
              
              <WalletConnect
                isConnected={walletInfo.connected}
                walletPkh={walletInfo.walletPkh}
                isConnecting={walletConnecting}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
                sdkLoaded={!!sdk}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="container mx-auto px-4 py-8">
        {!walletInfo.connected ? (
          <div className="max-w-md mx-auto mt-16 text-center">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              Connect Your Wallet
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-8">
              Connect to your Nockchain wallet to start building multisig transactions
            </p>
            <div className="inline-block">
              <WalletConnect
                isConnected={walletInfo.connected}
                walletPkh={walletInfo.walletPkh}
                isConnecting={walletConnecting}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
                sdkLoaded={!!sdk}
              />
            </div>
            
            {!sdk && (
              <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                <p className="text-yellow-800 dark:text-yellow-400 text-sm">
                  ⚠ SDK is still loading. Please wait...
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left column */}
            <div className="space-y-8">
              <LockManager
                wasm={wasm}
                locks={locks}
                isLoading={locksLoading}
                notes={notes}
                isLoadingNotes={isLoadingNotes}
                onCreateLock={createLock}
                onDeleteLock={deleteLock}
                onToggleLockExpansion={toggleLockExpansion}
                onRefreshNotes={() => {
                  // Trigger notes refresh
                  setNotes(new Map());
                }}
              />
              
              <TransactionBuilder
                wasm={wasm}
                locks={locks}
                notes={notes}
                spends={spends}
                selectedInputs={selectedInputs}
                preimages={preimages}
                onAddSpend={addSpend}
                onRemoveSpend={removeSpend}
                onAddSeedToSpend={addSeedToSpend}
                onSetSelectedInputs={setSelectedInputs}
                onBuildTransaction={() => buildTransaction(locks)}
                onClearTransaction={clearTransaction}
                onAddPreimage={addPreimage}
                onRemovePreimage={removePreimage}
              />
            </div>

            {/* Right column */}
            <div className="space-y-8">
              <SignaturePanel
                wasm={wasm}
                walletPkh={walletInfo.walletPkh}
                provider={walletInfo.provider}
                transactionState={transactionState}
                missingUnlocks={transactionState.missingUnlocks}
                onSignTransaction={() => signTransaction(walletInfo.provider)}
                onSendTransaction={async () => {
                  if (!transactionState.signedTx || !walletInfo.grpcClient) return;
                  
                  try {
                    await walletInfo.grpcClient.sendTransaction(
                      transactionState.signedTx.toRawTx().toProtobuf()
                    );
                    alert('Transaction sent successfully!');
                  } catch (error) {
                    console.error('Failed to send transaction:', error);
                    alert(`Failed to send transaction: ${error instanceof Error ? error.message : 'Unknown error'}`);
                  }
                }}
              />
              
              {/* Instructions card */}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
                <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-3">
                  How to use:
                </h3>
                <ol className="list-decimal list-inside space-y-2 text-sm text-blue-800 dark:text-blue-400">
                  <li>Create locks with desired conditions (PKH, timelock, hashlock)</li>
                  <li>Select notes from your wallet as transaction inputs</li>
                  <li>Add outputs (seeds) to different locks</li>
                  <li>Build and validate the transaction</li>
                  <li>Sign the transaction with required signatures</li>
                  <li>Submit to the Nockchain network</li>
                </ol>
              </div>
              
              {/* SDK Status Card */}
              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-6">
                <h3 className="font-semibold text-green-900 dark:text-green-300 mb-3">
                  SDK Status
                </h3>
                <div className="space-y-2 text-sm text-green-800 dark:text-green-400">
                  <p className="flex items-center">
                    <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                    ✅ SDK Loaded Successfully
                  </p>
                  <p className="flex items-center">
                    <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                    ✅ WASM Initialized
                  </p>
                  <p className="flex items-center">
                    <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                    ✅ Provider Ready
                  </p>
                  {walletInfo.connected && (
                    <p className="flex items-center">
                      <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                      ✅ Wallet Connected
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-gray-200 dark:border-gray-800 py-6">
        <div className="container mx-auto px-4 text-center text-sm text-gray-500 dark:text-gray-400">
          <p>Nockchain Multisig Builder v1.0.0</p>
          <p className="mt-1">Built with Next.js and Iris SDK</p>
          <p className="mt-1 text-xs">
            SDK Version: {sdk ? 'Loaded' : 'Loading...'}
          </p>
        </div>
      </footer>
    </div>
  );
}