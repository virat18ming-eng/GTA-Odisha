import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type {
  BeardStyleId,
  FestivalMode,
  HairStyleId,
  InventoryEntry,
  OutfitId,
  SaveData,
  TransactionRecord,
  VehicleType,
  WeatherMode,
} from './game/types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export interface CloudPlayerProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
}

export interface LeaderboardEntryData {
  uid: string;
  displayName: string;
  rankName: string;
  cash: number;
  xp: number;
  missionsDone: number;
  landmarksFound: number;
  stuntsCompleted: number;
}

export function subscribeToAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutPlayer(): Promise<void> {
  await signOut(auth);
}

function clampCoord(n: unknown, fallback: number): number {
  if (typeof n !== 'number' || !Number.isFinite(n)) return fallback;
  return Math.max(-250, Math.min(250, Math.round(n * 100) / 100));
}

export async function loadCloudPlayerSave(uid: string): Promise<SaveData | null> {
  const path = `players/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'players', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      version: 2,
      savedAt: new Date().toISOString(),
      cash: typeof d.cash === 'number' ? Math.max(0, Math.round(d.cash)) : 4500,
      bankBalance: typeof d.bankBalance === 'number' ? Math.max(0, Math.round(d.bankBalance)) : 6500,
      xp: typeof d.xp === 'number' ? Math.max(0, Math.round(d.xp)) : 0,
      playerX: clampCoord(d.playerX, 0),
      playerZ: clampCoord(d.playerZ, 14),
      activeOutfit: (['street', 'kurta', 'beach', 'tactical'].includes(d.activeOutfit)
        ? d.activeOutfit
        : 'street') as OutfitId,
      activeHair: (['classic', 'pompadour', 'buzz', 'long'].includes(d.activeHair)
        ? d.activeHair
        : 'classic') as HairStyleId,
      activeBeard: (['none', 'stubble', 'full'].includes(d.activeBeard)
        ? d.activeBeard
        : 'none') as BeardStyleId,
      ownedOutfits: Array.isArray(d.ownedOutfits) && d.ownedOutfits.length > 0 ? d.ownedOutfits : ['street'],
      ownedVehicles: Array.isArray(d.ownedVehicles) && d.ownedVehicles.length > 0 ? d.ownedVehicles : ['auto', 'bike'],
      ownedHouses: Array.isArray(d.ownedHouses) && d.ownedHouses.length > 0 ? d.ownedHouses : ['house_bbsr'],
      discoveredIds: Array.isArray(d.discoveredIds) ? d.discoveredIds : ['bhubaneswar'],
      completedMissionIds: Array.isArray(d.completedMissionIds) ? d.completedMissionIds : [],
      unlockedAchievements: Array.isArray(d.unlockedAchievements) ? d.unlockedAchievements : [],
      inventory: Array.isArray(d.inventory) ? (d.inventory as InventoryEntry[]) : [{ itemId: 'dahibara_aloo', qty: 2 }],
      transactions: Array.isArray(d.transactions) ? (d.transactions as TransactionRecord[]) : [],
      festivalMode: (d.festivalMode === 'rath_yatra' || d.festivalMode === 'diwali'
        ? d.festivalMode
        : 'none') as FestivalMode,
      timeOfDay: typeof d.timeOfDay === 'number' ? ((d.timeOfDay % 24) + 24) % 24 : 9.5,
      weather: (d.weather === 'monsoon' || d.weather === 'mist' ? d.weather : 'clear') as WeatherMode,
      stuntsCompleted: typeof d.stuntsCompleted === 'number' ? Math.max(0, Math.floor(d.stuntsCompleted)) : 0,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveCloudPlayerProgress(
  user: User,
  save: SaveData,
  rankName: string
): Promise<void> {
  if (!user.email || !user.emailVerified) return;

  const uid = user.uid;
  const displayName = (user.displayName || 'Arjun Mohanty').slice(0, 64);
  const photoURL = user.photoURL && user.photoURL.startsWith('https://') ? user.photoURL.slice(0, 512) : '';
  const stunts = Math.max(0, Math.floor(save.stuntsCompleted ?? 0));
  const safeTimeOfDay = ((save.timeOfDay % 24) + 24) % 24;

  const playerFields = {
    displayName,
    email: user.email.slice(0, 128),
    photoURL,
    cash: Math.max(0, Math.min(50000000, Math.round(save.cash))),
    bankBalance: Math.max(0, Math.min(50000000, Math.round(save.bankBalance))),
    xp: Math.max(0, Math.min(10000000, Math.round(save.xp))),
    playerX: clampCoord(save.playerX, 0),
    playerZ: clampCoord(save.playerZ, 14),
    activeOutfit: save.activeOutfit,
    activeHair: save.activeHair,
    activeBeard: save.activeBeard,
    ownedOutfits: save.ownedOutfits.slice(0, 12),
    ownedVehicles: (save.ownedVehicles as VehicleType[]).slice(0, 16),
    ownedHouses: save.ownedHouses.slice(0, 12),
    discoveredIds: save.discoveredIds.slice(0, 60),
    completedMissionIds: save.completedMissionIds.slice(0, 40),
    unlockedAchievements: save.unlockedAchievements.slice(0, 40),
    inventory: save.inventory.slice(0, 40).map((it) => ({
      itemId: String(it.itemId),
      qty: Math.max(0, Math.floor(it.qty)),
    })),
    transactions: save.transactions.slice(0, 30).map((tx) => ({
      id: String(tx.id),
      timestamp: String(tx.timestamp),
      label: String(tx.label),
      category: String(tx.category),
      amount: Math.round(tx.amount),
      account: String(tx.account),
    })),
    festivalMode: save.festivalMode,
    timeOfDay: safeTimeOfDay >= 24 ? 0 : safeTimeOfDay,
    weather: save.weather,
    stuntsCompleted: stunts,
    updatedAt: serverTimestamp(),
  };

  const playerPath = `players/${uid}`;
  const playerRef = doc(db, 'players', uid);
  try {
    const existingSnap = await getDoc(playerRef);
    if (existingSnap.exists()) {
      await updateDoc(playerRef, playerFields);
    } else {
      await setDoc(playerRef, {
        uid,
        ...playerFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, playerPath);
  }

  // Update public non-PII Odisha Street Leaderboard entry
  const lbPath = `leaderboard/${uid}`;
  const lbRef = doc(db, 'leaderboard', uid);
  const lbFields = {
    displayName,
    rankName: rankName.slice(0, 48),
    cash: Math.max(0, Math.min(100000000, Math.round(save.cash + save.bankBalance))),
    xp: Math.max(0, Math.min(10000000, Math.round(save.xp))),
    missionsDone: Math.min(100, save.completedMissionIds.length),
    landmarksFound: Math.min(100, save.discoveredIds.length),
    stuntsCompleted: stunts,
    updatedAt: serverTimestamp(),
  };
  try {
    const existingLb = await getDoc(lbRef);
    if (existingLb.exists()) {
      await updateDoc(lbRef, lbFields);
    } else {
      await setDoc(lbRef, { uid, ...lbFields });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, lbPath);
  }
}

export async function fetchTopOdishaLeaderboard(): Promise<LeaderboardEntryData[]> {
  if (!auth.currentUser) return [];
  const path = 'leaderboard';
  try {
    const q = query(collection(db, 'leaderboard'), orderBy('xp', 'desc'), limit(10));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        uid: String(d.uid ?? docSnap.id),
        displayName: String(d.displayName ?? 'Odisha Driver'),
        rankName: String(d.rankName ?? 'Odisha Rookie'),
        cash: typeof d.cash === 'number' ? d.cash : 0,
        xp: typeof d.xp === 'number' ? d.xp : 0,
        missionsDone: typeof d.missionsDone === 'number' ? d.missionsDone : 0,
        landmarksFound: typeof d.landmarksFound === 'number' ? d.landmarksFound : 0,
        stuntsCompleted: typeof d.stuntsCompleted === 'number' ? d.stuntsCompleted : 0,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}
