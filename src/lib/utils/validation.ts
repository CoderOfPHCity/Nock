export const validationUtils = {
    isValidPkh(address: string): boolean {
      return /^[a-zA-Z0-9]{40,}$/.test(address);
    },
  
    isValidAmount(amount: string): boolean {
      const num = parseFloat(amount);
      return !isNaN(num) && num >= 0;
    },
  
    isSpendBalanced(spend: Spend): boolean {
      const total = spend.fee + 
        spend.seeds.reduce((sum, seed) => sum + seed.amount, BigInt(0));
      return total === spend.input.note.assets;
    },
  
    validateLockPrimitive(primitive: LockPrimitiveConfig): string | null {
      switch (primitive.type) {
        case 'pkh':
          if (!primitive.pkh?.addrs.length) {
            return 'PKH requires at least one address';
          }
          const invalidAddr = primitive.pkh.addrs.find(
            addr => !this.isValidPkh(addr)
          );
          if (invalidAddr) {
            return `Invalid PKH address: ${invalidAddr}`;
          }
          if (primitive.pkh.m < 1 || primitive.pkh.m > primitive.pkh.addrs.length) {
            return 'Invalid threshold (m must be between 1 and number of addresses)';
          }
          break;
  
        case 'hax':
          if (!primitive.hax?.hashes.length) {
            return 'HAX requires at least one hash';
          }
          break;
  
        case 'tim':
          if (!primitive.tim?.value || primitive.tim.value < 0) {
            return 'Invalid timelock value';
          }
          break;
      }
      return null;
    },
  };