/**
 * Canonical Business Directory Category Engine
 * Automatically merges verified defaults, Admin-created custom categories,
 * and auto-discovered categories from live business listings so any new or
 * custom category appears everywhere without manual code edits.
 */

export const DEFAULT_DIRECTORY_CATEGORIES = [
  'Dining & Coffee',
  'Health & Wellness',
  'Legal & Financial',
  'Retail & Gifts',
  'Fitness & Recreation',
  'Professional Services',
  'Arts & Creative',
  'Community & Non-Profit',
  'Education & Campus',
  'Faith & Spiritual',
  'Media & Publications'
];

export const CUSTOM_CATEGORY_SENTINEL = '__custom_category__';

export function normalizeCategoryLabel(raw) {
  return String(raw || '').trim().replace(/\s+/g, ' ');
}

export function buildDirectoryCategories({
  businesses = [],
  savedCategories = [],
  extraCategory = '',
  includeAll = false
} = {}) {
  const result = [];
  const seen = new Set();

  const add = (raw) => {
    const clean = normalizeCategoryLabel(raw);
    if (!clean) return;
    const key = clean.toLowerCase();
    if (key === 'all' || key === 'all categories' || key === CUSTOM_CATEGORY_SENTINEL) return;
    if (seen.has(key)) return;
    seen.add(key);
    result.push(clean);
  };

  for (const cat of DEFAULT_DIRECTORY_CATEGORIES) add(cat);
  if (Array.isArray(savedCategories)) {
    for (const cat of savedCategories) add(cat);
  }
  if (Array.isArray(businesses)) {
    for (const biz of businesses) {
      if (biz && typeof biz === 'object' && biz.category) {
        add(biz.category);
      }
    }
  }
  if (extraCategory) add(extraCategory);

  return includeAll ? ['All', ...result] : result;
}
