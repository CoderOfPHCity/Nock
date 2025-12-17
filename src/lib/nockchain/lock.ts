import { Lock, LockPrimitiveConfig }  from '../nockchain/types';
import { validationUtils } from '../utils/validation';
import { formatUtils } from '../utils/format';

export class LockService {
  constructor(private wasm: any) {}

  /**
   * Create lock from primitives with validation
   */
  createLock(
    name: string,
    primitives: LockPrimitiveConfig[]
  ): Lock | { error: string } {
    // Validate all primitives
    for (const prim of primitives) {
      const error = validationUtils.validateLockPrimitive(prim);
      if (error) return { error };
    }

    try {
      const lockPrimitives: any[] = [];

      for (const prim of primitives) {
        const primitive = this.createLockPrimitive(prim);
        if ('error' in primitive) return primitive;
        lockPrimitives.push(primitive);
      }

      const spendCondition = new this.wasm.SpendCondition(lockPrimitives);
      const lock: Lock = {
        id: formatUtils.generateId(),
        name,
        spendConditionProtobuf: spendCondition.toProtobuf(),
        createdAt: Date.now(),
      };

      spendCondition.free();
      return lock;
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }

  private createLockPrimitive(
    config: LockPrimitiveConfig
  ): any | { error: string } {
    try {
      switch (config.type) {
        case 'pkh':
          return this.createPkhPrimitive(config.pkh!);
        case 'tim':
          return this.createTimPrimitive(config.tim!);
        case 'hax':
          return this.createHaxPrimitive(config.hax!);
        case 'brn':
          return this.wasm.LockPrimitive.newBrn();
        default:
          return { error: `Unknown primitive type: ${config.type}` };
      }
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }

  private createPkhPrimitive(config: { m: number; addrs: string[] }): any {
    const validAddrs = config.addrs.filter(a => a.trim() !== '');

    if (validAddrs.length === 1 && config.m === 1) {
      const pkh = this.wasm.Pkh.single(validAddrs[0]);
      return this.wasm.LockPrimitive.newPkh(pkh);
    }

    // Multisig support
    const pkh = new this.wasm.Pkh(BigInt(config.m), validAddrs);
    return this.wasm.LockPrimitive.newPkh(pkh);
  }

  private createTimPrimitive(config: { type: 'csv' | 'cltv'; value: number }): any {
    let tim;
    
    if (config.type === 'csv') {
      const rel = new this.wasm.TimelockRange(BigInt(config.value), null);
      const abs = new this.wasm.TimelockRange(null, null);
      tim = new this.wasm.LockTim(rel, abs);
    } else {
      const rel = new this.wasm.TimelockRange(null, null);
      const abs = new this.wasm.TimelockRange(BigInt(config.value), null);
      tim = new this.wasm.LockTim(rel, abs);
    }

    return this.wasm.LockPrimitive.newTim(tim);
  }

  private createHaxPrimitive(config: { hashes: string[] }): any {
    const validHashes = config.hashes.filter(h => h.trim() !== '');
    const digests = validHashes.map(h => new this.wasm.Digest(h));
    const hax = new this.wasm.Hax(digests);
    return this.wasm.LockPrimitive.newHax(hax);
  }

  /**
   * Create default locks for wallet
   */
  createDefaultLocks(walletPkh: string): Lock[] {
    const locks: Lock[] = [];

    // Simple PKH lock
    const pkhLock = this.wasm.Pkh.single(walletPkh);
    const pkhSpendCondition = this.wasm.SpendCondition.newPkh(pkhLock);
    locks.push({
      id: 'pkh-default',
      name: 'Wallet PKH',
      spendConditionProtobuf: pkhSpendCondition.toProtobuf(),
      createdAt: Date.now(),
    });
    pkhSpendCondition.free();

    // Coinbase lock (PKH + timelock)
    const coinbaseLock = this.wasm.Pkh.single(walletPkh);
    const timelockCoinbase = this.wasm.LockTim.coinbase();
    const coinbaseSpendCondition = new this.wasm.SpendCondition([
      this.wasm.LockPrimitive.newPkh(coinbaseLock),
      this.wasm.LockPrimitive.newTim(timelockCoinbase),
    ]);
    locks.push({
      id: 'coinbase-default',
      name: 'Wallet Coinbase',
      spendConditionProtobuf: coinbaseSpendCondition.toProtobuf(),
      createdAt: Date.now(),
    });
    coinbaseSpendCondition.free();

    return locks;
  }

  /**
   * Import/export locks
   */
  exportLocks(locks: Lock[]): string {
    return JSON.stringify(locks, (_, value) => {
      if (typeof value === 'bigint') {
        return value.toString();
      }
      if (value instanceof Uint8Array) {
        return Array.from(value);
      }
      return value;
    });
  }

  importLocks(data: string): Lock[] {
    const parsed = JSON.parse(data, (_, value) => {
      if (typeof value === 'string' && /^\d+n$/.test(value)) {
        return BigInt(value.slice(0, -1));
      }
      if (Array.isArray(value) && value.every(v => typeof v === 'number')) {
        return new Uint8Array(value);
      }
      return value;
    });
    return parsed;
  }
}