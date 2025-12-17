import { useState } from 'react';
import { SelectedInput, Seed, Lock } from '../lib/nockchain/types';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { formatUtils } from '../lib/utils/format';

interface TransactionBuilderProps {
  wasm: any;
  locks: Lock[];
  notes: Map<string, any[]>;
  spends: any[];
  selectedInputs: SelectedInput[];
  preimages: Map<string, Uint8Array>;
  onAddSpend: (input: SelectedInput, fee: bigint, seeds: Seed[]) => void;
  onRemoveSpend: (inputId: string) => void;
  onAddSeedToSpend: (inputId: string, seed: Seed) => void;
  onSetSelectedInputs: (inputs: SelectedInput[]) => void;
  onBuildTransaction: () => void;
  onClearTransaction: () => void;
  onAddPreimage: (hash: string, jamBytes: Uint8Array) => void;
  onRemovePreimage: (hash: string) => void;
}

export const TransactionBuilder = ({
  wasm,
  locks,
  notes,
  spends,
  selectedInputs,
  preimages,
  onAddSpend,
  onRemoveSpend,
  onAddSeedToSpend,
  onSetSelectedInputs,
  onBuildTransaction,
  onClearTransaction,
  onAddPreimage,
  onRemovePreimage,
}: TransactionBuilderProps) => {
  const [selectedNote, setSelectedNote] = useState<{ lockId: string; noteIndex: number } | null>(null);
  const [fee, setFee] = useState<string>('0');

  const handleAddSpend = () => {
    if (!selectedNote) return;
    
    const lockNotes = notes.get(selectedNote.lockId);
    if (!lockNotes || !lockNotes[selectedNote.noteIndex]) return;

    const note = lockNotes[selectedNote.noteIndex];
    const input: SelectedInput = {
      id: formatUtils.generateId(),
      lockId: selectedNote.lockId,
      note,
    };

    onAddSpend(input, BigInt(parseFloat(fee) * 65536), []);
    onSetSelectedInputs([...selectedInputs, input]);
    setSelectedNote(null);
    setFee('0');
  };

  const handleAddSeed = (spendId: string, lockId: string, amount: string) => {
    const seed: Seed = {
      lockId,
      amount: BigInt(parseFloat(amount) * 65536),
    };
    onAddSeedToSpend(spendId, seed);
  };

  const handleAddPreimage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !wasm) return;

    try {
      const arrayBuffer = await file.arrayBuffer();
      const jamBytes = new Uint8Array(arrayBuffer);
      const hash = wasm.hashNoun(jamBytes);
      onAddPreimage(hash, jamBytes);
    } catch (error) {
      console.error('Failed to add preimage:', error);
    }
  };

  return (
    <Card title="Transaction Builder" subtitle="Build multisig transactions">
      <div className="space-y-6">
        {/* Input selection */}
        <div className="space-y-4">
          <div className="flex gap-4">
            <select
              className="flex-1 px-3 py-2 border rounded-lg"
              value={selectedNote ? `${selectedNote.lockId}-${selectedNote.noteIndex}` : ''}
              onChange={(e) => {
                if (e.target.value) {
                  const [lockId, noteIndex] = e.target.value.split('-');
                  setSelectedNote({ lockId, noteIndex: parseInt(noteIndex) });
                } else {
                  setSelectedNote(null);
                }
              }}
            >
              <option value="">Select a note...</option>
              {Array.from(notes.entries()).map(([lockId, lockNotes]) => (
                lockNotes.map((note, index) => (
                  <option key={`${lockId}-${index}`} value={`${lockId}-${index}`}>
                    {formatUtils.nicksToNock(note.assets)} NOCK - {note.firstName} {note.lastName}
                  </option>
                ))
              ))}
            </select>
            
            <Input
              type="number"
              placeholder="Fee (NOCK)"
              value={fee}
              onChange={(e) => setFee(e.target.value)}
              min="0"
              step="0.0001"
              className="w-32"
            />
            
            <Button onClick={handleAddSpend} disabled={!selectedNote}>
              Add Spend
            </Button>
          </div>
        </div>

        {/* Preimages */}
        <div className="space-y-2">
          <label className="block text-sm font-medium">
            Hash Preimages
          </label>
          <input
            type="file"
            onChange={handleAddPreimage}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
          {Array.from(preimages.entries()).map(([hash, _]) => (
            <div key={hash} className="flex items-center justify-between p-2 bg-gray-50 rounded">
              <span className="text-sm font-mono">{hash.substring(0, 16)}...</span>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => onRemovePreimage(hash)}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>

        {/* Spends list */}
        {spends.length > 0 && (
          <div className="space-y-4">
            <h4 className="font-medium text-gray-700 dark:text-gray-300">
              Spends ({spends.length})
            </h4>
            
            {spends.map((spend) => (
              <Card key={spend.inputId} className="bg-gray-50 dark:bg-gray-900">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className="font-medium">
                      Input: {formatUtils.nicksToNock(spend.input.note.assets)} NOCK
                    </p>
                    <p className="text-sm text-gray-500">
                      Fee: {formatUtils.nicksToNock(spend.fee)} NOCK
                    </p>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => onRemoveSpend(spend.inputId)}
                  >
                    Remove
                  </Button>
                </div>

                {/* Seeds for this spend */}
                <div className="space-y-2">
                  {spend.seeds.map((seed: Seed, idx: number) => (
                    <div key={idx} className="flex items-center gap-2">
                      <select
                        className="flex-1 px-2 py-1 text-sm border rounded"
                        value={seed.lockId}
                        onChange={(e) => handleAddSeed(
                          spend.inputId,
                          e.target.value,
                          formatUtils.nicksToNock(seed.amount).toString()
                        )}
                      >
                        {locks.map(lock => (
                          <option key={lock.id} value={lock.id}>
                            {lock.name}
                          </option>
                        ))}
                      </select>
                      <Input
                        type="number"
                        value={formatUtils.nicksToNock(seed.amount)}
                        onChange={(e) => handleAddSeed(
                          spend.inputId,
                          seed.lockId,
                          e.target.value
                        )}
                        className="w-24 text-sm"
                        step="0.0001"
                        min="0"
                      />
                      <span className="text-sm">NOCK</span>
                    </div>
                  ))}

                  {/* Add new seed */}
                  <div className="flex items-center gap-2 pt-2 border-t">
                    <select
                      className="flex-1 px-2 py-1 text-sm border rounded"
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          handleAddSeed(spend.inputId, e.target.value, '0');
                        }
                      }}
                    >
                      <option value="">Add output...</option>
                      {locks.map(lock => (
                        <option key={lock.id} value={lock.id}>
                          {lock.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </Card>
            ))}

            {/* Action buttons */}
            <div className="flex gap-4 pt-4">
              <Button
                onClick={onBuildTransaction}
                disabled={spends.length === 0}
              >
                Build Transaction
              </Button>
              
              <Button
                variant="outline"
                onClick={onClearTransaction}
              >
                Clear All
              </Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};