
import React, { useState, useRef, useEffect } from 'react';
import { MEALS, DEPT_COLORS } from '../constants';
import { Shift, VisitorLog, Department } from '../types';

interface CanteenAdminProps {
  visitorLogs: VisitorLog[];
  onIssuePass: (name: string, purpose: string, dept: Department) => void;
  onLogExit: (id: string) => void;
}

const CanteenAdmin: React.FC<CanteenAdminProps> = ({ visitorLogs, onIssuePass, onLogExit }) => {
  const [activeTab, setActiveTab] = useState<'meals' | 'visitors' | 'scanner'>('meals');
  const [newVisitor, setNewVisitor] = useState({ name: '', purpose: '', dept: Department.ADMIN });
  const [scanResult, setScanResult] = useState<{ status: 'success' | 'error' | null, message: string }>({ status: null, message: '' });
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  // Mock data for admin view
  const shiftStats = [
    { shift: Shift.SHIFT_1, count: 145, visitors: 12, topItem: 'Masala Dosa' },
    { shift: Shift.SHIFT_2, count: 210, visitors: 5, topItem: 'Kerala Thali' },
    { shift: Shift.SHIFT_3, count: 85, visitors: 2, topItem: 'Chapati & Curry' },
  ];

  const handleIssuePass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVisitor.name || !newVisitor.purpose) return;
    onIssuePass(newVisitor.name, newVisitor.purpose, newVisitor.dept);
    setNewVisitor({ name: '', purpose: '', dept: Department.ADMIN });
  };

  const getStatusStyle = (status: VisitorLog['status']) => {
    switch (status) {
      case 'active': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'exited': return 'bg-slate-100 text-slate-500 border-slate-200';
      case 'expired': return 'bg-rose-100 text-rose-700 border-rose-200';
      default: return 'bg-slate-100 text-slate-500 border-slate-200';
    }
  };

  // Camera handling
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraActive(true);
      }
    } catch (err) {
      setScanResult({ status: 'error', message: 'Camera access denied or unavailable.' });
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
      setIsCameraActive(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'scanner') {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [activeTab]);

  // Automated Logging Logic
  const processScannedId = (id: string) => {
    const visitor = visitorLogs.find(log => log.id === id);
    
    if (visitor) {
      if (visitor.status === 'active') {
        onLogExit(id);
        setScanResult({ status: 'success', message: `Exit logged for ${visitor.name}` });
      } else {
        setScanResult({ status: 'error', message: `Pass ${id} is already ${visitor.status}` });
      }
    } else {
      // In a real system, this might fetch an invite or pre-reg record
      setScanResult({ status: 'error', message: `Invalid or Unknown QR Code: ${id}` });
    }

    // Reset result after 3 seconds
    setTimeout(() => setScanResult({ status: null, message: '' }), 3000);
  };

  const simulateScan = () => {
    const activeVisitors = visitorLogs.filter(v => v.status === 'active');
    if (activeVisitors.length > 0) {
      const randomVisitor = activeVisitors[Math.floor(Math.random() * activeVisitors.length)];
      processScannedId(randomVisitor.id);
    } else {
      setScanResult({ status: 'error', message: 'No active visitors to simulate exit scan.' });
      setTimeout(() => setScanResult({ status: null, message: '' }), 3000);
    }
  };

  return (
    <div className="space-y-8 pb-20 lg:pb-0 animate-slide-up">
      {/* Sub-navigation */}
      <div className="flex bg-white p-2 rounded-[2rem] border border-slate-100 shadow-sm max-w-2xl mx-auto ring-4 ring-slate-50 overflow-hidden">
        {[
          { id: 'meals', label: 'Meal Matrix', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2' },
          { id: 'visitors', label: 'Pass Management', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
          { id: 'scanner', label: 'QR Scan Terminal', icon: 'M12 4v1m6 11h2m-6 0h-2v4m0-11v-3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z' }
        ].map(tab => (
          <button 
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 flex items-center justify-center gap-3 py-4 rounded-[1.75rem] text-[10px] font-black uppercase tracking-widest transition-all duration-500 ${
              activeTab === tab.id ? 'bg-slate-900 text-white shadow-2xl scale-105 z-10' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d={tab.icon} /></svg>
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {activeTab === 'meals' && (
        <div className="space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {shiftStats.map((stat) => (
              <div key={stat.shift} className="bg-white p-10 rounded-[2.5rem] border border-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.02)] transition-all hover:shadow-xl group">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-8">{stat.shift}</h4>
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-5xl font-black text-slate-900 tracking-tighter">{stat.count}</p>
                    <p className="text-xs font-bold text-slate-500 mt-2 uppercase tracking-tight">Active Demand</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-blue-600 tracking-tight">{stat.visitors}</p>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Visitors</p>
                  </div>
                </div>
                <div className="mt-8 pt-8 border-t border-slate-50 flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Trending: <span className="text-slate-900">{stat.topItem}</span></p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-white rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden p-10">
              <div className="flex justify-between items-center mb-10">
                <h3 className="text-xl font-black text-slate-900 tracking-tight">Inventory Intensity</h3>
                <button className="text-[10px] font-black uppercase text-blue-600 hover:underline tracking-widest">Export Dataset</button>
              </div>
              <div className="space-y-8">
                {MEALS.map((meal) => (
                  <div key={meal.id} className="group cursor-default">
                    <div className="flex justify-between items-end mb-3">
                      <span className="text-xs font-black text-slate-800 uppercase tracking-tight">{meal.name}</span>
                      <span className="text-sm font-black text-slate-900">{Math.floor(Math.random() * 100)} Order Units</span>
                    </div>
                    <div className="w-full bg-slate-50 rounded-full h-4 overflow-hidden ring-4 ring-slate-50/50">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 shimmer ${meal.type === 'Veg' ? 'bg-emerald-500' : 'bg-rose-500'}`} 
                        style={{ width: `${Math.random() * 60 + 20}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-[3rem] border border-slate-100 shadow-sm p-10 overflow-hidden relative">
               <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
                  <svg className="w-32 h-32 text-slate-900" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
               </div>
               <h3 className="text-xl font-black text-slate-900 mb-10 tracking-tight">Real-time Feed</h3>
               <div className="space-y-6">
                {[
                  { id: 'VG102', time: '12:45 PM', meal: 'Kerala Thali' },
                  { id: 'V-VIS09', time: '12:42 PM', meal: 'Chicken Biryani' },
                  { id: 'VG045', time: '12:40 PM', meal: 'Kerala Thali' },
                  { id: 'VG088', time: '12:35 PM', meal: 'Masala Dosa' },
                  { id: 'VG021', time: '12:30 PM', meal: 'Kerala Thali' },
                ].map((log, i) => (
                  <div key={i} className="flex justify-between items-center bg-slate-50/50 p-4 rounded-2xl hover:bg-white hover:shadow-md transition-all border border-transparent hover:border-slate-100 group">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-blue-500 group-hover:scale-125 transition-transform"></div>
                      <div>
                        <p className="text-xs font-black text-slate-900">{log.id}</p>
                        <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest">{log.meal}</p>
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400 font-black uppercase">{log.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'visitors' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm h-fit">
            <h3 className="text-xl font-black text-slate-900 mb-10 tracking-tight">Manual Provisioning</h3>
            <form onSubmit={handleIssuePass} className="space-y-6">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Identity Signature</label>
                <input 
                  type="text" 
                  value={newVisitor.name}
                  onChange={e => setNewVisitor({...newVisitor, name: e.target.value})}
                  className="w-full bg-slate-50 border-slate-100 rounded-2xl px-6 py-4 text-sm font-bold focus:ring-8 focus:ring-orange-500/5 focus:border-orange-500 border transition-all"
                  placeholder="Legal Full Name"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Operational Objective</label>
                <input 
                  type="text" 
                  value={newVisitor.purpose}
                  onChange={e => setNewVisitor({...newVisitor, purpose: e.target.value})}
                  className="w-full bg-slate-50 border-slate-100 rounded-2xl px-6 py-4 text-sm font-bold focus:ring-8 focus:ring-orange-500/5 focus:border-orange-500 border transition-all"
                  placeholder="e.g. System Audit, QA Review"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Destination Node</label>
                <select 
                  value={newVisitor.dept}
                  onChange={e => setNewVisitor({...newVisitor, dept: e.target.value as Department})}
                  className="w-full bg-slate-50 border-slate-100 rounded-2xl px-6 py-4 text-sm font-bold focus:ring-8 focus:ring-orange-500/5 focus:border-orange-500 border transition-all appearance-none"
                >
                  {Object.values(Department).filter(d => d !== Department.VISITOR).map(dept => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>
              <button 
                type="submit"
                className="w-full py-5 bg-orange-600 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-widest hover:bg-orange-700 transition-all shadow-2xl shadow-orange-200 mt-4 active:scale-95"
              >
                Provision Digital Pass
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden flex flex-col">
            <div className="p-10 border-b border-slate-50 flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900 tracking-tight">Access Registry</h3>
              <div className="flex gap-4">
                <span className="flex items-center gap-2 text-[10px] font-black text-emerald-600 uppercase tracking-widest">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span> Active
                </span>
                <span className="flex items-center gap-2 text-[10px] font-black text-rose-600 uppercase tracking-widest">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> Expired
                </span>
              </div>
            </div>
            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left">
                <thead className="bg-slate-50/50 text-slate-400 uppercase text-[9px] font-black tracking-[0.2em]">
                  <tr>
                    <th className="px-10 py-6">Subject</th>
                    <th className="px-10 py-6">Objective / Node</th>
                    <th className="px-10 py-6">Timeline</th>
                    <th className="px-10 py-6">State</th>
                    <th className="px-10 py-6 text-right">Operations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {visitorLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-10 py-20 text-center text-slate-300 font-black uppercase tracking-widest italic">Matrix is empty</td>
                    </tr>
                  ) : (
                    visitorLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="px-10 py-6">
                          <p className="font-black text-slate-900 text-sm group-hover:text-blue-600 transition-colors">{log.name}</p>
                          <p className="text-[10px] text-slate-400 font-black tracking-widest mt-1">{log.id}</p>
                        </td>
                        <td className="px-10 py-6">
                          <p className="font-bold text-slate-700 text-xs">{log.purpose}</p>
                          <p className="text-[10px] font-black uppercase tracking-tight mt-1" style={{ color: DEPT_COLORS[log.targetDept] }}>{log.targetDept}</p>
                        </td>
                        <td className="px-10 py-6">
                          <p className="text-slate-600 font-bold text-xs flex items-center gap-1.5">
                            <svg className="w-3 h-3 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                            In: {log.entryTime}
                          </p>
                          <p className="text-slate-400 font-bold text-xs mt-1 flex items-center gap-1.5">
                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                            Out: {log.exitTime || '--:--'}
                          </p>
                        </td>
                        <td className="px-10 py-6">
                          <span className={`px-4 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${getStatusStyle(log.status)}`}>
                            {log.status}
                          </span>
                        </td>
                        <td className="px-10 py-6 text-right">
                          {log.status === 'active' && (
                            <button 
                              onClick={() => onLogExit(log.id)}
                              className="bg-white border border-slate-200 text-slate-900 px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-900 hover:text-white transition-all shadow-sm active:scale-95"
                            >
                              Finalize Exit
                            </button>
                          )}
                          {log.status === 'expired' && (
                             <span className="text-[9px] font-black text-rose-400 uppercase tracking-widest italic">Invalidated</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'scanner' && (
        <div className="max-w-4xl mx-auto space-y-10">
          <div className="bg-white p-10 lg:p-16 rounded-[4rem] border border-slate-100 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-blue-500/5 rounded-full blur-[100px] pointer-events-none"></div>
            
            <div className="flex flex-col items-center text-center mb-12">
               <h3 className="text-3xl font-black text-slate-900 tracking-tight mb-2">Access Scanning Terminal</h3>
               <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Automated Entry/Exit Recognition Engine</p>
            </div>

            <div className="relative max-w-lg mx-auto aspect-square bg-slate-900 rounded-[3rem] shadow-2xl overflow-hidden border-[12px] border-slate-900 ring-8 ring-slate-100 group">
               {/* Success/Error Overlays */}
               {scanResult.status && (
                 <div className={`absolute inset-0 z-20 flex items-center justify-center backdrop-blur-md animate-fade-in ${
                   scanResult.status === 'success' ? 'bg-emerald-600/60' : 'bg-rose-600/60'
                 }`}>
                   <div className="bg-white p-8 rounded-[2.5rem] shadow-2xl text-center animate-slide-up transform scale-110">
                      <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 ${
                        scanResult.status === 'success' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'
                      }`}>
                         {scanResult.status === 'success' ? (
                           <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                         ) : (
                           <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                         )}
                      </div>
                      <p className="text-sm font-black text-slate-900 uppercase tracking-widest">{scanResult.message}</p>
                   </div>
                 </div>
               )}

               {/* Live Feed */}
               <video 
                 ref={videoRef} 
                 autoPlay 
                 playsInline 
                 className={`w-full h-full object-cover transition-opacity duration-1000 ${isCameraActive ? 'opacity-100' : 'opacity-0'}`} 
               />
               
               {/* Scanning Overlay UI */}
               {!scanResult.status && (
                 <>
                   <div className="absolute inset-0 border-[60px] border-black/40 pointer-events-none"></div>
                   <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 border-2 border-white/50 rounded-[2.5rem] flex items-center justify-center">
                      <div className="w-full h-1 bg-blue-500 shadow-[0_0_20px_blue] absolute top-0 animate-[scan_2s_ease-in-out_infinite]"></div>
                      <div className="absolute -top-4 -left-4 w-8 h-8 border-t-4 border-l-4 border-white rounded-tl-xl"></div>
                      <div className="absolute -top-4 -right-4 w-8 h-8 border-t-4 border-r-4 border-white rounded-tr-xl"></div>
                      <div className="absolute -bottom-4 -left-4 w-8 h-8 border-b-4 border-l-4 border-white rounded-bl-xl"></div>
                      <div className="absolute -bottom-4 -right-4 w-8 h-8 border-b-4 border-r-4 border-white rounded-br-xl"></div>
                   </div>
                   <div className="absolute bottom-10 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-md px-6 py-3 rounded-full border border-white/20 whitespace-nowrap">
                      <p className="text-[10px] font-black text-white uppercase tracking-[0.2em] flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        Terminal Active • Seeking QR Signal
                      </p>
                   </div>
                 </>
               )}
            </div>

            <div className="mt-12 flex flex-col sm:flex-row gap-4 justify-center">
               <button 
                 onClick={simulateScan}
                 className="px-10 py-5 bg-slate-900 text-white rounded-[1.75rem] font-black text-xs uppercase tracking-widest hover:bg-slate-800 shadow-2xl transition-all active:scale-95"
               >
                 Test Recognition Engine
               </button>
               <button 
                 onClick={() => setActiveTab('visitors')}
                 className="px-10 py-5 bg-white border border-slate-200 text-slate-900 rounded-[1.75rem] font-black text-xs uppercase tracking-widest hover:bg-slate-50 shadow-sm transition-all active:scale-95"
               >
                 Manual Entry Console
               </button>
            </div>

            <div className="mt-16 p-8 bg-blue-50/50 rounded-[2.5rem] border border-blue-100/50">
               <div className="flex gap-5">
                  <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-blue-200">
                    <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest mb-1">Optical Authentication Protocol</h4>
                    <p className="text-[11px] text-blue-700 font-bold leading-relaxed">
                      This terminal uses high-precision optical recognition to automatically detect, validate, and synchronize visitor timeline events with the central V-Guard Matrix.
                    </p>
                  </div>
               </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes scan {
          0%, 100% { top: 0%; opacity: 0; }
          10%, 90% { opacity: 1; }
          50% { top: 100%; }
        }
        .animate-fade-in {
          animation: fadeIn 0.3s ease-out forwards;
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default CanteenAdmin;
