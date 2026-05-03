import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';

const API_URL = import.meta.env.PROD ? '/tutam-10/api' : 'http://localhost:5000/api';

function App() {
  const [user, setUser] = useState(null);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [showInfo, setShowInfo] = useState(false);

  useEffect(() => {
    if (user) fetchInventory();
  }, [user]);

  const fetchInventory = async () => {
    const res = await fetch(`${API_URL}/inventory/${user.id}`);
    const data = await res.json();
    setInventory(data);
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    const endpoint = isLoginMode ? '/login' : '/register';
    const res = await fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: usernameInput, password: passwordInput })
    });
    const data = await res.json();
    
    if (data.success) {
      setUser(data.user);
      setUsernameInput('');
      setPasswordInput('');
    } else {
      alert(data.error);
    }
  };

  const handleTopUp = async () => {
    const res = await fetch(`${API_URL}/topup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user.id, amount: 500 })
    });
    const data = await res.json();
    if (data.success) setUser({ ...user, balance: data.balance });
  };

  const handleRoll = async () => {
    setLoading(true);
    const res = await fetch(`${API_URL}/roll`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user.id })
    });
    const data = await res.json();
    
    if (data.success) {
      setUser({ ...user, balance: user.balance - 100 });
      fetchInventory();
    } else {
      alert(data.error);
    }
    setLoading(false);
  };

  const handleDelete = async (itemId) => {
    const res = await fetch(`${API_URL}/inventory/${itemId}`, { method: 'DELETE' });
    const data = await res.json();
    
    if (res.ok && data.success) {
      alert(data.message);
      setUser({ ...user, balance: data.newBalance });
      fetchInventory();
    }
  };

  const getRarityStyle = (rarity) => {
    if (rarity === 'UR') return 'border-slate-900 bg-slate-900 text-rose-500 shadow-[0_0_15px_rgba(225,29,72,0.6)]';
    if (rarity === 'SSR') return 'border-yellow-400 bg-gradient-to-br from-yellow-50 to-amber-100 text-yellow-800 shadow-[0_0_10px_rgba(250,204,21,0.5)]';
    if (rarity === 'SR') return 'border-purple-400 bg-gradient-to-br from-purple-50 to-fuchsia-100 text-purple-800';
    return 'border-amber-700 bg-amber-50 text-amber-900';
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-900 to-slate-900 flex items-center justify-center p-4">
        <div className="bg-white/10 backdrop-blur-md p-8 rounded-2xl shadow-2xl border border-white/20 w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 tracking-wider drop-shadow-md">GACHA SIM</h1>
            <p className="text-slate-300 mt-2 font-medium">
              {isLoginMode ? 'Portal Masuk Pemain' : 'Registrasi Pemain Baru'}
            </p>
          </div>

          <form onSubmit={handleAuth} className="space-y-5">
            <div>
              <label className="block text-sm font-bold text-slate-300 mb-1">Username</label>
              <input 
                type="text" 
                required
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)} 
                className="w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-600 text-white focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30 outline-none transition-all placeholder-slate-500"
                placeholder="Masukkan username"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-300 mb-1">Password</label>
              <input 
                type="password" 
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)} 
                className="w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-slate-600 text-white focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30 outline-none transition-all placeholder-slate-500"
                placeholder="Masukkan kata sandi rahasia"
              />
            </div>
            
            <button 
              type="submit" 
              className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black tracking-widest py-3 rounded-xl transition-all shadow-[0_0_15px_rgba(6,182,212,0.4)] hover:shadow-[0_0_25px_rgba(6,182,212,0.6)] transform hover:-translate-y-1"
            >
              {isLoginMode ? 'LOGIN' : 'REGISTER'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-slate-400 text-sm font-medium">
              {isLoginMode ? "Belum terdaftar? " : "Sudah punya akses? "}
              <button 
                onClick={() => setIsLoginMode(!isLoginMode)}
                className="text-cyan-400 font-bold hover:text-cyan-300 hover:underline transition-colors"
              >
                {isLoginMode ? 'Buat Akun' : 'Masuk Sekarang'}
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4 md:p-8 font-sans text-slate-200">
      <div className="max-w-5xl mx-auto space-y-8">
        
        <div className="bg-white/10 backdrop-blur-lg border border-white/10 p-5 rounded-2xl shadow-xl flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h2 className="text-2xl font-black bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">Hallo, {user.username}!</h2>
            <div className="flex items-center gap-2 mt-1">
               <p className="text-cyan-400 font-black text-xl tracking-wide drop-shadow-[0_0_5px_rgba(34,211,238,0.5)]">
                 Saldo: {user.balance} <span className="text-sm font-semibold text-cyan-200">Crystal</span>
               </p>
            </div>
          </div>
          <div className="flex gap-3 w-full md:w-auto">
            <button 
              onClick={handleTopUp} 
              className="flex-1 md:flex-none bg-gradient-to-r from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 text-slate-900 px-6 py-2 rounded-xl font-black tracking-wide transition-all shadow-[0_0_10px_rgba(52,211,153,0.4)] hover:shadow-[0_0_15px_rgba(52,211,153,0.6)] transform hover:-translate-y-0.5"
            >
              + TOP UP
            </button>
            <button 
              onClick={() => setUser(null)} 
              className="flex-1 md:flex-none bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/50 hover:border-transparent px-6 py-2 rounded-xl font-bold transition-all"
            >
              Logout
            </button>
          </div>
        </div>

        <div className="relative overflow-hidden bg-gradient-to-b from-indigo-900 to-slate-900 p-10 rounded-3xl shadow-2xl border border-indigo-500/30 text-center">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent opacity-50"></div>
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
          <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>

          <div className="relative z-10">
            <h1 className="text-5xl md:text-6xl font-black mb-3 tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-blue-500 drop-shadow-lg">
              EVENT BANNER
            </h1>
            <p className="text-indigo-200 mb-8 font-semibold tracking-widest uppercase text-sm">
              Biaya Summon: <span className="text-cyan-300 font-black">100 Crystal</span> / Roll
            </p>
            
            <button 
              onClick={handleRoll} 
              disabled={loading || user.balance < 100}
              className={`relative group px-10 py-5 text-2xl font-black rounded-2xl transition-all w-full md:w-auto overflow-hidden ${
                user.balance < 100 
                  ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed' 
                  : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_0_20px_rgba(79,70,229,0.5)] hover:shadow-[0_0_30px_rgba(79,70,229,0.8)] transform hover:-translate-y-1 active:scale-95 border border-indigo-400/50'
              }`}
            >
              {!loading && user.balance >= 100 && (
                 <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]"></div>
              )}
              <span className="relative z-10 tracking-wider">
                {loading ? 'MENARIK...' : 'SUMMON'}
              </span>
            </button>
            
            {user.balance < 100 && (
              <p className="text-rose-400 font-bold mt-5 bg-rose-950/50 inline-block px-4 py-1 rounded-full border border-rose-900 animate-pulse">
                Crystal tidak mencukupi!
              </p>
            )}

            <div className="mt-8">
              <button 
                onClick={() => setShowInfo(true)}
                className="text-sm font-medium text-indigo-300 hover:text-cyan-300 hover:underline flex items-center justify-center gap-2 mx-auto transition-colors bg-black/20 px-6 py-2 rounded-full border border-white/5"
              > 
                Drop Rate & Item List
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 p-6 md:p-8 rounded-3xl shadow-xl backdrop-blur-sm">
          <div className="flex justify-between items-center mb-8 border-b border-white/10 pb-4">
             <h2 className="text-2xl font-black tracking-wide text-white">
               Inventory
             </h2>
             <span className="bg-indigo-600 text-white px-4 py-1 rounded-full text-sm font-bold shadow-[0_0_10px_rgba(79,70,229,0.5)]">
               {inventory.length} Item
             </span>
          </div>
          
          {inventory.length === 0 ? (
            <div className="text-center py-16 border-2 border-dashed border-slate-700 rounded-2xl bg-slate-800/30">
              <p className="text-slate-400 font-medium text-lg">Gudang penyimpanan masih kosong.</p>
              <p className="text-slate-500 text-sm mt-1">Lakukan summon untuk mendapatkan item!</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-5">
              {inventory.map((item) => (
                <div key={item.id} className={`group relative flex flex-col border-2 rounded-2xl p-3 text-center transition-all duration-300 hover:-translate-y-2 hover:z-10 bg-slate-800/80 backdrop-blur-md ${getRarityStyle(item.rarity)}`}>
                  
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20">
                     <span className={`inline-block px-3 py-1 rounded-full text-xs font-black tracking-widest shadow-lg ${
                       item.rarity === 'UR' ? 'bg-rose-600 text-white border border-rose-400' :
                       item.rarity === 'SSR' ? 'bg-yellow-500 text-yellow-950 border border-yellow-200' :
                       item.rarity === 'SR' ? 'bg-purple-500 text-white border border-purple-300' :
                       'bg-amber-700 text-amber-100 border border-amber-500'
                     }`}>
                       {item.rarity}
                     </span>
                  </div>

                  <div className="relative rounded-xl overflow-hidden mb-3 border border-white/10 mt-2 bg-black/50 aspect-square flex items-center justify-center">
                     <img 
                       src={item.image_url} 
                       alt={item.item_name} 
                       className="w-full h-full object-cover mix-blend-screen group-hover:scale-110 transition-transform duration-500"
                     />
                     <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
                  </div>
                  
                  <div className="flex-grow flex flex-col justify-end">
                     <p className="font-bold leading-snug mb-3 text-sm md:text-base line-clamp-2" title={item.item_name}>
                       {item.item_name}
                     </p>
                     
                     <button 
                       onClick={() => handleDelete(item.id)}
                       className="w-full bg-rose-500/10 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/30 hover:border-transparent font-bold py-2 rounded-xl text-sm transition-all duration-300"
                     >
                       Jual Item
                     </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
      
      {showInfo && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex justify-center items-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.8)] w-full max-w-md overflow-hidden flex flex-col max-h-[85vh]">
            
            <div className="bg-gradient-to-r from-indigo-900 to-slate-900 text-white p-5 flex justify-between items-center border-b border-slate-700">
              <h3 className="text-xl font-black tracking-wide text-cyan-400">Info Drop Rate</h3>
              <button 
                onClick={() => setShowInfo(false)}
                className="text-slate-400 hover:text-rose-400 bg-slate-800 hover:bg-slate-700 w-8 h-8 rounded-full flex items-center justify-center transition-colors font-bold"
              >
                X
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 custom-scrollbar">
              
              <div className="border border-rose-900/50 bg-rose-950/20 rounded-xl p-4 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/10 rounded-full blur-xl"></div>
                <div className="flex justify-between items-center mb-3 border-b border-rose-900/50 pb-2 relative z-10">
                  <span className="font-black text-rose-500 text-lg tracking-wider drop-shadow-[0_0_5px_rgba(225,29,72,0.8)]">UR</span>
                  <span className="bg-rose-600 text-white font-black px-3 py-1 rounded-md text-sm shadow-[0_0_10px_rgba(225,29,72,0.5)]">1%</span>
                </div>
                <ul className="list-disc list-inside text-sm text-slate-300 font-medium space-y-1 relative z-10">
                  <li>Star of Calvaria</li>
                  <li>Black Hole Creator</li>
                  <li>Genesis</li>
                </ul>
              </div>

              <div className="border border-yellow-700/50 bg-yellow-900/10 rounded-xl p-4">
                <div className="flex justify-between items-center mb-3 border-b border-yellow-700/50 pb-2">
                  <span className="font-black text-yellow-500 text-lg tracking-wider">SSR</span>
                  <span className="bg-yellow-500/20 text-yellow-400 border border-yellow-500/50 font-bold px-3 py-1 rounded-md text-sm">4%</span>
                </div>
                <ul className="list-disc list-inside text-sm text-slate-300 font-medium space-y-1">
                  <li>Pedang Excalibur</li>
                  <li>Tongkat Sihir Merlin</li>
                  <li>Busur Apollo</li>
                </ul>
              </div>

              <div className="border border-purple-700/50 bg-purple-900/10 rounded-xl p-4">
                <div className="flex justify-between items-center mb-3 border-b border-purple-700/50 pb-2">
                  <span className="font-black text-purple-400 text-lg tracking-wider">SR</span>
                  <span className="bg-purple-500/20 text-purple-300 border border-purple-500/50 font-bold px-3 py-1 rounded-md text-sm">20%</span>
                </div>
                <ul className="list-disc list-inside text-sm text-slate-300 font-medium space-y-1">
                  <li>Tameng Baja</li>
                  <li>Pedang Perak</li>
                  <li>Jubah Assassin</li>
                </ul>
              </div>

              <div className="border border-slate-700 bg-slate-800/50 rounded-xl p-4">
                <div className="flex justify-between items-center mb-3 border-b border-slate-600 pb-2">
                  <span className="font-black text-slate-400 text-lg tracking-wider">R</span>
                  <span className="bg-slate-700 text-slate-300 font-bold px-3 py-1 rounded-md text-sm">75%</span>
                </div>
                <ul className="list-disc list-inside text-sm text-slate-400 font-medium space-y-1">
                  <li>Ranting Kayu</li>
                  <li>Batu Kerikil</li>
                  <li>Sepatu Bolong</li>
                  <li>Baju Lusuh</li>
                </ul>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;