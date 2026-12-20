import { createContext, lazy, Suspense, useContext, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { api, setUnauthorizedHandler } from './api';
import { BottomNav, Spinner, ToastProvider } from './components/ui';
import Login from './pages/Login';
import Book from './pages/Book';

const Recipe = lazy(() => import('./pages/Recipe'));
const RecipeEdit = lazy(() => import('./pages/RecipeEdit'));
const Add = lazy(() => import('./pages/Add'));
const Review = lazy(() => import('./pages/Review'));
const Ingredient = lazy(() => import('./pages/Ingredient'));
const Ingredients = lazy(() => import('./pages/Ingredients'));
const More = lazy(() => import('./pages/More'));
const CookLists = lazy(() => import('./pages/CookLists'));
const CookList = lazy(() => import('./pages/CookList'));
const StartCooking = lazy(() => import('./pages/StartCooking'));
const BatchPrep = lazy(() => import('./pages/BatchPrep'));
const CookMode = lazy(() => import('./pages/CookMode'));
const Shopping = lazy(() => import('./pages/Shopping'));
const ShoppingList = lazy(() => import('./pages/ShoppingList'));
const AiSettings = lazy(() => import('./pages/AiSettings'));
const Users = lazy(() => import('./pages/Users'));
const Prices = lazy(() => import('./pages/Prices'));
const Diary = lazy(() => import('./pages/Diary'));

export interface Me { id: number; username: string; name: string; role: 'admin' | 'cook' }
const MeCtx = createContext<{ me: Me | null; setMe: (m: Me | null) => void }>({ me: null, setMe: () => {} });
export const useMe = () => useContext(MeCtx);

export function App() {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const loc = useLocation();
  useEffect(() => {
    setUnauthorizedHandler(() => setMe(null));
    api<{ user: Me }>('/me').then((r) => setMe(r.user)).catch(() => setMe(null));
  }, []);
  if (me === undefined) return <Spinner />;
  if (!me) return <ToastProvider><Login onLogin={setMe} /></ToastProvider>;
  const fullScreen = /^\/cook\/(\d+|new)\/(mode|prep|start)/.test(loc.pathname);
  const noNav = fullScreen || /^\/(recipe\/\d+|add)/.test(loc.pathname);
  return (
    <MeCtx.Provider value={{ me, setMe }}>
      <ToastProvider>
        <div className={`app${noNav ? '' : ' with-nav'}`}>
          <Suspense fallback={<Spinner />}>
            <Routes>
              <Route path="/" element={<Book />} />
              <Route path="/recipe/:id" element={<Recipe />} />
              <Route path="/recipe/:id/edit" element={<RecipeEdit />} />
              <Route path="/add" element={<Add />} />
              <Route path="/add/manual" element={<RecipeEdit />} />
              <Route path="/add/review/:id" element={<Review />} />
              <Route path="/ingredients" element={<Ingredients />} />
              <Route path="/ingredient/:id" element={<Ingredient />} />
              <Route path="/cook" element={<CookLists />} />
              <Route path="/cook/:id" element={<CookList />} />
              <Route path="/cook/:id/start" element={<StartCooking />} />
              <Route path="/cook/:id/prep" element={<BatchPrep />} />
              <Route path="/cook/:id/mode" element={<CookMode />} />
              <Route path="/shopping" element={<Shopping />} />
              <Route path="/shopping/:id" element={<ShoppingList />} />
              <Route path="/more" element={<More />} />
              <Route path="/more/ai" element={<AiSettings />} />
              <Route path="/more/users" element={<Users />} />
              <Route path="/more/prices" element={<Prices />} />
              <Route path="/more/diary" element={<Diary />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
          {!noNav && <BottomNav />}
        </div>
      </ToastProvider>
    </MeCtx.Provider>
  );
}
