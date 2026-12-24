/**
 * Centralized, update-friendly menu configuration.
 *
 * Currently blank so you can build your menu directly from `/bossMode`
 * or add starter categories and items here before deploying.
 *
 * Example Category:
 *   { id: 'hot-beverages', name: 'Hot Beverages', subcategories: [] }
 *
 * Example Item:
 *   { id: 'hot-espresso', category: 'hot-beverages', subcategory: '', name: 'Espresso', price: 90, dietary: 'none' }
 *   // dietary options: 'none' | 'veg' | 'egg' | 'non-veg'
 */

export const ADMIN_PIN = import.meta.env.VITE_ADMIN_PIN || '1234';

export const MENU_CATEGORIES = [];

export const MENU_ITEMS = [];
