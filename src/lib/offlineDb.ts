import Dexie, { type Table } from 'dexie';
import type { SaleType } from '../types/erp';

export interface OfflineSlipQueueItem {
  id?: number;
  clientOfflineId: string;
  slipNo: string;
  branchId: string;
  customerId: string;
  productId: string;
  quantityBoxes: number;
  weightPerBoxKg?: number;
  ratePerBox: number;
  saleType: SaleType;
  createdBy: string;
  createdAt: string;
  status: 'queued' | 'synced';
}

class KishmishFlowOfflineDB extends Dexie {
  offlineSlips!: Table<OfflineSlipQueueItem, number>;

  constructor() {
    super('KishmishFlowOfflineDB');
    this.version(1).stores({
      offlineSlips: '++id, clientOfflineId, branchId, status, createdAt',
    });
  }
}

export const offlineDb = new KishmishFlowOfflineDB();
