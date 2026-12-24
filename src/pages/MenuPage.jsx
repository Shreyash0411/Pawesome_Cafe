import { useEffect, useState, useCallback } from 'react';
import {
  createSeedState,
  isCloudSyncEnabled,
  loadMenuState,
  subscribeToLocalUpdates,
} from '../services/menuStore';
import { useTheme } from '../hooks/useTheme';
import DietaryBadge from '../components/DietaryBadge';
import ThemeToggle from '../components/ThemeToggle';

function MenuItemRow({ item, isAvailable }) {
  return (
    <li className={`menu-item ${!isAvailable ? 'menu-item--unavailable' : ''}`}>
      <div className="item-main">
        <span className="item-name-group">
          <span className="item-name">{item.name}</span>
          <DietaryBadge type={item.dietary} />
        </span>
        <span className="item-price">{item.price}/-</span>
      </div>
      {!isAvailable && (
        <div className="item-unavailable-note">Not available anymore</div>
      )}
    </li>
  );
}

export default function MenuPage() {
  const { theme, toggleTheme } = useTheme();
  const [menuState, setMenuState] = useState(() => createSeedState());
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const state = await loadMenuState();
    setMenuState(state);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
    const unsubscribe = subscribeToLocalUpdates((nextState) => {
      setMenuState(nextState);
    });

    let intervalId = null;
    if (isCloudSyncEnabled()) {
      intervalId = setInterval(refresh, 10000);
    }

    return () => {
      unsubscribe();
      if (intervalId) clearInterval(intervalId);
    };
  }, [refresh]);

  const categories = menuState.categories || [];
  const allItems = menuState.items || [];

  return (
    <div className="menu-page">
      <main className="menu-card">
        <div className="menu-top-bar">
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>

        <header className="menu-header">
          <h1 className="menu-title">Menu</h1>
        </header>

        {loading ? (
          <p className="menu-loading">Loading menu…</p>
        ) : categories.length === 0 || allItems.length === 0 ? (
          <p className="menu-loading">
            Menu is being updated. Please check back shortly.
          </p>
        ) : (
          <div className="menu-grid">
            {categories.map((category) => {
              const catItems = allItems.filter(
                (item) => item.category === category.id
              );
              if (catItems.length === 0) return null;

              const subcats = category.subcategories || [];
              const uncategorizedItems = catItems.filter(
                (item) => !item.subcategory || !subcats.some((s) => s.id === item.subcategory)
              );

              return (
                <section key={category.id} className="menu-section">
                  <h2 className="category-title">{category.name}</h2>

                  {uncategorizedItems.length > 0 && (
                    <ul className="item-list">
                      {uncategorizedItems.map((item) => (
                        <MenuItemRow
                          key={item.id}
                          item={item}
                          isAvailable={menuState.availability?.[item.id] !== false}
                        />
                      ))}
                    </ul>
                  )}

                  {subcats.map((sub) => {
                    const subItems = catItems.filter(
                      (item) => item.subcategory === sub.id
                    );
                    if (subItems.length === 0) return null;

                    return (
                      <div key={sub.id} className="subcategory-block">
                        <h3 className="subcategory-title">{sub.name}</h3>
                        <ul className="item-list">
                          {subItems.map((item) => (
                            <MenuItemRow
                              key={item.id}
                              item={item}
                              isAvailable={
                                menuState.availability?.[item.id] !== false
                              }
                            />
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </section>
              );
            })}
          </div>
        )}

        <footer className="menu-footer">
          <span className="menu-footer-note">Prices in INR</span>
        </footer>
      </main>
    </div>
  );
}
