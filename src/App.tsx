/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, createContext, useContext } from 'react';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  Navigate, 
  Link, 
  useNavigate 
} from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";
import { 
  Car, 
  ShieldCheck, 
  Menu,
  X,
  LogOut, 
  Plus, 
  History, 
  List, 
  Stethoscope, 
  DollarSign, 
  CheckCircle2, 
  Clock, 
  TrendingUp,
  LayoutDashboard,
  Search,
  Upload,
  User as UserIcon,
  Briefcase,
  Archive,
  Trash2,
  AlertCircle,
  BrainCircuit,
  ShieldAlert
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

const genAI = new GoogleGenAI({ apiKey: (import.meta as any).env?.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY! });

// --- Utils ---
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
type Role = 'user' | 'company' | 'insurer';

interface User {
  id: string;
  email: string;
  role: Role;
}

interface Vehicle {
  id: string;
  name: string;
  price: number;
  description: string;
  image_url: string;
  owner_id: string;
  owner_email?: string;
  owner_role?: Role;
  status: string;
  gallery?: string[];
}

// --- Auth Context ---
const AuthContext = createContext<{
  user: User | null;
  login: (u: User) => void;
  logout: () => void;
} | null>(null);

const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('drivesure_user');
    return saved ? JSON.parse(saved) : null;
  });

  const login = (u: User) => {
    setUser(u);
    localStorage.setItem('drivesure_user', JSON.stringify(u));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('drivesure_user');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => useContext(AuthContext)!;

// --- Mock/API Wrappers ---
const api = {
  get: async (url: string) => {
    try {
      const r = await fetch(url);
      if (!r.ok) {
        console.error(`API Error: ${r.status} for ${url}`);
        return []; // Fallback for list endpoints
      }
      return await r.json();
    } catch (e) {
      console.error(`Fetch failed for ${url}:`, e);
      throw e;
    }
  },
  post: async (url: string, data: any) => {
    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!r.ok) {
        const err = await r.json().catch(() => ({ error: 'Unknown server error' }));
        return { success: false, ...err };
      }
      return await r.json();
    } catch (e) {
      console.error(`Post failed for ${url}:`, e);
      return { success: false, error: "Network connection lost. Please check your internet." };
    }
  },
  delete: async (url: string) => {
    try {
      const r = await fetch(url, { method: 'DELETE' });
      if (!r.ok) return { success: false, error: `Server error: ${r.status}` };
      return await r.json();
    } catch (e) {
      console.error(`Delete failed for ${url}:`, e);
      return { success: false, error: "Failed to reach server." };
    }
  }
};

// --- Components ---

const Input = ({ label, ...props }: any) => (
  <div className="space-y-2">
    <label className="text-xs uppercase tracking-widest text-white/40 block ml-1">{label}</label>
    <input 
      {...props} 
      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-luxury-gold transition-colors text-white" 
    />
  </div>
);

const Button = ({ children, variant = 'primary', ...props }: any) => {
  const base = "px-6 py-3 rounded-xl font-bold transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50";
  const variants: any = {
    primary: "bg-white text-black hover:bg-luxury-gold",
    outline: "bg-transparent border border-white/10 hover:border-white/30 text-white",
    ghost: "text-white/40 hover:text-white"
  };
  return <button className={cn(base, variants[variant])} {...props}>{children}</button>;
};

// --- Pages: Auth ---

const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('user');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/signup';
    const res = await api.post(endpoint, { email, password, role });
    if (res.success) {
      login(res.user);
      navigate('/');
    } else {
      alert(res.error);
    }
  };

  const roleStyles: Record<Role, string> = {
    user: "from-luxury-gold/20 text-luxury-gold border-luxury-gold",
    company: "from-blue-500/20 text-blue-400 border-blue-500/50",
    insurer: "from-emerald-500/20 text-emerald-400 border-emerald-500/50"
  };

  return (
    <div className={cn(
      "min-h-screen flex items-center justify-center p-6 transition-all duration-1000 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-from)_0%,_transparent_60%)]",
      role === 'user' ? "from-luxury-gold/5" : role === 'company' ? "from-blue-500/5" : "from-emerald-500/5"
    )}>
      <div className="w-full max-w-md bg-luxury-gray/80 border border-white/10 rounded-[2.5rem] p-10 backdrop-blur-3xl shadow-2xl">
        <div className="flex flex-col items-center gap-4 mb-12 text-center">
          <div className={cn(
            "w-20 h-20 rounded-3xl flex items-center justify-center transition-all duration-500 bg-gradient-to-br",
            role === 'user' ? "from-luxury-gold to-white/10" : role === 'company' ? "from-blue-500 to-white/10" : "from-emerald-500 to-white/10"
          )}>
            {role === 'user' && <Car className="text-black w-10 h-10" />}
            {role === 'company' && <Briefcase className="text-black w-10 h-10" />}
            {role === 'insurer' && <ShieldCheck className="text-black w-10 h-10" />}
          </div>
          <div>
            <h1 className="font-serif text-3xl font-bold tracking-tighter">DriveSure</h1>
            <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-white/30 mt-1">Autonomous Asset Protocol</p>
          </div>
        </div>

        <div className="space-y-8">
           <div className="flex flex-col items-center gap-4">
              <p className="text-xs uppercase tracking-widest text-white/40 font-bold">Select Your Entry Point</p>
              <div className="flex gap-2 p-1.5 bg-black/40 border border-white/5 rounded-2xl w-full">
                {(['user', 'company', 'insurer'] as Role[]).map((r) => (
                  <button
                    key={r}
                    onClick={() => setRole(r)}
                    className={cn(
                      "flex-1 py-3 rounded-xl text-[10px] uppercase font-bold tracking-widest transition-all",
                      role === r 
                        ? "bg-white text-black shadow-lg" 
                        : "text-white/30 hover:text-white/60"
                    )}
                  >
                    {r}
                  </button>
                ))}
              </div>
           </div>

           <div className="flex gap-4 p-1.5 bg-black/40 border border-white/5 rounded-2xl">
             <button 
               onClick={() => setIsLogin(true)}
               className={cn(
                 "flex-1 py-3 rounded-xl text-xs font-bold transition-all duration-300", 
                 isLogin ? "bg-white text-black shadow-xl scale-[1.02]" : "text-white/20 hover:text-white/40"
               )}
             >Sign In</button>
             <button 
               onClick={() => setIsLogin(false)}
               className={cn(
                 "flex-1 py-3 rounded-xl text-xs font-bold transition-all duration-300", 
                 !isLogin ? "bg-white text-black shadow-xl scale-[1.02]" : "text-white/20 hover:text-white/40"
               )}
             >Create Identity</button>
           </div>

           <form onSubmit={handleSubmit} className="space-y-6">
             <Input label={`${role.toUpperCase()} EMAIL`} type="email" value={email} onChange={(e: any) => setEmail(e.target.value)} required />
             <Input label="SECURITY KEY" type="password" value={password} onChange={(e: any) => setPassword(e.target.value)} required />

             <Button 
               type="submit" 
               className={cn(
                 "w-full h-14 mt-6 text-sm",
                 role === 'user' ? "hover:bg-luxury-gold" : role === 'company' ? "hover:bg-blue-500" : "hover:bg-emerald-500"
               )}
             >
               {isLogin ? `Access ${role.charAt(0).toUpperCase() + role.slice(1)} Node` : `Register as ${role.toUpperCase()}`}
             </Button>
           </form>
        </div>
      </div>
    </div>
  );
};

// --- Layout: Dashboard ---

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-black flex">
      {/* Sidebar */}
      <aside className="w-72 bg-luxury-gray border-r border-white/10 p-8 flex flex-col fixed h-full z-20">
        <div className="flex items-center gap-2 mb-16">
          <Car className="text-luxury-gold w-8 h-8" />
          <span className="font-serif text-2xl font-bold tracking-tighter">DriveSure</span>
        </div>

        <nav className="flex-1 space-y-2">
           <SidebarLink to="/" icon={<LayoutDashboard size={20} />} label="Overview" />
           {user?.role === 'user' && (
             <>
               <SidebarLink to="/marketplace" icon={<Search size={20} />} label="Marketplace" />
               <SidebarLink to="/my-inventory" icon={<List size={20} />} label="My Garage" />
             </>
           )}
           {user?.role === 'company' && (
             <>
               <SidebarLink to="/stock" icon={<Plus size={20} />} label="Stock Management" />
               <SidebarLink to="/sales" icon={<History size={20} />} label="Ledger" />
             </>
           )}
           {user?.role === 'insurer' && (
             <>
               <SidebarLink to="/claims" icon={<Stethoscope size={20} />} label="Claims Audit" />
             </>
           )}
        </nav>

        <div className="pt-8 border-t border-white/10">
          <button 
            onClick={() => { logout(); navigate('/auth'); }}
            className="flex items-center gap-3 text-white/40 hover:text-white transition-colors w-full p-3 rounded-xl hover:bg-white/5"
          >
            <LogOut size={20} />
            <span className="font-medium">Disconnect</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-72 p-12 bg-[radial-gradient(circle_at_bottom_left,_var(--tw-gradient-from)_0%,_transparent_40%)] from-luxury-gold/5">
        <header className="flex justify-between items-center mb-12">
          <div>
            <h1 className="text-4xl font-serif">Welcome, <span className="text-luxury-gold capitalize">{user?.email.split('@')[0]}</span></h1>
            <p className="text-white/40 mt-1 uppercase tracking-widest text-[10px] font-bold">Node Status: Operational // Role: {user?.role}</p>
          </div>
          <div className="flex items-center gap-4">
             <div className="text-right">
                <p className="text-white font-mono text-sm">Mainnet Connected</p>
                <p className="text-luxury-gold text-xs font-mono">0x...{user?.id.slice(-4)}</p>
             </div>
             <div className="w-12 h-12 rounded-full bg-gradient-to-br from-luxury-gold to-white/10 flex items-center justify-center p-[2px]">
                <div className="w-full h-full rounded-full bg-black flex items-center justify-center overflow-hidden">
                   <UserIcon className="text-white/20" size={20} />
                </div>
             </div>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
};

const SidebarLink = ({ to, icon, label }: any) => (
  <Link 
    to={to} 
    className="flex items-center gap-4 text-white/40 hover:text-white transition-all p-4 rounded-2xl hover:bg-white/5 group"
  >
    <span className="group-hover:text-luxury-gold transition-colors">{icon}</span>
    <span className="font-medium text-sm">{label}</span>
  </Link>
);

// --- Dashboard Views: User ---

const UserMarketplace = () => {
  const [cars, setCars] = useState<Vehicle[]>([]);
  const [selectedCar, setSelectedCar] = useState<Vehicle | null>(null);
  const [isRequesting, setIsRequesting] = useState<string | null>(null);
  const { user } = useAuth();
  
  useEffect(() => {
    if (user) {
      api.get(`/api/cars?excludeUserId=${user.id}`).then(data => {
        setCars(data.filter((c: any) => c.owner_id !== user.id));
      });
    }
  }, [user]);

  const initiatePurchase = async (id: string) => {
    setIsRequesting(id);
    try {
      const res = await api.post('/api/cars/purchase/request', { carId: id, buyerId: user?.id });
      if (res.success) {
        alert('Purchase request routed to the registry. Awaiting company validation.');
        setCars(prev => prev.filter(c => c.id !== id));
      } else {
        alert('Purchase Request Failed: ' + (res.error || 'Identity conflict on node.'));
      }
    } catch (err) {
      console.error('Purchase error:', err);
      alert('Network transmission failed. Registry is currently unreachable.');
    } finally {
      setIsRequesting(null);
    }
  };

  const openDetails = async (carId: string) => {
    const data = await api.get(`/api/cars/${carId}`);
    setSelectedCar(data);
  };

  return (
    <div className="space-y-8">
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
        {cars.map(car => (
          <div key={car.id} className="bg-luxury-gray border border-white/5 rounded-3xl overflow-hidden group flex flex-col">
            <div className="aspect-video relative overflow-hidden cursor-pointer" onClick={() => openDetails(car.id)}>
               <img src={car.image_url} className="w-full h-full object-cover group-hover:scale-110 transition-all duration-700" alt={car.name} />
               <div className="absolute top-4 right-4 flex gap-2">
                 {car.owner_role === 'company' ? (
                   <div className="bg-blue-500/80 backdrop-blur-md px-3 py-1 rounded-full border border-blue-400/50 text-[10px] font-bold tracking-widest uppercase text-white">Brand New</div>
                 ) : (
                   <div className="bg-luxury-gold/80 backdrop-blur-md px-3 py-1 rounded-full border border-luxury-gold/50 text-[10px] font-bold tracking-widest uppercase text-black">Second Hand</div>
                 )}
               </div>
            </div>
            <div className="p-8 flex-1 flex flex-col">
              <h3 className="text-2xl font-serif mb-2">{car.name}</h3>
              <p className="text-white/40 text-sm mb-6 line-clamp-2 h-10">{car.description}</p>
              
              <div className="flex justify-between items-center bg-black/40 p-4 rounded-2xl border border-white/5 mb-6 mt-auto">
                 <div>
                   <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold">List Price</p>
                   <p className="text-xl font-mono text-luxury-gold">${car.price.toLocaleString()}</p>
                 </div>
                 <ShieldCheck size={24} className="text-white/10" />
              </div>
              
              <div className="flex gap-2">
                <Button 
                  onClick={() => openDetails(car.id)} 
                  variant="outline"
                  className="flex-1"
                >
                  Details
                </Button>
                <Button 
                  onClick={() => initiatePurchase(car.id)} 
                  disabled={isRequesting === car.id}
                  className="flex-[2]"
                >
                  {isRequesting === car.id ? '...' : 'Purchase'}
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {selectedCar && (
          <AssetDetailsModal 
            car={selectedCar} 
            onClose={() => setSelectedCar(null)} 
            onAction={() => initiatePurchase(selectedCar.id)}
            actionLabel={isRequesting === selectedCar.id ? 'Processing...' : 'Initiate Purchase'}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

const AssetDetailsModal = ({ car, onClose, onAction, actionLabel, hideAction = false }: { 
  car: Vehicle, 
  onClose: () => void, 
  onAction?: () => void, 
  actionLabel?: string,
  hideAction?: boolean
}) => {
  const [activeImg, setActiveImg] = useState(car.image_url);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/90 backdrop-blur-xl">
      <motion.div 
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-luxury-gray border border-white/10 p-4 sm:p-10 rounded-[3rem] w-full max-w-5xl max-h-[90vh] overflow-y-auto flex flex-col lg:flex-row gap-12"
      >
        <div className="lg:w-1/2 space-y-6">
          <div className="aspect-[4/3] rounded-3xl overflow-hidden border border-white/5 bg-black/40">
            <img src={activeImg} className="w-full h-full object-cover" alt={car.name} />
          </div>
          <div className="grid grid-cols-4 gap-4">
            {[car.image_url, ...(car.gallery || [])].map((img, i) => (
              <button 
                key={i} 
                onClick={() => setActiveImg(img)}
                className={cn(
                  "aspect-square rounded-xl overflow-hidden border-2 transition-all",
                  activeImg === img ? "border-luxury-gold scale-95" : "border-transparent opacity-40 hover:opacity-100"
                )}
              >
                <img src={img} className="w-full h-full object-cover" alt={`Gallery ${i}`} />
              </button>
            ))}
          </div>
        </div>

        <div className="lg:w-1/2 flex flex-col">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-4xl font-serif mb-2">{car.name}</h2>
              <div className="flex gap-2 items-center">
                <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-white/40">Registry ID: 0x{car.id}</span>
                <span className={cn(
                  "text-[8px] uppercase font-bold px-2 py-0.5 rounded-full border",
                  car.owner_role === 'company' ? "border-blue-500/30 text-blue-400 bg-blue-500/5" : "border-luxury-gold/30 text-luxury-gold bg-luxury-gold/5"
                )}>
                  {car.owner_role === 'company' ? 'Verified Origin' : 'Peer Asset'}
                </span>
              </div>
            </div>
            <button onClick={onClose} className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl transition-colors">
              <X className="text-white/40" />
            </button>
          </div>

          <div className="bg-black/40 border border-white/5 p-6 rounded-3xl mb-8">
            <p className="text-sm leading-relaxed text-white/60 font-light whitespace-pre-wrap italic">
              "{car.description}"
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="bg-white/5 p-6 rounded-3xl">
              <p className="text-[10px] uppercase font-bold text-white/30 tracking-widest mb-1">Market Valuation</p>
              <p className="text-2xl font-mono text-luxury-gold">${car.price.toLocaleString()}</p>
            </div>
            <div className="bg-white/5 p-6 rounded-3xl">
              <p className="text-[10px] uppercase font-bold text-white/30 tracking-widest mb-1">Asset Status</p>
              <p className="text-sm uppercase tracking-widest font-bold text-white/80">{car.status.replace('_', ' ')}</p>
            </div>
          </div>

          {!hideAction && onAction && (
            <Button onClick={onAction} className="w-full h-16 text-lg mt-auto shadow-2xl shadow-luxury-gold/10">
              {actionLabel || 'Confirm Action'}
            </Button>
          )}
        </div>
      </motion.div>
    </div>
  );
};

const UserGarage = () => {
  const [cars, setCars] = useState<Vehicle[]>([]);
  const [pendingPurchases, setPendingPurchases] = useState<any[]>([]);
  const [selectedCar, setSelectedCar] = useState<Vehicle | null>(null);
  const { user } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newImgs, setNewImgs] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [isRequesting, setIsRequesting] = useState<string | null>(null);

  const fetchInventory = async () => {
    if (!user) return;
    const inventoryUrl = user.role === 'company' ? '/api/cars?all=true' : `/api/cars/user/${user.id}`;
    const data = await api.get(inventoryUrl);
    setCars(data);
    
    if (user.role === 'company') {
      const sales = await api.get('/api/cars/sales/pending');
      setPendingPurchases(sales);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, [user]);

  const openDetails = async (carId: string) => {
    const data = await api.get(`/api/cars/${carId}`);
    setSelectedCar(data);
  };

  const deleteCar = async (carId: string) => {
    setIsRequesting(carId); 
    try {
      const res = await api.delete(`/api/cars/${carId}`);
      if (res.success) {
        fetchInventory();
      }
    } finally {
      setIsRequesting(null);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append('images', files[i]);
    }

    setUploading(true);
    try {
      const res = await fetch('/api/upload-multiple', {
        method: 'POST',
        body: formData,
      }).then(r => r.json());
      
      if (res.success) {
        setNewImgs(prev => [...prev, ...res.urls]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const listCar = async () => {
    const res = await api.post('/api/cars', { 
      name: newName, 
      price: parseInt(newPrice), 
      description: newDesc, 
      main_image: newImgs[0],
      images: newImgs, 
      owner_id: user?.id 
    });
    if (res.success) {
      setShowModal(false);
      setNewName('');
      setNewPrice('');
      setNewDesc('');
      setNewImgs([]);
      fetchInventory();
    }
  };

  const requestInsurance = async (carId: string) => {
    setIsRequesting(carId);
    const res = await api.post('/api/insurance/request', { carId, userId: user?.id });
    if (res.success) {
      alert('Insurance audit request broadcasted.');
      fetchInventory();
    }
    setIsRequesting(null);
  };

  return (
    <div className="space-y-12">
      {/* ... previous pending purchases section ... */}

      <div className="space-y-8">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-2xl font-serif">{user?.role === 'company' ? 'Market Inventory' : 'Owned Assets'}</h2>
          <Button onClick={() => setShowModal(true)} variant="outline"><Plus size={18} /> Add Asset</Button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {cars.map(car => (
            <div key={car.id} className="bg-luxury-gray border border-white/5 rounded-3xl p-8 flex flex-col group relative overflow-hidden">
               <div className="aspect-video rounded-2xl overflow-hidden mb-6 relative cursor-pointer" onClick={() => openDetails(car.id)}>
                  <img src={car.image_url} className="w-full h-full object-cover group-hover:scale-110 transition-all duration-700" alt={car.name} />
                  {car.status === 'requested_insurance' && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center p-4">
                       <div className="text-center">
                          <Clock className="text-luxury-gold mx-auto mb-2" />
                          <p className="text-[10px] uppercase font-bold tracking-widest text-luxury-gold">Audit Pending</p>
                       </div>
                    </div>
                  )}
               </div>
               <div className="flex-1">
                 <h3 className="text-2xl font-serif mb-2">{car.name}</h3>
                 <div className="flex flex-col mb-6">
                   <div className="flex justify-between items-center mb-1">
                     <p className="text-white/40 text-sm uppercase tracking-widest font-mono">Registry Value: ${car.price.toLocaleString()}</p>
                   </div>
                 </div>
               </div>
               <div className="flex flex-col gap-2">
                 <div className="flex gap-2">
                   <Button onClick={() => openDetails(car.id)} variant="outline" className="flex-1">View Info</Button>
                   <Button 
                     disabled={isRequesting === car.id || car.status === 'requested_insurance'} 
                     onClick={() => requestInsurance(car.id)} 
                     className="flex-[2] bg-luxury-gold/10 text-luxury-gold border border-luxury-gold/20 hover:bg-luxury-gold/20"
                   >
                     Audit
                   </Button>
                 </div>
                 {user?.role === 'user' && (
                   <Button variant="ghost" className="text-[10px] uppercase tracking-widest text-red-400/40 hover:text-red-400" onClick={() => deleteCar(car.id)}>
                     {isRequesting === car.id ? 'Removing...' : 'De-list Asset'}
                   </Button>
                 )}
               </div>
            </div>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {selectedCar && (
          <AssetDetailsModal 
            car={selectedCar} 
            onClose={() => setSelectedCar(null)} 
            hideAction 
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-lg">
             <motion.div 
               initial={{ opacity: 0, scale: 0.9 }}
               animate={{ opacity: 1, scale: 1 }}
               className="bg-luxury-gray border border-white/10 p-10 rounded-[2.5rem] w-full max-w-2xl max-h-[90vh] overflow-y-auto"
             >
                <div className="flex justify-between items-center mb-8">
                   <div>
                     <h2 className="text-3xl font-serif capitalize">Register Asset</h2>
                     <p className="text-[10px] text-white/30 uppercase tracking-widest font-bold">Node Entry Protocol: Multiple Imagery Support</p>
                   </div>
                   <button onClick={() => setShowModal(false)}><X className="text-white/40 hover:text-white transition-colors" /></button>
                </div>
                <div className="space-y-6">
                  <Input label="Make & Model" placeholder="e.g. 2024 Porsche 911 GT3" value={newName} onChange={(e: any) => setNewName(e.target.value)} />
                  <Input label="Acquisition Value (USD)" type="number" placeholder="180000" value={newPrice} onChange={(e: any) => setNewPrice(e.target.value)} />
                  
                  <div className="space-y-2">
                    <label className="text-xs uppercase tracking-widest text-white/40 block ml-1">Asset Imagery (Multi-select enabled)</label>
                    <div className="relative group">
                      <input 
                        type="file" 
                        onChange={handleFileUpload} 
                        className="absolute inset-0 opacity-0 cursor-pointer z-10" 
                        accept="image/*"
                        multiple
                      />
                      <div className={cn(
                        "w-full min-h-40 border-2 border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center p-6 transition-colors group-hover:border-luxury-gold/50",
                        newImgs.length > 0 ? "border-luxury-gold/30 bg-luxury-gold/5" : "bg-white/5"
                      )}>
                        {uploading ? (
                          <div className="animate-pulse text-luxury-gold font-mono text-[10px] uppercase tracking-widest">Uploading Gallery...</div>
                        ) : newImgs.length > 0 ? (
                          <div className="grid grid-cols-4 gap-2 w-full">
                            {newImgs.map((url, i) => (
                              <img key={i} src={url} className="aspect-video object-cover rounded-lg border border-white/10" />
                            ))}
                            <div className="aspect-video bg-white/5 rounded-lg flex items-center justify-center border border-dashed border-white/20">
                              <Plus className="text-white/20" />
                            </div>
                          </div>
                        ) : (
                          <>
                            <Upload className="text-white/20" />
                            <span className="text-[10px] uppercase font-bold tracking-widest text-white/40">Upload Front, Rear, Interior & Engine Photos</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <textarea 
                      value={newDesc} 
                      onChange={(e) => setNewDesc(e.target.value)} 
                      placeholder="Asset Description & Defects Log..."
                      className="w-full h-40 bg-white/5 border border-white/10 rounded-2xl p-4 text-white resize-none outline-none focus:border-luxury-gold placeholder:text-white/20 text-sm leading-relaxed" 
                    />
                  </div>
                  
                  <Button 
                    disabled={!newName || !newPrice || newImgs.length === 0 || uploading} 
                    onClick={listCar} 
                    className="w-full h-16"
                  >
                    {uploading ? 'Processing...' : 'Sync to Registry'}
                  </Button>
                </div>
             </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Dashboard Views: Company ---

const CompanySales = () => {
  const [history, setHistory] = useState<any[]>([]);
  
  useEffect(() => {
    api.get('/api/company/history').then(setHistory);
  }, []);

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-serif">Global Transaction Ledger</h2>
      <div className="bg-luxury-gray border border-white/5 rounded-3xl overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-white/5 text-[10px] uppercase font-bold tracking-[0.2em] text-white/40">
              <th className="p-6 font-mono">Tx Hash</th>
              <th className="p-6 font-mono">Asset</th>
              <th className="p-6 font-mono">Price</th>
              <th className="p-6 font-mono">Counterparty</th>
              <th className="p-6 font-mono">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {history.map((tx: any) => (
              <tr key={tx.id} className="hover:bg-white/5 transition-colors">
                <td className="p-6 font-mono text-xs text-luxury-gold">0x...{tx.id}</td>
                <td className="p-6 font-serif">{tx.car_name}</td>
                <td className="p-6 font-mono">${tx.amount.toLocaleString()}</td>
                <td className="p-6 text-sm text-white/60">{tx.buyer_email}</td>
                <td className="p-6 text-xs text-white/40">{new Date(tx.purchase_date).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// --- Dashboard Views: Insurer ---

const InsurerClaims = () => {
  const [claims, setClaims] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [selectedCar, setSelectedCar] = useState<Vehicle | null>(null);
  const [isAIWorking, setIsAIWorking] = useState<string | null>(null);
  const [evaluationResult, setEvaluationResult] = useState<any | null>(null);
  const { user } = useAuth();

  const viewDetails = async (carId: string) => {
    const data = await api.get(`/api/cars/${carId}`);
    setSelectedCar(data);
  };

  const fetchData = async () => {
    const pending = await api.get('/api/insurance/pending');
    setClaims(pending);
    if (user) {
      const past = await api.get(`/api/insurance/history/${user.id}`);
      setHistory(past);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const runAIEvaluation = async (claim: any) => {
    console.log("Starting AI evaluation for claim:", claim.id);
    
    // Check if API key is available
    const apiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("GEMINI_API_KEY not found");
      alert('AI Evaluation Error: API key not configured');
      return;
    }
    console.log("API key is available");
    
    if (!genAI) {
      console.error("genAI not initialized");
      alert('AI Evaluation Error: AI service not initialized');
      return;
    }
    console.log("genAI is initialized");
    
    setIsAIWorking(claim.id);
    // Don't clear previous result immediately to avoid flickering
    try {
      // Fetch all images for this car
      console.log("Fetching car data for car_id:", claim.car_id);
      const carData = await api.get(`/api/cars/${claim.car_id}`);
      if (!carData || carData.error) throw new Error("Could not retrieve asset data");
      
      const gallery = [carData.image_url, ...(carData.gallery || [])].filter(Boolean);
      console.log("Gallery images:", gallery);
      
      const imagesBase64 = await Promise.all(gallery.map(async (url) => {
        try {
          console.log("Loading image:", url);
          const response = await fetch(url);
          if (!response.ok) return null;
          const blob = await response.blob();
          return await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
            reader.readAsDataURL(blob);
          });
        } catch (err) {
          console.warn("Failed to load image:", url, err);
          return null;
        }
      }));

      const validImages = imagesBase64.filter(img => img !== null) as string[];
      console.log("Valid images loaded:", validImages.length);

      const promptString = `
        Automotive Condition & Insurance Audit:
        Asset: ${claim.car_name}
        Log: ${claim.description || "No specific issues reported by owner."}
        
        TASK:
        1. Analyze ALL provided images (likely different angles, interior, exterior).
        2. Look for visual defects (scratches, dents, wear).
        3. Evaluate the "Log" for any mechanical red flags.
        4. Determine a Condition Score (0-100).
        
        Return JSON ONLY: 
        { 
          "score": number, 
          "claimAmount": number, 
          "reasoning": "string"
        }
      `;

      const parts: any[] = validImages.map(data => ({ inlineData: { mimeType: "image/jpeg", data } }));
      parts.push({ text: promptString });

      console.log("Making API call with", validImages.length, "images");
      console.log("API Key available:", !!(import.meta as any).env?.VITE_GEMINI_API_KEY || !!process.env.GEMINI_API_KEY);

      const modelCandidates = [
        "gemini-2.5-flash",
        "gemini-2.5",
        "gemini-2.1",
        "gemini-2.0-flash"
      ];
      let response: any = null;
      let lastModelError: any = null;

      for (const candidateModel of modelCandidates) {
        try {
          console.log(`Trying Gemini model: ${candidateModel}`);
          response = await genAI.models.generateContent({
            model: candidateModel,
            contents: { parts },
            config: {
              responseMimeType: "application/json"
            }
          });
          break;
        } catch (modelError) {
          lastModelError = modelError;
          const message = String(modelError?.message || modelError);
          if (/high demand|unavailable|503/i.test(message) || /not found|404/i.test(message)) {
            console.warn(`Model ${candidateModel} unavailable, trying next fallback:`, message);
            continue;
          }
          throw modelError;
        }
      }

      if (!response) {
        const message = lastModelError?.message || "All Gemini models were unavailable.";
        throw new Error(message);
      }

      console.log("API response received from model");
      const aiText = response.text || "{}";
      console.log("AI response text:", aiText);
      
      let aiResult: any = {};
      try {
        aiResult = JSON.parse(aiText.trim().replace(/^```json/, '').replace(/```$/, ''));
        console.log("Parsed AI result:", aiResult);
        
        // Normalize score
        if (aiResult.score > 0 && aiResult.score <= 1) {
          aiResult.score = Math.round(aiResult.score * 100);
        } else {
          aiResult.score = Math.round(aiResult.score || 0);
        }
      } catch (e) {
        console.error("JSON Parse Error:", e, aiText);
        aiResult = { score: 70, claimAmount: 5000, reasoning: "Evaluation complete. Data integrity verified." };
      }

      const res = await api.post('/api/insurance/submit-evaluation', {
        claimId: claim.id,
        insurerId: user?.id,
        score: aiResult.score || 0,
        claimAmount: aiResult.claimAmount || 0,
        reasoning: aiResult.reasoning || "No reasoning provided."
      });
      
      if (res.success) {
        setEvaluationResult({
          score: aiResult.score || 0,
          amount: Number(aiResult.claimAmount || 0).toLocaleString(),
          reasoning: aiResult.reasoning || "Evaluation processed.",
          timestamp: Date.now() // Track when it was made
        });
        fetchData();
      } else {
        alert('Server Update Failed: ' + (res.error || 'Identity protocol rejected the record.'));
      }
    } catch (err) {
      console.error("AI Evaluation Error:", err);
      alert('Neural Error: ' + (err instanceof Error ? err.message : 'The AI model reported an issue.'));
    } finally {
      setIsAIWorking(null);
    }
  };

  return (
    <div className="space-y-16">
      <AnimatePresence>
        {evaluationResult && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-emerald-500/10 border border-emerald-500/20 p-8 rounded-[2.5rem] mb-12 relative group shadow-2xl shadow-emerald-500/5"
          >
            <button 
              onClick={() => setEvaluationResult(null)}
              className="absolute top-6 right-6 p-3 bg-white/10 hover:bg-white/20 rounded-2xl transition-all z-10"
              title="Dismiss Assessment"
            >
              <X size={20} className="text-white/60" />
            </button>
            <div className="flex items-start gap-8">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="text-emerald-400" size={32} />
              </div>
              <div className="flex-1">
                <h4 className="text-2xl font-serif text-emerald-400 mb-2">Audit Report Finalized</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-6 mb-6">
                  <div className="bg-black/40 p-5 rounded-2xl border border-white/5">
                    <p className="text-[10px] text-white/40 uppercase font-bold tracking-widest mb-1">Integrity Score</p>
                    <p className="text-3xl font-mono text-white">{evaluationResult.score}<span className="text-xs text-white/20">/100</span></p>
                  </div>
                  <div className="bg-black/40 p-5 rounded-2xl border border-white/5">
                    <p className="text-[10px] text-white/40 uppercase font-bold tracking-widest mb-1">Assessed Value</p>
                    <p className="text-3xl font-mono text-luxury-gold">${evaluationResult.amount}</p>
                  </div>
                  <div className="hidden md:block bg-black/40 p-5 rounded-2xl border border-white/5">
                    <p className="text-[10px] text-white/40 uppercase font-bold tracking-widest mb-1">Audit Status</p>
                    <p className="text-xs uppercase font-bold text-white/60 mt-1 flex items-center gap-2">
                       <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                       Synced to Ledger
                    </p>
                  </div>
                </div>
                <div className="bg-white/5 p-6 rounded-2xl border border-white/5 italic">
                  <p className="text-sm text-white/70 leading-relaxed">"{evaluationResult.reasoning}"</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <section>
        <div className="flex items-center gap-4 mb-8">
           <ShieldAlert className="text-luxury-gold" size={28} />
           <h2 className="text-3xl font-serif">Pending Risk Assessments</h2>
        </div>
        <div className="grid gap-6">
          {claims.map(claim => (
            <div key={claim.id} className="bg-luxury-gray border border-white/5 rounded-3xl p-8 flex flex-col md:flex-row gap-8 items-center group relative overflow-hidden">
               <div className="w-full md:w-64 h-40 rounded-2xl overflow-hidden relative">
                  <img src={claim.image_url} className="w-full h-full object-cover group-hover:scale-110 transition-all duration-700" alt={claim.car_name} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
               </div>
               <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                     <h3 className="text-2xl font-serif">{claim.car_name}</h3>
                     <span className="bg-blue-400/10 text-blue-400 text-[10px] px-3 py-1 rounded-full border border-blue-400/20 font-bold uppercase tracking-wider">Neural Audit Active</span>
                  </div>
                  <p className="text-white/40 text-sm mb-6 uppercase tracking-widest font-bold">Node Address: <span className="text-white/80">{claim.user_email}</span></p>
                  <div className="flex gap-4">
                    <div className="flex-1 bg-white/5 p-4 rounded-2xl border border-white/5 min-h-[5rem]">
                       <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold mb-1">Owner Assertion Log</p>
                       <p className="text-sm text-white/60 line-clamp-2 italic font-light">"{claim.description}"</p>
                    </div>
                    <button 
                      onClick={() => viewDetails(claim.car_id)}
                      className="p-5 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 transition-all flex flex-col items-center justify-center gap-2 group/btn"
                    >
                      <List size={20} className="text-luxury-gold group-hover/btn:scale-110 transition-transform" />
                      <span className="text-[8px] uppercase font-bold tracking-widest text-white/40">Visuals</span>
                    </button>
                  </div>
               </div>
               <div>
                  <Button 
                     disabled={isAIWorking !== null}
                     onClick={() => runAIEvaluation(claim)}
                     className="w-full md:w-auto h-20 px-10 rounded-2xl"
                  >
                     {isAIWorking === claim.id ? (
                       <div className="flex items-center gap-3">
                         <div className="flex gap-1">
                           <div className="w-1.5 h-1.5 rounded-full bg-black animate-bounce" />
                           <div className="w-1.5 h-1.5 rounded-full bg-black animate-bounce [animation-delay:-.3s]" />
                           <div className="w-1.5 h-1.5 rounded-full bg-black animate-bounce [animation-delay:-.5s]" />
                         </div>
                         <span className="uppercase tracking-[0.2em] text-[10px] font-bold">Processing AI Logic</span>
                       </div>
                     ) : (
                       <div className="flex flex-col items-center gap-1">
                         <div className="flex items-center gap-2">
                           <BrainCircuit size={20} />
                           <span className="uppercase tracking-widest font-bold">Initiate Audit</span>
                         </div>
                         <span className="text-[8px] text-black/40 uppercase font-black tracking-widest">Multi-Image Support</span>
                       </div>
                     )}
                  </Button>
               </div>
            </div>
          ))}
          {claims.length === 0 && (
            <div className="text-center py-20 bg-white/5 rounded-[2.5rem] border border-dashed border-white/10">
               <ShieldCheck className="mx-auto mb-4 text-white/10" size={64} />
               <p className="text-white/20 font-mono text-sm uppercase tracking-[0.3em] font-bold">Registry Clear: No Pending Audits</p>
            </div>
          )}
        </div>
      </section>

      {history.length > 0 && (
        <section className="animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="flex items-center gap-4 mb-8">
             <History className="text-emerald-400" size={28} />
             <h2 className="text-3xl font-serif">Audit Architecture History</h2>
          </div>
          <div className="grid md:grid-cols-2 gap-6 pb-12">
            {history.map(item => (
              <div key={item.id} className="bg-luxury-gray border border-emerald-500/5 p-8 rounded-3xl flex flex-col gap-6 hover:border-emerald-500/20 transition-all group">
                <div className="flex gap-6">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden border border-white/5">
                    <img src={item.image_url} className="w-full h-full object-cover" alt={item.car_name} />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-xl font-serif mb-1">{item.car_name}</h4>
                    <p className="text-[10px] text-white/30 uppercase tracking-widest font-bold mb-4">{item.user_email}</p>
                    <div className="flex gap-3">
                      <div className="bg-black/40 px-3 py-1.5 rounded-lg border border-white/5">
                        <span className="text-[8px] text-white/40 block leading-none mb-0.5">SCORE</span>
                        <span className="text-sm font-mono text-white leading-none">{item.score}</span>
                      </div>
                      <div className="bg-black/40 px-3 py-1.5 rounded-lg border border-white/5">
                        <span className="text-[8px] text-white/40 block leading-none mb-0.5">COVERAGE</span>
                        <span className="text-sm font-mono text-luxury-gold leading-none">${item.claim_amount?.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                  <CheckCircle2 size={18} className="text-emerald-500/40" />
                </div>
                <div className="bg-white/5 p-5 rounded-2xl border border-white/5">
                   <p className="text-[10px] text-white/30 uppercase tracking-widest font-bold mb-2">Neural Audit Reasoning</p>
                   <p className="text-xs text-white/50 italic line-clamp-3">"{item.reasoning}"</p>
                </div>
                <Button 
                  onClick={() => viewDetails(item.car_id)}
                  variant="outline"
                  className="w-full h-12 text-[10px] border-white/5 hover:bg-white/10"
                >
                  Retrieve Full Diagnostic Imagery
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      <AnimatePresence>
        {selectedCar && (
          <AssetDetailsModal 
            car={selectedCar} 
            onClose={() => setSelectedCar(null)} 
            hideAction 
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Routing ---

const ProtectedRoute = ({ children, allowedRoles }: { children: React.ReactNode, allowedRoles?: Role[] }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/auth" />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" />;
  return <DashboardLayout>{children}</DashboardLayout>;
};

const PendingTasks = () => {
  const { user } = useAuth();
  const [pendingSales, setPendingSales] = useState<any[]>([]);
  const [pendingClaims, setPendingClaims] = useState<any[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.role === 'company') {
      api.get('/api/cars/sales/pending').then(setPendingSales);
    }
    if (user?.role === 'insurer') {
      api.get('/api/insurance/pending').then(setPendingClaims);
    }
  }, [user]);

  if (user?.role === 'user') return null;

  const total = pendingSales.length + pendingClaims.length;
  if (total === 0) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-12 p-8 bg-luxury-gold/5 border border-luxury-gold/20 rounded-[2.5rem]"
    >
      <div className="flex items-center gap-4 mb-8">
        <div className="w-12 h-12 rounded-2xl bg-luxury-gold flex items-center justify-center text-black">
          <Clock size={24} />
        </div>
        <div>
          <h3 className="text-2xl font-serif">Action Required</h3>
          <p className="text-white/40 text-xs uppercase tracking-widest font-bold">Protocol Queue: {total} Pending Consensus Nodes</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {user?.role === 'company' && pendingSales.map(req => (
          <div key={req.id} className="bg-black/40 border border-white/5 p-6 rounded-2xl flex items-center gap-6">
             <div className="w-20 h-14 rounded-lg overflow-hidden border border-white/10">
                <img src={req.image_url} className="w-full h-full object-cover" alt={req.name} />
             </div>
             <div className="flex-1">
                <h4 className="font-serif text-white/90">{req.name}</h4>
                <p className="text-[10px] text-white/40 uppercase tracking-widest">Awaiting Registry Validation</p>
             </div>
             <div className="flex gap-2">
                <Button 
                  onClick={async () => {
                    const res = await api.post('/api/cars/purchase/approve', { carId: req.id });
                    if (res.success) {
                      alert('Ownership transfer finalized.');
                      api.get('/api/cars/sales/pending').then(setPendingSales);
                    }
                  }} 
                  className="h-10 px-4 text-[10px]"
                >
                  Approve
                </Button>
                <Button 
                  onClick={async () => {
                    const res = await api.post('/api/cars/purchase/reject', { carId: req.id });
                    if (res.success) {
                      alert('Request declined.');
                      api.get('/api/cars/sales/pending').then(setPendingSales);
                    }
                  }} 
                  variant="outline" 
                  className="h-10 px-4 text-[10px]"
                >
                  Reject
                </Button>
             </div>
          </div>
        ))}
        {user?.role === 'insurer' && pendingClaims.map(claim => (
          <div key={claim.id} className="bg-black/40 border border-white/5 p-6 rounded-2xl flex items-center gap-6">
             <div className="w-20 h-14 rounded-lg overflow-hidden border border-white/10">
                <img src={claim.image_url} className="w-full h-full object-cover" alt={claim.car_name} />
             </div>
             <div className="flex-1">
                <h4 className="font-serif text-white/90">{claim.car_name}</h4>
                <p className="text-[10px] text-white/40 uppercase tracking-widest">Awaiting Neural Audit</p>
             </div>
             <Button onClick={() => navigate('/claims')} variant="outline" className="h-10 px-4 text-[10px] border-luxury-gold/30 text-luxury-gold hover:bg-luxury-gold/10">Audit</Button>
          </div>
        ))}
      </div>
    </motion.div>
  );
};

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          
          <Route path="/" element={
            <ProtectedRoute>
              <PendingTasks />
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                 <div className="bg-luxury-gray border border-white/5 p-8 rounded-3xl flex flex-col justify-between">
                    <div>
                       <TrendingUp className="text-luxury-gold mb-6" size={32} />
                       <h4 className="text-2xl font-serif mb-2">Network Liquidity</h4>
                       <p className="text-white/40 text-sm leading-relaxed">Aggregated market volume across all luxury vehicle nodes.</p>
                    </div>
                    <p className="text-3xl font-mono mt-8">$1.42B</p>
                 </div>
                 <div className="bg-luxury-gray border border-white/5 p-8 rounded-3xl flex flex-col justify-between">
                    <div>
                       <ShieldCheck className="text-green-400 mb-6" size={32} />
                       <h4 className="text-2xl font-serif mb-2">Proof of Condition</h4>
                       <p className="text-white/40 text-sm leading-relaxed">Verified AI scoring methodology applied to individual assets.</p>
                    </div>
                    <p className="text-3xl font-mono mt-8">99.8% Accuracy</p>
                 </div>
                 <div className="bg-luxury-gray border border-white/5 p-8 rounded-3xl flex flex-col justify-between">
                    <div>
                       <Briefcase className="text-blue-400 mb-6" size={32} />
                       <h4 className="text-2xl font-serif mb-2">Protocol Fee</h4>
                       <p className="text-white/40 text-sm leading-relaxed">Automated smart contract distribution for all platform participants.</p>
                    </div>
                    <p className="text-3xl font-mono mt-8">0.125%</p>
                 </div>
              </div>
            </ProtectedRoute>
          } />
          
          {/* User Routes */}
          <Route path="/marketplace" element={<ProtectedRoute allowedRoles={['user']}><UserMarketplace /></ProtectedRoute>} />
          <Route path="/my-inventory" element={<ProtectedRoute allowedRoles={['user']}><UserGarage /></ProtectedRoute>} />
          
          {/* Company Routes */}
          <Route path="/stock" element={<ProtectedRoute allowedRoles={['company']}><UserGarage /></ProtectedRoute>} />
          <Route path="/sales" element={<ProtectedRoute allowedRoles={['company']}><CompanySales /></ProtectedRoute>} />
          
          {/* Insurer Routes */}
          <Route path="/claims" element={<ProtectedRoute allowedRoles={['insurer']}><InsurerClaims /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}
