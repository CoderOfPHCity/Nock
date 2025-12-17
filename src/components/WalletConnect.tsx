// src/components/WalletConnect.tsx
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { formatUtils } from '../lib/utils/format';

interface WalletConnectProps {
  isConnected: boolean;
  walletPkh: string | null;
  isConnecting: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  sdkLoaded?: boolean;
}

export const WalletConnect = ({
  isConnected,
  walletPkh,
  isConnecting,
  onConnect,
  onDisconnect,
  sdkLoaded = true,
}: WalletConnectProps) => {
  if (isConnected && walletPkh) {
    return (
      <Card className="w-64">
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium text-gray-500">Connected Wallet</p>
            <p className="text-sm text-gray-900 dark:text-white break-all">
              {formatUtils.truncateAddress(walletPkh, 8, 8)}
            </p>
          </div>
          <Button
            onClick={onDisconnect}
            variant="destructive"
            className="w-full"
          >
            Disconnect
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-2">
      <Button
        onClick={onConnect}
        disabled={isConnecting || !sdkLoaded}
        className="w-48"
      >
        {isConnecting ? 'Connecting...' : 'Connect Wallet'}
      </Button>
      
      {!sdkLoaded && (
        <p className="text-sm text-yellow-600 dark:text-yellow-400">
          ⚠ SDK not loaded yet
        </p>
      )}
    </div>
  );
};