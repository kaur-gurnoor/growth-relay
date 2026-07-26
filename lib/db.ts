import { Child, DonationRequest, DonationMatch, DonorOffer, Scan } from "./types";

const DB_NAME = "growth-relay";
const DB_VERSION = 3;
const CHILDREN_STORE = "children";
const REQUESTS_STORE = "donationRequests";
const SCANS_STORE = "scans";
const OFFERS_STORE = "donorOffers";
const MATCHES_STORE = "donationMatches";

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
      if (!db.objectStoreNames.contains(SCANS_STORE)) {
        const scanStore = db.createObjectStore(SCANS_STORE, { keyPath: "id" });
        scanStore.createIndex("childId", "childId", { unique: false });
      }
      if (!db.objectStoreNames.contains(OFFERS_STORE)) {
        db.createObjectStore(OFFERS_STORE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(MATCHES_STORE)) {
        const matchStore = db.createObjectStore(MATCHES_STORE, { keyPath: "id" });
        matchStore.createIndex("donationRequestId", "donationRequestId", { unique: false });
        matchStore.createIndex("donorOfferId", "donorOfferId", { unique: false });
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

export function getAllScans(): Promise<Scan[]> {
  return getAll<Scan>(SCANS_STORE);
}

export function getScansForChild(childId: string): Promise<Scan[]> {
  return runTransaction<Scan[]>(SCANS_STORE, "readonly", (store) =>
    store.index("childId").getAll(childId)
  );
}

export function putScan(scan: Scan): Promise<Scan> {
  return put(SCANS_STORE, scan);
}

export function deleteScan(id: string): Promise<void> {
  return remove(SCANS_STORE, id);
}

export function getAllDonorOffers(): Promise<DonorOffer[]> {
  return getAll<DonorOffer>(OFFERS_STORE);
}

export function putDonorOffer(offer: DonorOffer): Promise<DonorOffer> {
  return put(OFFERS_STORE, offer);
}

export function deleteDonorOffer(id: string): Promise<void> {
  return remove(OFFERS_STORE, id);
}

export function getAllDonationMatches(): Promise<DonationMatch[]> {
  return getAll<DonationMatch>(MATCHES_STORE);
}

export function getMatchesForRequest(donationRequestId: string): Promise<DonationMatch[]> {
  return runTransaction<DonationMatch[]>(MATCHES_STORE, "readonly", (store) =>
    store.index("donationRequestId").getAll(donationRequestId)
  );
}

export function getMatchesForOffer(donorOfferId: string): Promise<DonationMatch[]> {
  return runTransaction<DonationMatch[]>(MATCHES_STORE, "readonly", (store) =>
    store.index("donorOfferId").getAll(donorOfferId)
  );
}

export function putDonationMatch(match: DonationMatch): Promise<DonationMatch> {
  return put(MATCHES_STORE, match);
}

export function deleteDonationMatch(id: string): Promise<void> {
  return remove(MATCHES_STORE, id);
}
