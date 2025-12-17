export class SignatureManager {
    private hmacService: HmacService;
  
    constructor() {
      this.hmacService = new HmacService();
    }
  
    /**
     * Generate signature for transaction submission
     */
    async signTransactionPayload(
      secret: string,
      txData: any,
      endpoint: string
    ): Promise<string> {
      const timestamp = Math.floor(Date.now() / 1000);
      const body = JSON.stringify(txData);
  
      const payload: HmacPayload = {
        method: 'POST',
        path: endpoint,
        timestamp,
        body,
        contentType: 'application/json',
        headers: {
          'Content-Type': 'application/json',
          'X-Timestamp': timestamp.toString(),
        },
      };
  
      return this.hmacService.generateSignature(secret, payload);
    }
  
    /**
     * Verify incoming transaction signature
     */
    verifyTransactionSignature(
      secret: string,
      signature: string,
      txData: any,
      endpoint: string,
      timestamp: number
    ): boolean {
      if (!this.hmacService.isTimestampValid(timestamp)) {
        return false;
      }
  
      const payload: HmacPayload = {
        method: 'POST',
        path: endpoint,
        timestamp,
        body: JSON.stringify(txData),
        contentType: 'application/json',
        headers: {
          'Content-Type': 'application/json',
          'X-Timestamp': timestamp.toString(),
        },
      };
  
      return this.hmacService.verifySignature(secret, signature, payload);
    }
  
    /**
     * Generate multisig coordination ID
     */
    generateCoordinationId(participants: string[]): string {
      const sorted = [...participants].sort();
      const timestamp = Date.now();
      const data = `${sorted.join(',')}:${timestamp}`;
      
      return this.hmacService.generateSignature(
        this.hmacService.generateSecret(),
        {
          method: 'COORDINATE',
          path: '/multisig',
          timestamp,
          body: data,
        }
      );
    }
  }