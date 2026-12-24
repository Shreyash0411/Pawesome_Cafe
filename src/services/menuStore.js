import { MENU_CATEGORIES, MENU_ITEMS } from '../data/menu';

/**
 * Storage & sync adapter for the full editable menu (categories, subcategories, items, availability).
 *
 * - Seeds from `src/data/menu.js` on first run so the owner can manage everything from `/admin`
 *   without touching code.
 * - Uses `localStorage` + `BroadcastChannel` by default (Local Mode).
 * - Uses Firebase Firestore REST API when `VITE_FIREBASE_PROJECT_ID` is set (Cloud Sync Mode).
 */

const LOCAL_STORAGE_KEY = 'cafe_menu_state_v1';
const CHANNEL_NAME = 'cafe_menu_sync';
const FIREBASE_PROJECT_ID = import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim();
const FIREBASE_DOC_PATH = 'menu_state/current';

export function createSeedState() {
  return {
    categories: MENU_CATEGORIES.map((c) => ({
      ...c,
      subcategories: Array.isArray(c.subcategories) ? c.subcategories : [],
    })),
    items: MENU_ITEMS.map((item) => ({
      ...item,
      subcategory: item.subcategory || '',
    })),
    availability: {},
    updatedAt: null,
  };
}

function normalizeState(parsed) {
  const seed = createSeedState();
  if (!parsed || typeof parsed !== 'object') return seed;

  const categories = Array.isArray(parsed.categories)
    ? parsed.categories.map((c) => ({
        ...c,
        subcategories: Array.isArray(c.subcategories) ? c.subcategories : [],
      }))
    : seed.categories;

  // Migrate legacy { customItems } format seamlessly if present
  const items = Array.isArray(parsed.items)
    ? parsed.items.map((item) => ({
        ...item,
        subcategory: item.subcategory || '',
      }))
    : [
        ...seed.items,
        ...(Array.isArray(parsed.customItems) ? parsed.customItems : []),
      ];

  return {
    categories,
    items,
    availability: parsed.availability || {},
    updatedAt: parsed.updatedAt || null,
  };
}

export function isCloudSyncEnabled() {
  return Boolean(FIREBASE_PROJECT_ID);
}

function getFirestoreUrl() {
  return `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/${FIREBASE_DOC_PATH}`;
}

function encodeFirestoreState(state) {
  return {
    fields: {
      payload: {
        stringValue: JSON.stringify(state),
      },
    },
  };
}

function decodeFirestoreState(doc) {
  const raw = doc?.fields?.payload?.stringValue;
  if (!raw) return createSeedState();
  try {
    return normalizeState(JSON.parse(raw));
  } catch {
    return createSeedState();
  }
}

export async function loadMenuState() {
  if (isCloudSyncEnabled()) {
    try {
      const res = await fetch(getFirestoreUrl());
      if (res.status === 404) {
        return createSeedState();
      }
      if (!res.ok) {
        throw new Error(`Firestore read failed (${res.status})`);
      }
      const doc = await res.json();
      const state = decodeFirestoreState(doc);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
      return state;
    } catch (err) {
      console.warn('Cloud sync read failed, falling back to local cache:', err);
    }
  }

  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return createSeedState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return createSeedState();
  }
}

export async function saveMenuState(nextState) {
  const stateToSave = {
    ...normalizeState(nextState),
    updatedAt: new Date().toISOString(),
  };

  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(stateToSave));

  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.postMessage(stateToSave);
    channel.close();
  }

  if (isCloudSyncEnabled()) {
    const res = await fetch(getFirestoreUrl(), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(encodeFirestoreState(stateToSave)),
    });
    if (!res.ok) {
      throw new Error(`Cloud sync save failed (${res.status})`);
    }
  }

  return stateToSave;
}

export function subscribeToLocalUpdates(onUpdate) {
  const handleStorage = (e) => {
    if (e.key === LOCAL_STORAGE_KEY && e.newValue) {
      try {
        onUpdate(normalizeState(JSON.parse(e.newValue)));
      } catch {
        // ignore malformed storage event
      }
    }
  };

  window.addEventListener('storage', handleStorage);

  let channel = null;
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (e) => {
      if (e.data) onUpdate(normalizeState(e.data));
    };
  }

  return () => {
    window.removeEventListener('storage', handleStorage);
    if (channel) channel.close();
  };
}
