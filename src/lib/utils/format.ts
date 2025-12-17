export const formatUtils = {
    truncateAddress(addr: string | undefined, start = 4, end = 4): string {
      if (!addr) return '';
      return `${addr.slice(0, start)}...${addr.slice(-end)}`;
    },
  
    nicksToNock(nicks: bigint): number {
      return Number(nicks) / 65536;
    },
  
    nockToNicks(nock: number): bigint {
      return BigInt(Math.floor(nock * 65536));
    },
  
    formatNock(nock: number, decimals = 4): string {
      return nock.toFixed(decimals);
    },
  
    formatTimestamp(timestamp: number): string {
      return new Date(timestamp).toLocaleString();
    },
  
    generateId(): string {
      return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
    },
  };