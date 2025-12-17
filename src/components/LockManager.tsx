import { useState } from 'react';
import { Lock, LockPrimitiveConfig }  from '../lib/nockchain/types';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { validationUtils } from '../lib/utils/validation';
import { formatUtils } from '../lib/utils/format';

interface LockManagerProps {
  wasm: any;
  locks: Lock[];
  isLoading: boolean;
  onCreateLock: (name: string, primitives: LockPrimitiveConfig[]) => Promise<Lock | { error: string }>;
  onDeleteLock: (lockId: string) => void;
}

export const LockManager = ({
  wasm,
  locks,
  isLoading,
  onCreateLock,
  onDeleteLock,
}: LockManagerProps) => {
  const [isCreating, setIsCreating] = useState(false);
  const [lockName, setLockName] = useState('');
  const [primitives, setPrimitives] = useState<LockPrimitiveConfig[]>([
    { id: formatUtils.generateId(), type: 'pkh', pkh: { m: 1, addrs: [''] } },
  ]);
  const [error, setError] = useState('');

  const handleCreateLock = async () => {
    if (!lockName.trim()) {
      setError('Lock name is required');
      return;
    }

    const result = await onCreateLock(lockName, primitives);
    if ('error' in result) {
      setError(result.error);
    } else {
      setLockName('');
      setPrimitives([{ id: formatUtils.generateId(), type: 'pkh', pkh: { m: 1, addrs: [''] } }]);
      setIsCreating(false);
      setError('');
    }
  };

  const addPrimitive = () => {
    setPrimitives([
      ...primitives,
      { id: formatUtils.generateId(), type: 'pkh', pkh: { m: 1, addrs: [''] } },
    ]);
  };

  const updatePrimitive = (id: string, updates: Partial<LockPrimitiveConfig>) => {
    setPrimitives(primitives.map(p => 
      p.id === id ? { ...p, ...updates } : p
    ));
  };

  const removePrimitive = (id: string) => {
    if (primitives.length > 1) {
      setPrimitives(primitives.filter(p => p.id !== id));
    }
  };

  if (isLoading) {
    return (
      <Card>
        <div className="text-center py-8">
          <p>Loading locks...</p>
        </div>
      </Card>
    );
  }

  return (
    <Card title="Lock Manager" subtitle="Create and manage spending conditions">
      <div className="space-y-6">
        {/* Existing locks */}
        {locks.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-medium text-gray-700 dark:text-gray-300">
              Existing Locks ({locks.length})
            </h4>
            {locks.map(lock => (
              <div
                key={lock.id}
                className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-900 rounded-lg"
              >
                <div>
                  <p className="font-medium">{lock.name}</p>
                  <p className="text-sm text-gray-500">
                    Created: {formatUtils.formatTimestamp(lock.createdAt)}
                  </p>
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => onDeleteLock(lock.id)}
                >
                  Delete
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Create new lock */}
        {isCreating ? (
          <div className="space-y-4 p-4 border rounded-lg">
            <div>
              <label className="block text-sm font-medium mb-2">
                Lock Name
              </label>
              <Input
                value={lockName}
                onChange={(e) => setLockName(e.target.value)}
                placeholder="e.g., 2-of-3 Multisig"
              />
            </div>

            {/* Primitives */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label className="block text-sm font-medium">
                  Spending Conditions
                </label>
                <Button size="sm" onClick={addPrimitive}>
                  Add Condition
                </Button>
              </div>

              {primitives.map((primitive, index) => (
                <div key={primitive.id} className="p-3 border rounded">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium">
                      Condition {index + 1}
                    </span>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => removePrimitive(primitive.id)}
                      disabled={primitives.length <= 1}
                    >
                      Remove
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <select
                      className="w-full px-2 py-1 border rounded text-sm"
                      value={primitive.type}
                      onChange={(e) => updatePrimitive(primitive.id, {
                        type: e.target.value as any,
                        [e.target.value === 'pkh' ? 'pkh' : 
                         e.target.value === 'tim' ? 'tim' : 'hax']: undefined
                      })}
                    >
                      <option value="pkh">PKH (Public Key Hash)</option>
                      <option value="tim">Timelock</option>
                      <option value="hax">Hashlock (HAX)</option>
                      <option value="brn">Burn (BRN)</option>
                    </select>

                    {primitive.type === 'pkh' && (
                      <div className="space-y-2">
                        <Input
                          type="number"
                          placeholder="Threshold (m)"
                          value={primitive.pkh?.m || 1}
                          onChange={(e) => updatePrimitive(primitive.id, {
                            pkh: {
                              m: parseInt(e.target.value),
                              addrs: primitive.pkh?.addrs || ['']
                            }
                          })}
                          min="1"
                          className="text-sm"
                        />
                        {(primitive.pkh?.addrs || []).map((addr, addrIdx) => (
                          <Input
                            key={addrIdx}
                            placeholder={`Address ${addrIdx + 1}`}
                            value={addr}
                            onChange={(e) => {
                              const newAddrs = [...(primitive.pkh?.addrs || [])];
                              newAddrs[addrIdx] = e.target.value;
                              updatePrimitive(primitive.id, {
                                pkh: {
                                  m: primitive.pkh?.m || 1,
                                  addrs: newAddrs
                                }
                              });
                            }}
                            className="text-sm"
                          />
                        ))}
                        <Button
                          size="sm"
                          onClick={() => {
                            const newAddrs = [...(primitive.pkh?.addrs || []), ''];
                            updatePrimitive(primitive.id, {
                              pkh: {
                                m: primitive.pkh?.m || 1,
                                addrs: newAddrs
                              }
                            });
                          }}
                        >
                          Add Address
                        </Button>
                      </div>
                    )}

                    {primitive.type === 'tim' && (
                      <div className="space-y-2">
                        <select
                          className="w-full px-2 py-1 border rounded text-sm"
                          value={primitive.tim?.type || 'csv'}
                          onChange={(e) => updatePrimitive(primitive.id, {
                            tim: {
                              type: e.target.value as 'csv' | 'cltv',
                              value: primitive.tim?.value || 0
                            }
                          })}
                        >
                          <option value="csv">Relative (CSV)</option>
                          <option value="cltv">Absolute (CLTV)</option>
                        </select>
                        <Input
                          type="number"
                          placeholder="Block height"
                          value={primitive.tim?.value || 0}
                          onChange={(e) => updatePrimitive(primitive.id, {
                            tim: {
                              type: primitive.tim?.type || 'csv',
                              value: parseInt(e.target.value)
                            }
                          })}
                          min="0"
                          className="text-sm"
                        />
                      </div>
                    )}

                    {primitive.type === 'hax' && (
                      <div className="space-y-2">
                        {(primitive.hax?.hashes || []).map((hash, hashIdx) => (
                          <Input
                            key={hashIdx}
                            placeholder={`Hash ${hashIdx + 1}`}
                            value={hash}
                            onChange={(e) => {
                              const newHashes = [...(primitive.hax?.hashes || [])];
                              newHashes[hashIdx] = e.target.value;
                              updatePrimitive(primitive.id, {
                                hax: { hashes: newHashes }
                              });
                            }}
                            className="text-sm"
                          />
                        ))}
                        <Button
                          size="sm"
                          onClick={() => {
                            const newHashes = [...(primitive.hax?.hashes || []), ''];
                            updatePrimitive(primitive.id, {
                              hax: { hashes: newHashes }
                            });
                          }}
                        >
                          Add Hash
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Error message */}
            {error && (
              <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded text-sm">
                {error}
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-3">
              <Button onClick={handleCreateLock} className="flex-1">
                Create Lock
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setIsCreating(false);
                  setError('');
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button onClick={() => setIsCreating(true)} className="w-full">
            Create New Lock
          </Button>
        )}
      </div>
    </Card>
  );
};