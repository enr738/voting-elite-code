"use client";

const STORAGE_KEY = "elite_voter_id";
const DB_NAME = "EliteVotingDB";
const STORE_NAME = "voter_store";
const DB_VERSION = 1;

/**
 * Open or create the IndexedDB store for voter identification
 */
function openIndexedDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      return reject(new Error("IndexedDB not supported"));
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event: any) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "key" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Get voter_id from IndexedDB
 */
export async function getVoterIdFromIndexedDB(): Promise<string | null> {
  try {
    const db = await openIndexedDB();
    return new Promise((resolve) => {
      const transaction = db.transaction([STORE_NAME], "readonly");
      const store = transaction.objectStore(STORE_NAME);
      const req = store.get("voter_id");

      req.onsuccess = () => {
        resolve(req.result ? req.result.value : null);
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

/**
 * Save voter_id into IndexedDB
 */
export async function saveVoterIdToIndexedDB(voterId: string): Promise<boolean> {
  try {
    const db = await openIndexedDB();
    return new Promise((resolve) => {
      const transaction = db.transaction([STORE_NAME], "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      store.put({ key: "voter_id", value: voterId, updatedAt: Date.now() });

      transaction.oncomplete = () => resolve(true);
      transaction.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}

/**
 * Synchronize and mirror voter_id across LocalStorage and IndexedDB
 * If one is missing but another exists, automatically restore the missing one.
 */
export async function syncClientVoterId(serverVoterId?: string | null): Promise<string | null> {
  if (typeof window === "undefined") return null;

  // 1. Check LocalStorage
  let localId: string | null = null;
  try {
    localId = localStorage.getItem(STORAGE_KEY);
  } catch {
    // localStorage might be blocked in strict private browsing
  }

  // 2. Check IndexedDB
  const idbId = await getVoterIdFromIndexedDB();

  // 3. Determine best existing voter_id
  const resolvedId = localId || idbId || serverVoterId || null;

  if (resolvedId) {
    // Restore to LocalStorage if missing
    if (!localId) {
      try {
        localStorage.setItem(STORAGE_KEY, resolvedId);
      } catch {}
    }

    // Restore to IndexedDB if missing
    if (!idbId) {
      await saveVoterIdToIndexedDB(resolvedId);
    }
  }

  return resolvedId;
}

/**
 * Get current client voter_id from LocalStorage or IndexedDB
 */
export async function getClientVoterId(): Promise<string | null> {
  if (typeof window === "undefined") return null;

  try {
    const localId = localStorage.getItem(STORAGE_KEY);
    if (localId) return localId;
  } catch {}

  return await getVoterIdFromIndexedDB();
}
