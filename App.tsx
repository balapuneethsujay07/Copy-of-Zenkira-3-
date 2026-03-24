import React, { useState, useEffect, useRef } from 'react';
import { HashRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Layout from './components/Layout.tsx';
import Home from './pages/Home.tsx';
import Shop from './pages/Shop.tsx';
import ProductDetail from './pages/ProductDetail.tsx';
import Categories from './pages/Categories.tsx';
import About from './pages/About.tsx';
import Contact from './pages/Contact.tsx';
import Checkout from './pages/Checkout.tsx';
import Orders from './pages/Orders.tsx';
import Profile from './pages/Profile.tsx';
import Login from './pages/Login.tsx';
import Register from './pages/Register.tsx';
import AdminDashboard from './pages/AdminDashboard.tsx';
import Wishlist from './pages/Wishlist.tsx';
import ProductModal from './components/ProductModal.tsx';
import { Product, CartItem, Order, UserProfile, UserRole, Review } from './types.ts';
import { PRODUCTS, SAMPLE_VIDEOS, LOGO_DOUBLE_CLICK_VIDEO_URL } from './constants.tsx';
import { Zap, Sparkles, Coins, Trophy, X } from 'lucide-react';

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

export type Theme = 'neon' | 'solar' | 'void' | 'shonen' | 'cyberpunk' | 'sakura' | 'haki' | 'demon_slayer' | 'naruto' | 'dbz' | 'one_piece';

interface AuthState {
  isLoggedIn: boolean;
  role: UserRole | null;
  user: UserProfile | null;
}

const App: React.FC = () => {
  const [auth, setAuth] = useState<AuthState>({
    isLoggedIn: false,
    role: null,
    user: null
  });
  
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [foundEggs, setFoundEggs] = useState<string[]>([]);
  const [notification, setNotification] = useState<{message: string, type: 'egg' | 'system' | 'secret'} | null>(null);
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('zenkira-theme');
    return (saved as Theme) || 'neon';
  });
  const [isAudioOn, setIsAudioOn] = useState(true);
  const [showRewardCelebration, setShowRewardCelebration] = useState(false);
  const [isSecretVideoOpen, setIsSecretVideoOpen] = useState(false);
  
  // Global Secret Logo Video State
  const [logoSecretVideo, setLogoSecretVideo] = useState<string>(LOGO_DOUBLE_CLICK_VIDEO_URL || SAMPLE_VIDEOS[0]);

  const notify = (message: string, type: 'egg' | 'system' | 'secret' = 'system') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(`${protocol}//${window.location.host}/ws`);
      socketRef.current = socket;

      socket.onopen = () => {
        console.log('WebSocket connected');
      };

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'INIT') {
            if (payload.data.logoVideo) setLogoSecretVideo(payload.data.logoVideo);
            if (payload.data.products && payload.data.products.length > 0) setProducts(payload.data.products);
          } else if (payload.type === 'VIDEO_UPDATED') {
            setLogoSecretVideo(payload.data);
            notify('SYSTEM_ALERT: GLOBAL_STREAM_RE-SYNCED', 'system');
          } else if (payload.type === 'PRODUCTS_UPDATED') {
            setProducts(payload.data);
            notify('SYSTEM_ALERT: ARCHIVE_DATABASE_UPDATED', 'system');
          }
        } catch (e) {
          console.warn('WebSocket message parse error:', e);
        }
      };

      socket.onerror = (e) => {
        console.warn('WebSocket connection error (non-critical):', e);
      };

      socket.onclose = () => {
        console.log('WebSocket disconnected');
      };

      return () => {
        if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
          socket.close();
        }
      };
    } catch (e) {
      console.warn('WebSocket setup failed (non-critical):', e);
      return () => {};
    }
  }, []);


  const updateGlobalVideo = (url: string) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: 'UPDATE_VIDEO', data: url }));
    }
  };

  const updateGlobalProducts = (newProducts: Product[]) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: 'UPDATE_PRODUCTS', data: newProducts }));
    }
  };

  // Ref to playSound from Layout
  const playSoundRef = useRef<(type: string) => void>(null);
  
  // Easter Egg States
  const [isSlashActive, setIsSlashActive] = useState(false);
  const [isEmblemActive, setIsEmblemActive] = useState(false);

  const typedBuffer = useRef('');

  useEffect(() => {
    localStorage.setItem('zenkira-theme', theme);
    const html = document.documentElement;
    html.className = `theme-${theme}`;
  }, [theme]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      typedBuffer.current = (typedBuffer.current + e.key).toUpperCase().slice(-10);
      
      if (typedBuffer.current.includes('ZENKIRA')) {
        notify('SYSTEM_OVERLOAD: GLOBAL NEON ACTIVE', 'system');
        playSoundRef.current?.('powerup');
        typedBuffer.current = '';
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleLogoSecret = () => {
    setIsSlashActive(true);
    setIsEmblemActive(true);
    notify('SECRET_TECHNIQUE: LOGO_BURST_ACTIVATED', 'secret');
    playSoundRef.current?.('shutter');
    setTimeout(() => {
      setIsSlashActive(false);
    }, 1500);
    setTimeout(() => {
      setIsEmblemActive(false);
    }, 4000);
  };

  const handleLogoDoubleClick = () => {
    setIsSecretVideoOpen(true);
    notify('SYSTEM_OVERRIDE: CINEMATIC_MODE_ACTIVE', 'secret');
    playSoundRef.current?.('teleport');
  };

  const handleFindEgg = (eggId: string, eggName: string) => {
    if (!foundEggs.includes(eggId)) {
      setFoundEggs(prev => [...prev, eggId]);
      notify(`NEURAL_SYNC: ${eggName.toUpperCase()} ACQUIRED! (${foundEggs.length + 1}/5)`, 'egg');
      playSoundRef.current?.('success');
    }
  };

  const handleAddToCart = (product: Product, quantity: number = 1) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => 
          item.id === product.id ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [...prev, { ...product, quantity }];
    });
    notify(`SYSTEM: ${product.name.toUpperCase()} SYNCED TO CART (${quantity})`);
    playSoundRef.current?.('click');
  };

  const handleBuyNow = (product: Product) => {
    handleAddToCart(product);
    setSelectedProduct(null);
    notify(`SYSTEM: PRIORITY CHANNEL OPEN FOR ${product.name.toUpperCase()}`);
    playSoundRef.current?.('powerup');
  };

  const handleUpdateCart = (id: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
    playSoundRef.current?.('click');
  };

  const handleRemoveFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
    playSoundRef.current?.('shutter');
  };

  const handlePlaceOrder = (orderData: Omit<Order, 'id' | 'date' | 'status' | 'trackingNumber'>) => {
    const newOrder: Order = {
      ...orderData,
      id: `ZK-${Math.floor(100000 + Math.random() * 900000)}`,
      date: new Date().toLocaleDateString(),
      status: 'Processing',
      trackingNumber: `ZK-${Math.random().toString(36).substring(2, 11).toUpperCase()}`
    };
    setOrders(prev => [newOrder, ...prev]);
    setCart([]);
    notify("ORDER_STABLE: SHIPMENT DEPLOYED");
    playSoundRef.current?.('success');
  };

  const toggleWishlist = (productId: string) => {
    setWishlist(prev => {
      const isWishlisted = prev.includes(productId);
      const product = products.find(p => p.id === productId);
      const name = product ? product.name.toUpperCase() : "ARTIFACT";
      
      if (isWishlisted) {
        notify(`NEURAL_LINK: ${name} DE-SYNCED`);
        playSoundRef.current?.('shutter');
        return prev.filter(id => id !== productId);
      } else {
        notify(`NEURAL_LINK: ${name} SAVED_TO_WISHLIST`, 'secret');
        playSoundRef.current?.('powerup');
        return [...prev, productId];
      }
    });
  };

  const handleLoginSuccess = (role: UserRole) => {
    const user: UserProfile = {
      name: role === 'admin' ? 'ZENKIRA' : 'Operative_Neo',
      email: role === 'admin' ? 'admin@zenkira.net' : 'user@zenkira.net',
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${role === 'admin' ? 'Admin' : 'Felix'}`,
      joinDate: 'Feb 2026',
      loyaltyPoints: role === 'admin' ? 999999 : 0,
      role: role
    };
    setAuth({
      isLoggedIn: true,
      role: role,
      user: user
    });
    
    setShowRewardCelebration(true);
    playSoundRef.current?.('success');
    setTimeout(() => setShowRewardCelebration(false), 5000);
    
    notify(`${role.toUpperCase()}_ACCESS: IDENTITY_VERIFIED`);
  };

  const handleLogout = () => {
    setAuth({
      isLoggedIn: false,
      role: null,
      user: null
    });
    notify("SESSION_TERMINATED");
    playSoundRef.current?.('shutter');
  };

  const handleAddProduct = (newProduct: Product) => {
    const updatedProducts = [newProduct, ...products];
    setProducts(updatedProducts);
    updateGlobalProducts(updatedProducts);
    notify(`ADMIN: NEW_ARTIFACT_DEPLOYED: ${newProduct.name.toUpperCase()}`, 'secret');
    playSoundRef.current?.('success');
  };

  const handleUpdateProduct = (updatedProduct: Product) => {
    const updatedProducts = products.map(p => p.id === updatedProduct.id ? updatedProduct : p);
    setProducts(updatedProducts);
    updateGlobalProducts(updatedProducts);
    notify(`ADMIN: ARTIFACT_RE-SYNCED: ${updatedProduct.name.toUpperCase()}`, 'secret');
    playSoundRef.current?.('click');
  };

  const handleDeleteProduct = (id: string) => {
    const updatedProducts = products.filter(p => p.id !== id);
    setProducts(updatedProducts);
    updateGlobalProducts(updatedProducts);
    notify(`ADMIN: ARTIFACT_DECOMMISSIONED`, 'system');
    playSoundRef.current?.('shutter');
  };

  const handleAddReview = (productId: string, review: Review) => {
    setProducts(prev => prev.map(p => {
      if (p.id === productId) {
        return { ...p, reviews: [review, ...(p.reviews || [])] };
      }
      return p;
    }));
    notify("FEEDBACK_RECEIVED: NEURAL_LINK_STRENGTHENED", "secret");
    playSoundRef.current?.('click');
  };

  return (
    <Router>
      <ScrollToTop />
      
      {showRewardCelebration && (
        <div className="fixed inset-0 z-[1000] pointer-events-none flex items-center justify-center overflow-hidden">
          <div className="animate-in fade-in zoom-in-50 duration-700 flex flex-col items-center">
             <div className="relative">
                <Trophy size={100} className="text-[var(--neon-tertiary)] drop-shadow-[0_0_20px_var(--neon-tertiary)] animate-bounce" />
                <Sparkles size={40} className="absolute -top-4 -right-4 text-[var(--neon-secondary)] animate-pulse" />
             </div>
             <div className="mt-8 text-center glass p-8 border border-[var(--neon-tertiary)]/50 shadow-[0_0_50px_rgba(204,255,0,0.2)]">
                <h3 className="text-2xl font-header font-black text-white italic uppercase tracking-[0.2em]">Neural_Sync_Reward</h3>
                <p className="text-4xl font-header font-black text-[var(--neon-tertiary)] italic mt-4 drop-shadow-[0_0_15px_var(--neon-tertiary)]">
                   +{auth.user?.loyaltyPoints.toLocaleString() || 0} Z-POINTS
                </p>
                <div className="mt-4 text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest">LOYALTY_MATRIX_INITIALIZED</div>
             </div>
          </div>
        </div>
      )}

      {/* Secret Video Modal using global state */}
      {isSecretVideoOpen && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/95 backdrop-blur-2xl animate-in fade-in duration-500">
           <button 
            onClick={() => setIsSecretVideoOpen(false)}
            className="absolute top-10 right-10 z-[2001] p-4 bg-white text-black hover:bg-[var(--neon-primary)] hover:text-white transition-all shadow-[0_0_20px_var(--neon-primary)]"
           >
             <X size={32} />
           </button>
           <div className="w-full max-w-6xl aspect-video relative border-8 border-white shadow-[0_0_60px_rgba(255,255,255,0.2)]">
              <video 
                autoPlay 
                loop 
                muted={!isAudioOn}
                className="w-full h-full object-cover"
                src={logoSecretVideo}
              />
              <div className="absolute inset-0 pointer-events-none border-t-[50px] border-b-[50px] border-black/80 flex items-center justify-center">
                 <div className="text-white font-anime text-6xl italic uppercase tracking-widest drop-shadow-[0_0_30px_var(--neon-secondary)] opacity-20 animate-pulse">
                    ARCHIVE_OVERRIDE_ACTIVE
                 </div>
              </div>
           </div>
        </div>
      )}

      {isSlashActive && <div className="slash-effect"><div className="slash-line" /></div>}
      {isEmblemActive && (
        <div className="pirate-emblem-overlay">
          <div className="relative">
            <Coins size={300} className="text-[#FFD700]/30 drop-shadow-[0_0_50px_rgba(255,215,0,0.4)]" />
            <div className="absolute inset-0 flex items-center justify-center"><Sparkles size={100} className="text-white animate-pulse" /></div>
          </div>
        </div>
      )}

      {notification && (
        <div className={`fixed top-24 right-8 z-[200] px-6 py-4 glass border-l-4 ${notification.type === 'egg' ? 'border-[#00F5FF]' : notification.type === 'secret' ? 'border-[#7B5CFF]' : 'border-[#FF2E88]'} animate-in slide-in-from-right-10 duration-500 shadow-2xl`}>
          <div className="flex items-center gap-4">
            {notification.type === 'egg' ? <Sparkles className="text-[#00F5FF]" /> : notification.type === 'secret' ? <Zap className="text-[#7B5CFF]" /> : <Zap className="text-[#FF2E88]" />}
            <span className="font-header text-[11px] font-black uppercase tracking-[0.2em] italic text-[#EAEAFF]">{notification.message}</span>
          </div>
        </div>
      )}

      <Layout 
        cart={cart} 
        wishlist={wishlist} 
        onUpdateCart={handleUpdateCart}
        onRemoveFromCart={handleRemoveFromCart}
        onToggleWishlist={toggleWishlist}
        isLoggedIn={auth.isLoggedIn}
        role={auth.role}
        onFindEgg={handleFindEgg}
        onLogoSecret={handleLogoSecret}
        onLogoDoubleClick={handleLogoDoubleClick}
        onThemeChange={setTheme}
        currentTheme={theme}
        isAudioOn={isAudioOn}
        onToggleAudio={() => setIsAudioOn(!isAudioOn)}
        ref={playSoundRef}
      >
        <Routes>
          <Route path="/" element={<Home products={products} onAddToCart={handleAddToCart} onToggleWishlist={toggleWishlist} wishlist={wishlist} onOpenModal={setSelectedProduct} onFindEgg={handleFindEgg} isAudioOn={isAudioOn} onPlaySound={(t) => playSoundRef.current?.(t)} />} />
          <Route path="/shop" element={<Shop products={products} onAddToCart={handleAddToCart} onToggleWishlist={toggleWishlist} wishlist={wishlist} onOpenModal={setSelectedProduct} onFindEgg={handleFindEgg} onPlaySound={(t) => playSoundRef.current?.(t)} />} />
          <Route path="/product/:id" element={<ProductDetail products={products} onAddToCart={handleAddToCart} onBuyNow={handleBuyNow} onToggleWishlist={toggleWishlist} wishlist={wishlist} onAddReview={handleAddReview} currentUser={auth.user} isGlobalAudioOn={isAudioOn} />} />
          <Route path="/categories" element={<Categories products={products} />} />
          <Route path="/about" element={<About isAudioOn={isAudioOn} />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/checkout" element={<Checkout cart={cart} onPlaceOrder={handlePlaceOrder} onFindEgg={handleFindEgg} onPlaySound={(t) => playSoundRef.current?.(t)} />} />
          <Route path="/orders" element={<Orders orders={orders} />} />
          <Route path="/profile" element={auth.isLoggedIn ? <Profile profile={auth.user!} orders={orders} onLogout={handleLogout} /> : <Navigate to="/login" />} />
          <Route path="/login" element={<Login onLoginSuccess={handleLoginSuccess} onPlaySound={(t) => playSoundRef.current?.(t)} />} />
          <Route path="/register" element={<Register onRegisterSuccess={() => handleLoginSuccess('user')} onPlaySound={(t) => playSoundRef.current?.(t)} />} />
          <Route path="/wishlist" element={<Wishlist products={products} onAddToCart={handleAddToCart} onToggleWishlist={toggleWishlist} wishlist={wishlist} onOpenModal={setSelectedProduct} onFindEgg={handleFindEgg} onPlaySound={(t) => playSoundRef.current?.(t)} />} />
          <Route path="/admin" element={auth.role === 'admin' ? <AdminDashboard products={products} onAddProduct={handleAddProduct} onUpdateProduct={handleUpdateProduct} onDeleteProduct={handleDeleteProduct} logoVideo={logoSecretVideo} onUpdateLogoVideo={updateGlobalVideo} isAudioOn={isAudioOn} /> : <Navigate to="/login" />} />
        </Routes>
      </Layout>

      {selectedProduct && (
        <ProductModal 
          product={selectedProduct} 
          onClose={() => setSelectedProduct(null)} 
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
          onToggleWishlist={toggleWishlist}
          isWishlisted={wishlist.includes(selectedProduct.id)}
          onFindEgg={handleFindEgg}
          onAddReview={handleAddReview}
          currentUser={auth.user}
          isGlobalAudioOn={isAudioOn}
        />
      )}
    </Router>
  );
};

export default App;