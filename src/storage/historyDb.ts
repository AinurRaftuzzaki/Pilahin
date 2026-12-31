export interface HistoryItem {
  readonly id: string;
  readonly thumbnailDataUrl: string;
  readonly label: string;
  readonly isUncertain: boolean;
  readonly confidence: number;
  readonly timestamp: number;
}

export type NewHistoryItem = Omit<HistoryItem, 'id'>;

const DB_NAME = 'pilahin-db';
const DB_VERSION = 1;
const STORE_NAME = 'predictions';

function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('IndexedDB tidak tersedia di browser ini.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('timestamp', 'timestamp', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Gagal membuka IndexedDB.'));
  });
}

export function sortHistoryNewestFirst(
  items: readonly HistoryItem[],
): HistoryItem[] {
  return [...items].sort((a, b) => b.timestamp - a.timestamp);
}

export function generateHistoryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function addHistoryItem(
  item: NewHistoryItem,
): Promise<HistoryItem> {
  const record: HistoryItem = {
    ...item,
    id: generateHistoryId(),
  };

  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Gagal menyimpan riwayat ke IndexedDB.'));
    });
    return record;
  } finally {
    db.close();
  }
}

export async function getHistoryItems(limit = 50): Promise<HistoryItem[]> {
  if (!isIndexedDbAvailable()) {
    return [];
  }

  const db = await openDatabase();
  try {
    const items = await new Promise<HistoryItem[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const request = tx.objectStore(STORE_NAME).getAll();
      request.onsuccess = () =>
        resolve((request.result as HistoryItem[]) ?? []);
      request.onerror = () =>
        reject(request.error ?? new Error('Gagal membaca riwayat dari IndexedDB.'));
    });
    return sortHistoryNewestFirst(items).slice(0, limit);
  } finally {
    db.close();
  }
}

export async function deleteHistoryItem(id: string): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Gagal menghapus item riwayat.'));
    });
  } finally {
    db.close();
  }
}

export async function clearHistory(): Promise<void> {
  if (!isIndexedDbAvailable()) return;

  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error('Gagal menghapus semua riwayat.'));
    });
  } finally {
    db.close();
  }
}
