import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ADMIN_PIN } from '../data/menu';
import {
  createSeedState,
  isCloudSyncEnabled,
  loadMenuState,
  saveMenuState,
  subscribeToLocalUpdates,
} from '../services/menuStore';
import { useTheme } from '../hooks/useTheme';
import DietaryBadge from '../components/DietaryBadge';
import ThemeToggle from '../components/ThemeToggle';

const SESSION_AUTH_KEY = 'cafe_admin_authed';

function slugify(text) {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'item'
  );
}

export default function AdminPage() {
  const { theme, toggleTheme } = useTheme();
  const [authed, setAuthed] = useState(
    () => sessionStorage.getItem(SESSION_AUTH_KEY) === 'true'
  );
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [menuState, setMenuState] = useState(() => createSeedState());
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // Panel toggles
  const [activePanel, setActivePanel] = useState(null); // 'item' | 'categories' | null

  // Add / Edit Item form state
  const [editingItemId, setEditingItemId] = useState(null);
  const [itemName, setItemName] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemCategory, setItemCategory] = useState('');
  const [itemSubcategory, setItemSubcategory] = useState('');
  const [itemDietary, setItemDietary] = useState('none');

  // Category & Subcategory form state
  const [newCategoryName, setNewCategoryName] = useState('');
  const [subParentCategoryId, setSubParentCategoryId] = useState('');
  const [newSubcategoryName, setNewSubcategoryName] = useState('');

  const refresh = useCallback(async () => {
    const state = await loadMenuState();
    setMenuState(state);
  }, []);

  useEffect(() => {
    if (!authed) return;
    refresh();
    return subscribeToLocalUpdates((nextState) => setMenuState(nextState));
  }, [authed, refresh]);

  // Keep default category selections valid when categories change
  useEffect(() => {
    const firstCatId = menuState.categories[0]?.id || '';
    if (!itemCategory || !menuState.categories.some((c) => c.id === itemCategory)) {
      setItemCategory(firstCatId);
      setItemSubcategory('');
    }
    if (
      !subParentCategoryId ||
      !menuState.categories.some((c) => c.id === subParentCategoryId)
    ) {
      setSubParentCategoryId(firstCatId);
    }
  }, [menuState.categories, itemCategory, subParentCategoryId]);

  const handlePinSubmit = (e) => {
    e.preventDefault();
    if (pinInput.trim() === String(ADMIN_PIN)) {
      sessionStorage.setItem(SESSION_AUTH_KEY, 'true');
      setAuthed(true);
      setPinError('');
    } else {
      setPinError('Incorrect PIN. Please try again.');
    }
  };

  const persistState = async (nextState, message) => {
    setSaving(true);
    setMenuState(nextState);
    try {
      const saved = await saveMenuState(nextState);
      setMenuState(saved);
      setStatusMessage(message);
    } catch (err) {
      setStatusMessage(`Save failed: ${err.message}`);
    } finally {
      setSaving(false);
      setTimeout(() => setStatusMessage(''), 2500);
    }
  };

  const toggleItemAvailability = (itemId) => {
    const currentlyAvailable = menuState.availability?.[itemId] !== false;
    const nextAvailability = { ...menuState.availability };
    if (currentlyAvailable) {
      nextAvailability[itemId] = false;
    } else {
      delete nextAvailability[itemId];
    }

    persistState(
      { ...menuState, availability: nextAvailability },
      currentlyAvailable ? 'Marked as not available' : 'Marked as available'
    );
  };

  const markAllAvailable = () => {
    persistState(
      { ...menuState, availability: {} },
      'All items marked available'
    );
  };

  const openAddItemForm = () => {
    setEditingItemId(null);
    setItemName('');
    setItemPrice('');
    setItemCategory(menuState.categories[0]?.id || '');
    setItemSubcategory('');
    setItemDietary('none');
    setActivePanel((prev) => (prev === 'item' && !editingItemId ? null : 'item'));
  };

  const openEditItemForm = (item) => {
    setEditingItemId(item.id);
    setItemName(item.name);
    setItemPrice(String(item.price));
    setItemCategory(item.category);
    setItemSubcategory(item.subcategory || '');
    setItemDietary(item.dietary || 'none');
    setActivePanel('item');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveItem = (e) => {
    e.preventDefault();
    const trimmedName = itemName.trim();
    const parsedPrice = Number(itemPrice);
    if (!trimmedName || !parsedPrice || parsedPrice <= 0 || !itemCategory) return;

    if (editingItemId) {
      const nextItems = menuState.items.map((item) =>
        item.id === editingItemId
          ? {
              ...item,
              name: trimmedName,
              price: parsedPrice,
              category: itemCategory,
              subcategory: itemSubcategory,
              dietary: itemDietary,
            }
          : item
      );
      persistState({ ...menuState, items: nextItems }, `Updated "${trimmedName}"`);
    } else {
      const newItem = {
        id: `${slugify(trimmedName)}-${Date.now()}`,
        category: itemCategory,
        subcategory: itemSubcategory,
        name: trimmedName,
        price: parsedPrice,
        dietary: itemDietary,
      };
      persistState(
        { ...menuState, items: [...menuState.items, newItem] },
        `Added "${trimmedName}"`
      );
    }

    setEditingItemId(null);
    setItemName('');
    setItemPrice('');
    setItemSubcategory('');
    setItemDietary('none');
    setActivePanel(null);
  };

  const handleDeleteItem = (item) => {
    if (!window.confirm(`Remove "${item.name}" from the menu?`)) return;
    const nextItems = menuState.items.filter((i) => i.id !== item.id);
    const nextAvailability = { ...menuState.availability };
    delete nextAvailability[item.id];

    persistState(
      { ...menuState, items: nextItems, availability: nextAvailability },
      `Removed "${item.name}"`
    );
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    const id = `${slugify(trimmed)}-${Date.now().toString().slice(-4)}`;
    const nextCategories = [
      ...menuState.categories,
      { id, name: trimmed, subcategories: [] },
    ];
    persistState(
      { ...menuState, categories: nextCategories },
      `Added category "${trimmed}"`
    );
    setNewCategoryName('');
  };

  const handleDeleteCategory = (cat) => {
    const count = menuState.items.filter((i) => i.category === cat.id).length;
    const msg =
      count > 0
        ? `Delete "${cat.name}" and its ${count} item(s)?`
        : `Delete category "${cat.name}"?`;
    if (!window.confirm(msg)) return;

    const nextCategories = menuState.categories.filter((c) => c.id !== cat.id);
    const nextItems = menuState.items.filter((i) => i.category !== cat.id);
    if (selectedCategory === cat.id) setSelectedCategory('all');

    persistState(
      { ...menuState, categories: nextCategories, items: nextItems },
      `Deleted category "${cat.name}"`
    );
  };

  const handleAddSubcategory = (e) => {
    e.preventDefault();
    const trimmed = newSubcategoryName.trim();
    if (!trimmed || !subParentCategoryId) return;
    const subId = `${slugify(trimmed)}-${Date.now().toString().slice(-4)}`;

    const nextCategories = menuState.categories.map((cat) =>
      cat.id === subParentCategoryId
        ? {
            ...cat,
            subcategories: [...(cat.subcategories || []), { id: subId, name: trimmed }],
          }
        : cat
    );
    persistState(
      { ...menuState, categories: nextCategories },
      `Added subcategory "${trimmed}"`
    );
    setNewSubcategoryName('');
  };

  const handleDeleteSubcategory = (catId, sub) => {
    if (
      !window.confirm(
        `Delete subcategory "${sub.name}"? Items in it will remain under the main category.`
      )
    ) {
      return;
    }

    const nextCategories = menuState.categories.map((cat) =>
      cat.id === catId
        ? {
            ...cat,
            subcategories: (cat.subcategories || []).filter((s) => s.id !== sub.id),
          }
        : cat
    );
    const nextItems = menuState.items.map((item) =>
      item.category === catId && item.subcategory === sub.id
        ? { ...item, subcategory: '' }
        : item
    );

    persistState(
      { ...menuState, categories: nextCategories, items: nextItems },
      `Removed subcategory "${sub.name}"`
    );
  };

  const handleRestoreDefaults = () => {
    if (
      !window.confirm(
        'Restore the original starter menu? This will replace any custom categories/items.'
      )
    ) {
      return;
    }
    persistState(createSeedState(), 'Restored starter menu');
  };

  if (!authed) {
    return (
      <div className="admin-page">
        <div className="pin-card">
          <div className="pin-top-row">
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
          <h1>Admin Access</h1>
          <p className="pin-subtitle">
            Enter the staff PIN to manage menu availability.
          </p>
          <form onSubmit={handlePinSubmit} className="pin-form">
            <input
              type="password"
              inputMode="numeric"
              placeholder="Enter PIN (default: 1234)"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              className="admin-input"
              autoFocus
            />
            {pinError && <p className="pin-error">{pinError}</p>}
            <button type="submit" className="btn btn-primary">
              Unlock Admin
            </button>
          </form>
          <Link to="/" className="back-link">
            ← Back to Guest Menu
          </Link>
        </div>
      </div>
    );
  }

  const allItems = menuState.items || [];
  const unavailableCount = allItems.filter(
    (item) => menuState.availability?.[item.id] === false
  ).length;
  const availableCount = allItems.length - unavailableCount;

  const filteredItems = allItems.filter((item) => {
    const matchesCategory =
      selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch = item.name
      .toLowerCase()
      .includes(search.trim().toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const selectedCatObj = menuState.categories.find((c) => c.id === itemCategory);
  const availableSubcategories = selectedCatObj?.subcategories || [];

  return (
    <div className="admin-page">
      <div className="admin-container">
        <header className="admin-header">
          <div>
            <h1>Menu Admin</h1>
            <p className="sync-badge">
              {isCloudSyncEnabled() ? (
                <span className="sync-dot--cloud">
                  ● Cloud Sync Active (QR Live)
                </span>
              ) : (
                <span className="sync-dot--local">
                  ● Local Mode (this browser only)
                </span>
              )}
            </p>
          </div>
          <div className="admin-header-actions">
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            <Link to="/" className="btn btn-secondary">
              View Guest Menu
            </Link>
          </div>
        </header>

        <section className="admin-stats">
          <div className="stat-pill stat-pill--ok">
            <strong>{availableCount}</strong> Available
          </div>
          <div className="stat-pill stat-pill--out">
            <strong>{unavailableCount}</strong> Unavailable
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={openAddItemForm}
          >
            {activePanel === 'item' && !editingItemId ? 'Close Form' : '+ Add Item'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              setActivePanel((prev) =>
                prev === 'categories' ? null : 'categories'
              )
            }
          >
            {activePanel === 'categories'
              ? 'Close Categories'
              : 'Categories & Subcategories'}
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={markAllAvailable}
            disabled={unavailableCount === 0 || saving}
          >
            Reset All Available
          </button>
        </section>

        {statusMessage && <div className="status-toast">{statusMessage}</div>}

        {activePanel === 'item' && (
          <form onSubmit={handleSaveItem} className="add-item-card">
            <h2>{editingItemId ? 'Edit Menu Item' : 'Add New Menu Item'}</h2>
            <div className="add-item-grid">
              <input
                type="text"
                placeholder="Item name (e.g. Iced Matcha)"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                className="admin-input"
                required
              />
              <input
                type="number"
                placeholder="Price (e.g. 180)"
                min="1"
                value={itemPrice}
                onChange={(e) => setItemPrice(e.target.value)}
                className="admin-input"
                required
              />
              <select
                value={itemCategory}
                onChange={(e) => {
                  setItemCategory(e.target.value);
                  setItemSubcategory('');
                }}
                className="admin-input"
              >
                {menuState.categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <select
                value={itemSubcategory}
                onChange={(e) => setItemSubcategory(e.target.value)}
                className="admin-input"
              >
                <option value="">No Subcategory</option>
                {availableSubcategories.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
              <select
                value={itemDietary}
                onChange={(e) => setItemDietary(e.target.value)}
                className="admin-input"
              >
                <option value="none">No Dietary Tag</option>
                <option value="veg">Veg</option>
                <option value="egg">Contains Egg</option>
                <option value="non-veg">Non-Veg</option>
              </select>
            </div>
            <div className="add-item-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setActivePanel(null);
                  setEditingItemId(null);
                }}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {editingItemId ? 'Update Item' : 'Save Item'}
              </button>
            </div>
          </form>
        )}

        {activePanel === 'categories' && (
          <div className="add-item-card">
            <h2>Manage Categories & Subcategories</h2>
            <div className="cat-forms-grid">
              <form onSubmit={handleAddCategory} className="inline-form">
                <input
                  type="text"
                  placeholder="New category (e.g. Desserts)"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="admin-input"
                  required
                />
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  + Category
                </button>
              </form>

              <form onSubmit={handleAddSubcategory} className="inline-form">
                <select
                  value={subParentCategoryId}
                  onChange={(e) => setSubParentCategoryId(e.target.value)}
                  className="admin-input"
                >
                  {menuState.categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      Under: {cat.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="New subcategory (e.g. Frappuccinos)"
                  value={newSubcategoryName}
                  onChange={(e) => setNewSubcategoryName(e.target.value)}
                  className="admin-input"
                  required
                />
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  + Subcategory
                </button>
              </form>
            </div>

            <div className="cat-manage-list">
              {menuState.categories.map((cat) => (
                <div key={cat.id} className="cat-manage-row">
                  <div className="cat-manage-main">
                    <strong>{cat.name}</strong>
                    <button
                      type="button"
                      className="btn-delete"
                      onClick={() => handleDeleteCategory(cat)}
                      title={`Delete ${cat.name}`}
                    >
                      ✕
                    </button>
                  </div>
                  {(cat.subcategories || []).length > 0 && (
                    <div className="subcat-chips">
                      {cat.subcategories.map((sub) => (
                        <span key={sub.id} className="subcat-chip">
                          {sub.name}
                          <button
                            type="button"
                            onClick={() => handleDeleteSubcategory(cat.id, sub)}
                            aria-label={`Remove ${sub.name}`}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <section className="admin-controls">
          <input
            type="search"
            placeholder="Search menu items…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="admin-input search-input"
          />
          <div className="category-pills">
            <button
              type="button"
              className={`pill ${selectedCategory === 'all' ? 'pill--active' : ''}`}
              onClick={() => setSelectedCategory('all')}
            >
              All
            </button>
            {menuState.categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`pill ${selectedCategory === cat.id ? 'pill--active' : ''}`}
                onClick={() => setSelectedCategory(cat.id)}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </section>

        <section className="admin-list">
          {menuState.categories.length === 0 && (
            <div className="add-item-card">
              <p className="pin-subtitle" style={{ margin: 0 }}>
                Your menu is currently blank. Click{' '}
                <strong>Categories &amp; Subcategories</strong> above to create
                your first category, then click <strong>+ Add Item</strong>!
              </p>
            </div>
          )}
          {menuState.categories.map((category) => {
            const items = filteredItems.filter(
              (item) => item.category === category.id
            );
            if (items.length === 0) return null;

            const subcatMap = new Map(
              (category.subcategories || []).map((s) => [s.id, s.name])
            );

            return (
              <div key={category.id} className="admin-category-group">
                <h2 className="admin-category-title">{category.name}</h2>
                <div className="admin-items-grid">
                  {items.map((item) => {
                    const isAvailable = menuState.availability?.[item.id] !== false;
                    const subName = item.subcategory
                      ? subcatMap.get(item.subcategory)
                      : null;

                    return (
                      <div
                        key={item.id}
                        className={`admin-item-row ${!isAvailable ? 'admin-item-row--off' : ''}`}
                      >
                        <div className="admin-item-info">
                          <div className="admin-item-name">
                            <span>{item.name}</span>
                            <DietaryBadge type={item.dietary} />
                            {subName && (
                              <span className="subcat-badge">{subName}</span>
                            )}
                          </div>
                          <div className="admin-item-meta">
                            <span>{item.price}/-</span>
                            {!isAvailable && (
                              <span className="unavailable-pill">
                                Not available anymore
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="admin-item-actions">
                          <button
                            type="button"
                            className="btn-icon"
                            onClick={() => openEditItemForm(item)}
                            title="Edit item"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn-delete"
                            onClick={() => handleDeleteItem(item)}
                            title="Delete item"
                          >
                            ✕
                          </button>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={isAvailable}
                            onClick={() => toggleItemAvailability(item.id)}
                            className={`toggle-btn ${isAvailable ? 'toggle-btn--on' : 'toggle-btn--off'}`}
                          >
                            <span className="toggle-knob" />
                            <span className="toggle-label">
                              {isAvailable ? 'Available' : 'Unavailable'}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>

        <footer className="admin-footer">
          <button
            type="button"
            className="btn-link-muted"
            onClick={handleRestoreDefaults}
          >
            Restore Original Starter Menu
          </button>
        </footer>
      </div>
    </div>
  );
}
