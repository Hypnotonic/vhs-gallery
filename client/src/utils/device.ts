/**
 * Photos and music of those who keep them on their own device. The browser
 * has a database for this (IndexedDB); every account gets one of its own.
 * The server knows only the ids, so nothing here can be downloaded again.
 */

const FILES = "files";
/** Id → when it was deleted. Like on the server, there is an hour to undo. */
const TRASH = "trash";
const HOUR = 3_600_000;
const nameOf = (accountId: string) => `vhs-${accountId}`;

/** What went wrong on this device, in words for the person. */
export class DeviceError extends Error {
  constructor(cause?: unknown) {
    const full =
      cause instanceof DOMException && cause.name === "QuotaExceededError";
    super(
      full
        ? "This device has no room left. Free some space and try again."
        : "This browser can’t keep files here. A private window or its settings may forbid it.",
      { cause },
    );
    this.name = "DeviceError";
  }
}

const opened = new Map<string, Promise<IDBDatabase>>();

function open(accountId: string): Promise<IDBDatabase> {
  const known = opened.get(accountId);
  if (known) return known;
  const forget = () => opened.delete(accountId);
  const opening = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(nameOf(accountId), 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(FILES);
      request.result.createObjectStore(TRASH);
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      // Another tab deletes the account, or the browser closed it by itself
      db.onversionchange = () => {
        db.close();
        forget();
      };
      db.onclose = forget;
      resolve(db);
    };
  });
  opened.set(accountId, opening);
  opening.catch(forget);
  return opening;
}

/** Everything inside happens together or not at all. */
async function change(
  accountId: string,
  work: (files: IDBObjectStore, trash: IDBObjectStore) => void,
): Promise<void> {
  try {
    const db = await open(accountId);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([FILES, TRASH], "readwrite");
      tx.oncomplete = () => resolve();
      tx.onerror = tx.onabort = () => reject(tx.error);
      work(tx.objectStore(FILES), tx.objectStore(TRASH));
    });
  } catch (error) {
    throw new DeviceError(error);
  }
}

const allOf = (id: string) => IDBKeyRange.bound(`${id}/`, `${id}/\uffff`);

/** All versions of one photo, or a song; `draft` is not on a tape yet. */
export async function saveFiles(
  accountId: string,
  id: string,
  versions: Record<string, Blob>,
  draft = false,
): Promise<void> {
  await askToStay();
  await change(accountId, (files, trash) => {
    for (const [version, blob] of Object.entries(versions)) {
      files.put(blob, `${id}/${version}`);
    }
    if (draft) trash.put(Date.now(), id);
  });
}

/** An address for <img> and <audio>, or nothing if it is not on this device. */
export async function fileUrl(
  accountId: string,
  id: string,
  version: string,
): Promise<string | null> {
  try {
    const db = await open(accountId);
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const request = db
        .transaction(FILES)
        .objectStore(FILES)
        .get(`${id}/${version}`);
      request.onsuccess = () => resolve(request.result as Blob | undefined);
      request.onerror = () => reject(request.error);
    });
    return blob ? URL.createObjectURL(blob) : null;
  } catch {
    return null;
  }
}

export const dropFiles = (accountId: string, id: string) =>
  change(accountId, (files, trash) => {
    files.delete(allOf(id));
    trash.delete(id);
  });

/** Deleted things stay for an hour, so that Undo works. */
export const trashFiles = (accountId: string, ids: string[]) =>
  change(accountId, (_, trash) => {
    for (const id of ids) trash.put(Date.now(), id);
  });
export const restoreFiles = (accountId: string, ids: string[]) =>
  change(accountId, (_, trash) => {
    for (const id of ids) trash.delete(id);
  });

/** Removes for good what was deleted more than an hour ago. */
export const emptyTrash = (accountId: string, now = Date.now()) =>
  change(accountId, (files, trash) => {
    trash.openCursor().onsuccess = (event) => {
      const cursor = (event.target as IDBRequest<IDBCursorWithValue | null>)
        .result;
      if (!cursor) return;
      if ((cursor.value as number) < now - HOUR) {
        files.delete(allOf(cursor.key as string));
        cursor.delete();
      }
      cursor.continue();
    };
  });

/** Together with the account. */
export async function eraseDevice(accountId: string): Promise<void> {
  const db = await opened.get(accountId)?.catch(() => undefined);
  db?.close();
  opened.delete(accountId);
  await new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase(nameOf(accountId));
    request.onsuccess = request.onerror = request.onblocked = () => resolve();
  });
}

/** Asks the browser not to clear these files when the disk gets full. */
export async function askToStay(): Promise<void> {
  try {
    if (!(await navigator.storage.persisted())) {
      await navigator.storage.persist();
    }
  } catch {
    // An old browser: the files are still kept, only without the promise
  }
}

/** Whether files can be kept here at all; a private window may forbid it. */
export async function canKeepFiles(): Promise<boolean> {
  try {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open("vhs-check", 1);
      request.onsuccess = () => {
        request.result.close();
        indexedDB.deleteDatabase("vhs-check");
        resolve();
      };
      request.onerror = () => reject(request.error);
    });
    return true;
  } catch {
    return false;
  }
}
