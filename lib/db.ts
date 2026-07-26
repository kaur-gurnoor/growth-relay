import { Child, DonationRequest } from "./types";

const DB_NAME = "growth-relay";
const DB_VERSION = 1;
const CHILDREN_STORE = "children";
const REQUESTS_STORE = "donationRequests";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available in this browser."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(CHILDREN_STORE)) {
        db.createObjectStore(CHILDREN_STORE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(REQUESTS_STORE)) {
        db.createObjectStore(REQUESTS_STORE, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function runTransaction<T>(
  storeName: string,
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDatabase().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const request = work(store);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        tx.oncomplete = () => db.close();
      })
  );
}

function getAll<T>(storeName: string): Promise<T[]> {
  return runTransaction<T[]>(storeName, "readonly", (store) => store.getAll());
}

function put<T>(storeName: string, value: T): Promise<T> {
  return runTransaction(storeName, "readwrite", (store) => store.put(value)).then(() => value);
}

function remove(storeName: string, id: string): Promise<void> {
  return runTransaction(storeName, "readwrite", (store) => store.delete(id)).then(() => undefined);
}

export function getAllChildren(): Promise<Child[]> {
  return getAll<Child>(CHILDREN_STORE);
}

export function putChild(child: Child): Promise<Child> {
  return put(CHILDREN_STORE, child);
}

export function deleteChild(id: string): Promise<void> {
  return remove(CHILDREN_STORE, id);
}

export function getAllDonationRequests(): Promise<DonationRequest[]> {
  return getAll<DonationRequest>(REQUESTS_STORE);
}

export function putDonationRequest(request: DonationRequest): Promise<DonationRequest> {
  return put(REQUESTS_STORE, request);
}

export function deleteDonationRequest(id: string): Promise<void> {
  return remove(REQUESTS_STORE, id);
}
