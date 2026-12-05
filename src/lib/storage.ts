import { openDB, IDBPDatabase } from "idb";
import { WalkRecord } from "./types";
import { getLocalDateString } from "./geo";

const DB_NAME = "touchgrass-db";
const DB_VERSION = 1;
const STORE_WALKS = "walks";

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_WALKS)) {
          const store = db.createObjectStore(STORE_WALKS, { keyPath: "id" });
          store.createIndex("by-date", "date");
        }
      },
    });
  }
  return dbPromise;
}

export async function saveWalkLocal(walk: WalkRecord): Promise<void> {
  const db = await getDb();
  await db.put(STORE_WALKS, walk);
  // Notify listeners (e.g. AppShell streak counter)
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("touchgrass:walks-updated"));
  }
}

export async function getAllWalksLocal(): Promise<WalkRecord[]> {
  if (typeof window === "undefined") return [];
  const db = await getDb();
  const all = (await db.getAll(STORE_WALKS)) as WalkRecord[];
  return all.sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export async function getTodayWalkLocal(
  dateStr = getLocalDateString()
): Promise<WalkRecord | null> {
  const all = await getAllWalksLocal();
  return all.find((w) => w.date === dateStr) ?? null;
}

export async function deleteWalkLocal(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(STORE_WALKS, id);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("touchgrass:walks-updated"));
  }
}

/** Calculate current daily streak from completed walks */
export function calculateStreak(walks: WalkRecord[]): {
  current: number;
  longest: number;
  totalCompleted: number;
  totalMeters: number;
} {
  const completed = walks.filter((w) => w.status === "completed");
  const totalCompleted = completed.length;
  const totalMeters = completed.reduce(
    (sum, w) => sum + (w.distance_walked_m ?? 0),
    0
  );

  const uniqueDates = Array.from(new Set(completed.map((w) => w.date))).sort(
    (a, b) => (a > b ? -1 : 1)
  );

  if (uniqueDates.length === 0) {
    return { current: 0, longest: 0, totalCompleted: 0, totalMeters: 0 };
  }

  const today = getLocalDateString();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getLocalDateString(yesterdayDate);

  // Helper to get previous calendar day YYYY-MM-DD
  const prevDay = (dateStr: string): string => {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() - 1);
    return getLocalDateString(dt);
  };

  let current = 0;
  if (uniqueDates[0] === today || uniqueDates[0] === yesterday) {
    current = 1;
    let cursor = uniqueDates[0];
    for (let i = 1; i < uniqueDates.length; i++) {
      if (uniqueDates[i] === prevDay(cursor)) {
        current++;
        cursor = uniqueDates[i];
      } else {
        break;
      }
    }
  }

  let longest = 1;
  let run = 1;
  for (let i = 1; i < uniqueDates.length; i++) {
    if (uniqueDates[i] === prevDay(uniqueDates[i - 1])) {
      run++;
      longest = Math.max(longest, run);
    } else {
      run = 1;
    }
  }

  return { current, longest, totalCompleted, totalMeters };
}
