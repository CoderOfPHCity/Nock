export class NockchainClient {
    private grpcClient: any | null = null;
  
    async initialize(wasm: any, grpcEndpoint: string): Promise<void> {
      this.grpcClient = new wasm.GrpcClient(grpcEndpoint);
    }
  
    async getBalanceByFirstName(firstName: string): Promise<any> {
      if (!this.grpcClient) {
        throw new Error('Client not initialized');
      }
      return await this.grpcClient.getBalanceByFirstName(firstName);
    }
  
    async sendTransaction(txProtobuf: Uint8Array): Promise<void> {
      if (!this.grpcClient) {
        throw new Error('Client not initialized');
      }
      
      await this.grpcClient.sendTransaction(txProtobuf);
    }
  
    async fetchNotesForLock(spendConditionProtobuf: Uint8Array, wasm: any): Promise<any[]> {
      if (!this.grpcClient) return [];
      
      try {
        const spendCondition = wasm.SpendCondition.fromProtobuf(spendConditionProtobuf);
        const firstName = spendCondition.firstName();
        const balance = await this.grpcClient.getBalanceByFirstName(firstName.value);
        spendCondition.free();
        
        if (!balance || !balance.notes) return [];
        
        return balance.notes.map((n: any) => {
          const note = wasm.Note.fromProtobuf(n.note);
          let firstName = n.firstName || "";
          let lastName = n.lastName || "";
          
          if (!firstName && n.note?.note_version?.V1?.name) {
            firstName = n.note.note_version.V1.name.first || "";
            lastName = n.note.note_version.V1.name.last || "";
          }
          
          return {
            note,
            assets: note.assets,
            firstName,
            lastName,
          };
        });
      } catch (error) {
        console.error('Failed to fetch notes:', error);
        return [];
      }
    }
  }