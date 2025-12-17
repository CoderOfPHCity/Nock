import { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { formatUtils } from '../lib/utils/format';

interface SignaturePanelProps {
  wasm: any;
  walletPkh: string;
  locks: any[];
}

export const SignaturePanel = ({ wasm, walletPkh, locks }: SignaturePanelProps) => {
  const { transactionState, updateTransactionState } = useAppContext();
  const [signature, setSignature] = useState('');
  const [isSigning, setIsSigning] = useState(false);

  const handleSignTransaction = async () => {
    if (!wasm || !transactionState.nockchainTx) return;
    
    setIsSigning(true);
    try {
      // Simulate signing process
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Generate mock signature
      const mockSignature = 'sig_' + Math.random().toString(36).substring(2);
      setSignature(mockSignature);
      
      // Update transaction state
      updateTransactionState({
        signedTx: transactionState.nockchainTx,
        signedTxId: mockSignature,
      });
      
    } catch (error) {
      console.error('Failed to sign transaction:', error);
    } finally {
      setIsSigning(false);
    }
  };

  const handleSubmitTransaction = async () => {
    if (!signature) {
      alert('Please sign the transaction first');
      return;
    }
    
    try {
      // Simulate submission
      await new Promise(resolve => setTimeout(resolve, 2000));
      alert('Transaction submitted successfully!');
      
      // Reset signature state
      setSignature('');
      updateTransactionState({
        nockchainTx: null,
        signedTx: null,
        signedTxId: null,
        isValid: false,
      });
      
    } catch (error) {
      console.error('Failed to submit transaction:', error);
      alert('Failed to submit transaction');
    }
  };

  return (
    <Card title="Signature Panel" subtitle="Sign and submit transactions">
      <div className="space-y-6">
        {/* Transaction status */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium">Transaction Status:</span>
            <span className={`px-2 py-1 rounded text-xs font-medium ${
              transactionState.isValid 
                ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-300'
                : 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-300'
            }`}>
              {transactionState.isValid ? 'Ready to Sign' : 'Not Valid'}
            </span>
          </div>
          
          {transactionState.signedTxId && (
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded">
              <p className="text-sm font-medium text-blue-800 dark:text-blue-300">
                Transaction Signed
              </p>
              <p className="text-xs text-blue-600 dark:text-blue-400 break-all mt-1">
                ID: {transactionState.signedTxId}
              </p>
            </div>
          )}
        </div>

        {/* Signing section */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Your Signature
            </label>
            <Input
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
              placeholder="Signature will appear here after signing"
              readOnly={!!signature}
              className="font-mono text-sm"
            />
          </div>

          {/* Action buttons */}
          <div className="flex gap-3">
            <Button
              onClick={handleSignTransaction}
              disabled={!transactionState.isValid || isSigning || !!signature}
              className="flex-1"
            >
              {isSigning ? 'Signing...' : 'Sign Transaction'}
            </Button>
            
            <Button
              onClick={handleSubmitTransaction}
              disabled={!signature}
              className="flex-1"
            >
              Submit to Network
            </Button>
          </div>
        </div>

        {/* Signature info */}
        <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
          <h4 className="text-sm font-medium mb-2">Signature Details</h4>
          <div className="space-y-1 text-xs text-gray-600 dark:text-gray-400">
            <p>• Transaction requires signature from: {formatUtils.truncateAddress(walletPkh)}</p>
            <p>• Signature ensures transaction authenticity</p>
            <p>• Submit to broadcast to the Nockchain network</p>
          </div>
        </div>
      </div>
    </Card>
  );
};