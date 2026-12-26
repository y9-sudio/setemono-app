import { SaveSlotSchema, type SaveSlot } from "@toki/schema";

/**
 * セーブの保存先（IndexedDB。CLAUDE.md 5.5）。1件＝セーブの枠1つ（キーは id）。
 * 読み込むときにスキーマで確かめ、形の違うもの（古い版・壊れたもの）は数だけ返して使わない。
 */

const DB_NAME = "toki-no-machi";
const DB_VERSION = 1;
const STORE = "saves";

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => {
      resolve(req.result);
    };
    req.onerror = () => {
      reject(req.error ?? new Error("IndexedDB の操作に失敗しました"));
    };
  });
}

function openDb(factory: IDBFactory): Promise<IDBDatabase> {
  const req = factory.open(DB_NAME, DB_VERSION);
  req.onupgradeneeded = () => {
    if (!req.result.objectStoreNames.contains(STORE)) {
      req.result.createObjectStore(STORE, { keyPath: "id" });
    }
  };
  return request(req);
}

async function withStore<T>(
  factory: IDBFactory,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb(factory);
  try {
    return await request(run(db.transaction(STORE, mode).objectStore(STORE)));
  } finally {
    db.close();
  }
}

/** この環境で IndexedDB が使えるか（サーバーでの描画やテストでは使えない）。 */
export function storeAvailable(): boolean {
  return typeof indexedDB !== "undefined";
}

export interface LoadedSlots {
  readonly slots: SaveSlot[];
  /** スキーマに合わず読めなかった件数 */
  readonly unreadable: number;
}

/** 保存した日時の新しい順。 */
export async function listSlots(factory: IDBFactory = indexedDB): Promise<LoadedSlots> {
  const raw = await withStore<unknown[]>(factory, "readonly", (store) => store.getAll());
  const slots: SaveSlot[] = [];
  let unreadable = 0;
  for (const item of raw) {
    const parsed = SaveSlotSchema.safeParse(item);
    if (parsed.success) slots.push(parsed.data);
    else unreadable += 1;
  }
  slots.sort((a, b) => b.savedAt.localeCompare(a.savedAt) || a.id.localeCompare(b.id));
  return { slots, unreadable };
}

export async function putSlot(slot: SaveSlot, factory: IDBFactory = indexedDB): Promise<void> {
  const checked = SaveSlotSchema.parse(slot);
  await withStore(factory, "readwrite", (store) => store.put(checked));
}

export async function deleteSlot(id: string, factory: IDBFactory = indexedDB): Promise<void> {
  await withStore(factory, "readwrite", (store) => store.delete(id));
}
