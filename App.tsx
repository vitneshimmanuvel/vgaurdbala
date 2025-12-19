
import React, { useState, useEffect, useMemo } from 'react';
import TrackingMap from './components/TrackingMap';
import CanteenOrdering from './components/CanteenOrdering';
import CanteenAdmin from './components/CanteenAdmin';
import { INITIAL_EMPLOYEES, DEPT_COLORS, ZONES } from './constants';
import { Employee, Department, VisitorLog, Gender } from './types';
import { getHRPolicyAnswer, analyzeSafetyHazard, generateSafetyPoster } from './services/geminiService';

const EXPIRATION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'tracking' | 'canteen' | 'safety'>('dashboard');
  const [canteenSubTab, setCanteenSubTab] = useState<'order' | 'admin'>('order');
  const [employees, setEmployees] = useState<Employee[]>(INITIAL_EMPLOYEES);
  const [visitorLogs, setVisitorLogs] = useState<VisitorLog[]>([]);
  const [emergencyActive, setEmergencyActive] = useState(false);
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<{role: 'user' | 'ai', text: string}[]>([]);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [hazardAnalysis, setHazardAnalysis] = useState<string | null>(null);
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [posterPrompt, setPosterPrompt] = useState('');

  // Filters for Tracking view
  const [genderFilter, setGenderFilter] = useState<Gender | 'All'>('All');
  const [deptFilter, setDeptFilter] = useState<Department | 'All'>('All');

  // Simulated real-time location updates with smoother step logic
  useEffect(() => {
    const interval = setInterval(() => {
      setEmployees(prev => prev.map(emp => {
        const currentZone = ZONES.find(z => z.id === emp.location.zone);
        if (!currentZone) return emp;
        
        // Slightly larger movement but constrained to zone for visual clarity
        let newX = emp.location.x + (Math.random() * 10 - 5);
        let newY = emp.location.y + (Math.random() * 10 - 5);
        
        newX = Math.max(currentZone.x + 25, Math.min(currentZone.x + currentZone.w - 25, newX));
        newY = Math.max(currentZone.y + 25, Math.min(currentZone.y + currentZone.h - 25, newY));

        return {
          ...emp,
          location: { ...emp.location, x: newX, y: newY }
        };
      }));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // Automatic expiration check for visitor passes
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setVisitorLogs(prev => {
        let changed = false;
        const updated = prev.map(log => {
          if (log.status === 'active' && now - log.entryTimestamp > EXPIRATION_DURATION_MS) {
            changed = true;
            return { ...log, status: 'expired' as const };
          }
          return log;
        });
        
        if (changed) {
          const expiredIds = updated
            .filter((log, idx) => log.status === 'expired' && prev[idx].status === 'active')
            .map(log => log.id);
          
          if (expiredIds.length > 0) {
            setEmployees(empPrev => empPrev.filter(emp => !expiredIds.includes(emp.id)));
          }
          return updated;
        }
        return prev;
      });
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const filteredEmployees = useMemo(() => {
    return employees.filter(emp => {
      const matchesGender = genderFilter === 'All' || emp.gender === genderFilter;
      const matchesDept = deptFilter === 'All' || emp.dept === deptFilter;
      return matchesGender && matchesDept;
    });
  }, [employees, genderFilter, deptFilter]);

  const handleIssuePass = (name: string, purpose: string, dept: Department) => {
    const id = `V-VIS-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = Date.now();
    const newLog: VisitorLog = {
      id,
      name,
      purpose,
      targetDept: dept,
      entryTime: new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      entryTimestamp: now,
      status: 'active'
    };

    const newVisitor: Employee = {
      id,
      name,
      dept: Department.VISITOR,
      gender: 'Male',
      location: { x: 300, y: 250, zone: 'Z5' },
      status: 'present',
      lastSeen: newLog.entryTime
    };

    setVisitorLogs(prev => [newLog, ...prev]);
    setEmployees(prev => [...prev, newVisitor]);
  };

  const handleLogExit = (id: string) => {
    const exitTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setVisitorLogs(prev => prev.map(log => 
      log.id === id ? { ...log, status: 'exited', exitTime } : log
    ));
    setEmployees(prev => prev.filter(emp => emp.id !== id));
  };

  const handleAskAI = async () => {
    if (!chatInput.trim()) return;
    const userMsg = chatInput;
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setChatInput('');
    setIsAiThinking(true);
    try {
      const res = await getHRPolicyAnswer(userMsg);
      setChatMessages(prev => [...prev, { role: 'ai', text: res.text }]);
    } catch (e: any) {
      setChatMessages(prev => [...prev, { role: 'ai', text: "Service temporarily unavailable. Our engineers are investigating." }]);
    } finally {
      setIsAiThinking(false);
    }
  };

  const renderDashboard = () => {
    const males = employees.filter(e => e.gender === 'Male').length;
    const females = employees.filter(e => e.gender === 'Female').length;
    
    return (
      <div className="space-y-10 pb-24 lg:pb-0 animate-slide-up">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Site Population', value: employees.length, color: 'blue', trend: '+2%' },
            { label: 'Active Visitors', value: employees.filter(e => e.dept === Department.VISITOR).length, color: 'rose', trend: 'STABLE' },
            { label: 'Female Force', value: females, color: 'pink', trend: '+12%' },
            { label: 'Male Force', value: males, color: 'indigo', trend: '-2%' },
          ].map((stat) => (
            <div key={stat.label} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.03)] transition-all hover:shadow-xl hover:translate-y-[-4px] group">
              <div className="flex justify-between items-start mb-6">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{stat.label}</p>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-lg ${stat.trend.includes('+') ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-400'}`}>
                  {stat.trend}
                </span>
              </div>
              <p className={`text-5xl font-black tracking-tighter ${stat.color === 'pink' ? 'text-pink-600' : stat.color === 'indigo' ? 'text-indigo-600' : stat.color === 'rose' ? 'text-rose-600' : `text-${stat.color}-600`}`}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none transition-transform group-hover:scale-110">
              <svg className="w-32 h-32 text-slate-900" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
            </div>
            <h3 className="text-2xl font-black text-slate-900 mb-10 tracking-tight">Distribution by Operational Unit</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-16 gap-y-8">
              {Object.values(Department).map((dept) => {
                const deptEmps = employees.filter(e => e.dept === dept);
                const count = deptEmps.length;
                const mCount = deptEmps.filter(e => e.gender === 'Male').length;
                const fCount = deptEmps.filter(e => e.gender === 'Female').length;
                return (
                  <div key={dept} className="group/dept">
                    <div className="flex justify-between items-end mb-3">
                      <div className="flex flex-col">
                        <span className="text-xs font-black text-slate-800 uppercase tracking-tight">{dept}</span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{mCount} M / {fCount} F</span>
                      </div>
                      <span className="text-lg font-black text-slate-900">{count}</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-4 overflow-hidden flex ring-4 ring-slate-50">
                      <div className="h-full transition-all duration-1000 shadow-sm opacity-80" style={{ width: `${(mCount/employees.length)*100}%`, backgroundColor: DEPT_COLORS[dept] }}></div>
                      <div className="h-full transition-all duration-1000" style={{ width: `${(fCount/employees.length)*100}%`, backgroundColor: DEPT_COLORS[dept] }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm relative overflow-hidden flex flex-col justify-center">
             <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
                <svg className="w-32 h-32 text-slate-900" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
             </div>
             <h3 className="text-2xl font-black text-slate-900 mb-10 tracking-tight">Diversity Matrix</h3>
             <div className="space-y-10">
               <div>
                  <div className="flex justify-between mb-3">
                    <span className="text-xs font-black text-slate-600 uppercase tracking-widest">Female Participation</span>
                    <span className="text-lg font-black text-pink-600">{Math.round((females/employees.length)*100)}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-6 overflow-hidden ring-4 ring-slate-50">
                    <div className="bg-pink-500 h-full rounded-full transition-all duration-1000 shimmer" style={{ width: `${(females/employees.length)*100}%` }}></div>
                  </div>
               </div>
               <div>
                  <div className="flex justify-between mb-3">
                    <span className="text-xs font-black text-slate-600 uppercase tracking-widest">Male Participation</span>
                    <span className="text-lg font-black text-indigo-600">{Math.round((males/employees.length)*100)}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-6 overflow-hidden ring-4 ring-slate-50">
                    <div className="bg-indigo-500 h-full rounded-full transition-all duration-1000 shimmer" style={{ width: `${(males/employees.length)*100}%` }}></div>
                  </div>
               </div>
             </div>
             <div className="mt-14 p-6 bg-blue-50/50 rounded-[2rem] border border-blue-100/50 relative overflow-hidden group">
                <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-blue-100/30 rounded-full blur-2xl group-hover:scale-150 transition-transform"></div>
                <div className="flex gap-4 relative z-10">
                  <div className="w-10 h-10 bg-blue-600 rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-blue-200">
                    <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                  </div>
                  <p className="text-xs text-blue-800 font-bold leading-relaxed">
                    Neural Insight: Workforce diversity has reached an all-time high in <span className="underline decoration-blue-300 decoration-2">Assembly Line B</span> this quarter.
                  </p>
                </div>
             </div>
          </div>
        </div>
      </div>
    );
  };

  const navItems = [
    { id: 'dashboard', label: 'Matrix', icon: 'M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z' },
    { id: 'tracking', label: 'Tracking', icon: 'M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z' },
    { id: 'canteen', label: 'Canteen', icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
    { id: 'safety', label: 'Safety', icon: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z' },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 overflow-hidden">
      {/* Sidebar for Desktop */}
      <nav className="hidden lg:flex w-80 bg-slate-900 text-slate-400 p-10 flex-col shrink-0 relative overflow-hidden">
        <div className="absolute -top-32 -left-32 w-80 h-80 bg-orange-600/10 rounded-full blur-[120px] pointer-events-none"></div>
        <div className="flex items-center gap-5 mb-16 relative z-10">
          <div className="w-14 h-14 bg-orange-600 rounded-[1.5rem] flex items-center justify-center shadow-[0_15px_30px_rgba(234,88,12,0.3)] ring-4 ring-orange-500/10">
            <span className="text-white font-black text-3xl">V</span>
          </div>
          <div>
            <h1 className="text-white font-black text-xl leading-none tracking-tight">V-GUARD</h1>
            <p className="text-[10px] uppercase tracking-[0.3em] font-black text-orange-500 mt-1.5">Industrial OS</p>
          </div>
        </div>

        <div className="space-y-3 flex-1 relative z-10">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-8 px-4">Operations Center</p>
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`w-full flex items-center gap-5 px-8 py-5 rounded-[1.5rem] transition-all duration-500 group relative ${
                activeTab === item.id ? 'bg-orange-600 text-white shadow-[0_20px_40px_rgba(234,88,12,0.3)]' : 'hover:bg-slate-800/60 hover:text-slate-100'
              }`}
            >
              <svg className={`w-6 h-6 transition-transform duration-500 ${activeTab === item.id ? 'scale-110' : 'group-hover:scale-110'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d={item.icon} />
              </svg>
              <span className="font-extrabold text-sm tracking-tight">{item.label}</span>
              {activeTab === item.id && (
                <div className="absolute left-[-4px] top-1/2 -translate-y-1/2 w-2 h-8 bg-white rounded-full shadow-[0_0_10px_white]"></div>
              )}
            </button>
          ))}
        </div>

        <div className="mt-auto pt-10 border-t border-slate-800 relative z-10">
           <div className="flex items-center gap-5 p-5 bg-slate-800/40 rounded-[2rem] border border-slate-700/50 backdrop-blur-sm group cursor-pointer transition-all hover:bg-slate-800/60">
              <div className="w-12 h-12 rounded-[1.25rem] bg-slate-700 flex items-center justify-center text-slate-300 font-bold text-sm overflow-hidden border border-slate-600 group-hover:scale-105 transition-transform">
                <img src="https://api.dicebear.com/7.x/pixel-art/svg?seed=commander&fontFamily=Plus Jakarta Sans" alt="Admin" />
              </div>
              <div>
                <p className="text-sm font-black text-white leading-tight">V-Commander</p>
                <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mt-1">HQ Command</p>
              </div>
           </div>
        </div>
      </nav>

      {/* Bottom Nav for Mobile */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 glass-panel border-t border-slate-200 z-[60] flex justify-around py-5 px-3 shadow-[0_-20px_50px_rgba(0,0,0,0.1)] rounded-t-[3rem]">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id as any)}
            className={`flex flex-col items-center gap-2 px-6 py-2 transition-all duration-300 rounded-[1.5rem] ${
              activeTab === item.id ? 'text-orange-600 bg-orange-50 shadow-inner' : 'text-slate-400'
            }`}
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d={item.icon} />
            </svg>
            <span className="text-[10px] font-black uppercase tracking-tighter">{item.label}</span>
          </button>
        ))}
      </nav>

      <main className="flex-1 overflow-auto bg-slate-50/50 relative">
        <header className="sticky top-0 z-50 bg-white/70 backdrop-blur-2xl border-b border-slate-100 px-10 py-6 flex justify-between items-center transition-all duration-500">
          <div className="flex items-center gap-8">
            <div className="lg:hidden flex items-center gap-4">
              <div className="w-12 h-12 bg-orange-600 rounded-[1.25rem] flex items-center justify-center shadow-lg shadow-orange-100">
                <span className="text-white font-black text-xl">V</span>
              </div>
            </div>
            <div className="flex flex-col">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight capitalize">
                {activeTab} Management
              </h2>
              <div className="flex items-center gap-2.5 mt-1.5">
                 <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-subtle-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]"></span>
                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">Main Hub • Kochi-VI • Real-Time Sync</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-5">
            <div className="hidden md:flex items-center gap-3 px-5 py-2.5 bg-white rounded-2xl border border-slate-100 shadow-sm transition-all hover:shadow-md">
               <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Network Health</span>
               <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100 uppercase">Excellent</span>
            </div>
            <button 
              onClick={() => setAiChatOpen(true)}
              className="p-4 bg-white border border-slate-100 text-blue-600 rounded-[1.25rem] hover:bg-blue-50 transition-all duration-500 shadow-sm relative group active:scale-90"
            >
              <svg className="w-7 h-7 group-hover:rotate-12 transition-transform duration-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
              <span className="absolute top-[-2px] right-[-2px] w-4 h-4 bg-red-500 rounded-full border-[3px] border-white animate-pulse shadow-xl"></span>
            </button>
          </div>
        </header>

        <div className="p-8 lg:p-12 max-w-[1700px] mx-auto min-h-[calc(100vh-80px)]">
          {activeTab === 'dashboard' && renderDashboard()}
          {activeTab === 'tracking' && (
            <div className="space-y-10">
              <div className="flex flex-col md:flex-row gap-6 items-start md:items-center bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-[0_15px_40px_rgba(0,0,0,0.02)]">
                <div className="flex items-center gap-5 px-6 border-r border-slate-100 h-10 shrink-0">
                   <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Filters</span>
                   <div className="flex gap-2">
                      {['All', 'Male', 'Female'].map(g => (
                        <button key={g} onClick={() => setGenderFilter(g as any)} className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase transition-all duration-500 ${genderFilter === g ? 'bg-slate-900 text-white shadow-xl translate-y-[-2px]' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}>{g}</button>
                      ))}
                   </div>
                </div>
                <div className="flex items-center gap-5 px-6 overflow-x-auto no-scrollbar w-full md:w-auto h-10">
                   <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest shrink-0">Departments</span>
                   <div className="flex gap-2">
                      <button onClick={() => setDeptFilter('All')} className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase whitespace-nowrap transition-all duration-500 ${deptFilter === 'All' ? 'bg-slate-900 text-white shadow-xl translate-y-[-2px]' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}>Global Floor</button>
                      {Object.values(Department).map(d => (
                        <button key={d} onClick={() => setDeptFilter(d)} className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase whitespace-nowrap transition-all duration-500 ${deptFilter === d ? 'bg-slate-900 text-white shadow-xl translate-y-[-2px]' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}>{d}</button>
                      ))}
                   </div>
                </div>
              </div>
              <TrackingMap employees={filteredEmployees} emergencyZoneId={emergencyActive ? 'Z1' : null} />
            </div>
          )}
          {activeTab === 'canteen' && (
            <div className="space-y-10">
               <div className="flex bg-white p-2 rounded-[2.5rem] border border-slate-100 shadow-[0_15px_40px_rgba(0,0,0,0.02)] w-full max-w-xl mx-auto overflow-hidden ring-4 ring-slate-50">
                  <button onClick={() => setCanteenSubTab('order')} className={`flex-1 py-4 rounded-[2rem] text-[10px] font-black tracking-[0.2em] transition-all duration-700 ${canteenSubTab === 'order' ? 'bg-orange-600 text-white shadow-2xl translate-y-[-2px]' : 'text-slate-400 hover:text-slate-600'}`}>MEAL BOOKING</button>
                  <button onClick={() => setCanteenSubTab('admin')} className={`flex-1 py-4 rounded-[2rem] text-[10px] font-black tracking-[0.2em] transition-all duration-700 ${canteenSubTab === 'admin' ? 'bg-orange-600 text-white shadow-2xl translate-y-[-2px]' : 'text-slate-400 hover:text-slate-600'}`}>CANTEEN OPS</button>
               </div>
               {canteenSubTab === 'order' ? <CanteenOrdering /> : <CanteenAdmin visitorLogs={visitorLogs} onIssuePass={handleIssuePass} onLogExit={handleLogExit} />}
            </div>
          )}
          {activeTab === 'safety' && (
             <div className="animate-slide-up">
                <div className="bg-white p-12 lg:p-20 rounded-[4rem] border border-slate-100 shadow-[0_25px_60px_rgba(0,0,0,0.03)] relative overflow-hidden">
                   <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-red-500/5 rounded-full blur-[100px] pointer-events-none"></div>
                   <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-8 mb-16 relative z-10">
                     <div className="flex flex-col">
                        <h3 className="text-3xl font-black text-slate-900 tracking-tight">Industrial Safety Matrix</h3>
                        <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mt-2">Neural Monitoring & Response Engine</p>
                     </div>
                     <button 
                       onClick={() => setEmergencyActive(!emergencyActive)}
                       className={`w-full sm:w-auto px-12 py-6 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] transition-all duration-700 shadow-2xl active:scale-90 ${
                         emergencyActive ? 'bg-red-600 text-white animate-pulse' : 'bg-red-50 text-red-600 border border-red-100 hover:bg-red-100 shadow-red-100/50'
                       }`}
                     >
                       {emergencyActive ? 'DEACTIVATE EMERGENCY MODE' : 'INITIATE EVACUATION PROTOCOL'}
                     </button>
                   </div>
                   <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 relative z-10">
                     <div className="space-y-8">
                       <h4 className="text-sm font-black text-slate-900 uppercase tracking-[0.2em] flex items-center gap-4">
                         <span className="w-10 h-10 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-50">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                         </span>
                         Vision AI Auditing
                       </h4>
                       <div className="group relative border-2 border-dashed border-slate-200 rounded-[3rem] p-16 text-center hover:border-blue-400 hover:bg-blue-50/50 transition-all duration-700 cursor-pointer overflow-hidden shadow-inner">
                         <div className="absolute inset-0 bg-slate-50 group-hover:opacity-0 transition-opacity duration-700"></div>
                         <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                         <div className="relative z-20">
                           <div className="w-20 h-20 bg-white rounded-[2rem] flex items-center justify-center mx-auto mb-8 shadow-2xl group-hover:scale-110 group-hover:rotate-6 transition-transform duration-700 border border-slate-100">
                             <svg className="w-10 h-10 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                           </div>
                           <p className="text-lg font-black text-slate-900 tracking-tight">Auditing Visual Analysis</p>
                           <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-3">Multimodal Safety Protocol Engine Ready</p>
                         </div>
                       </div>
                     </div>
                     <div className="space-y-8">
                        <h4 className="text-sm font-black text-slate-900 uppercase tracking-[0.2em] flex items-center gap-4">
                          <span className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-50">
                             <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                          </span>
                          Compliance Documentation
                        </h4>
                        <div className="flex gap-5">
                           <input placeholder="Compliance query..." className="flex-1 bg-slate-50 border border-slate-100 rounded-[1.75rem] px-8 py-5 text-sm font-bold placeholder:text-slate-300 focus:ring-8 focus:ring-blue-500/5 focus:border-blue-500 outline-none transition-all duration-500" />
                           <button className="px-10 bg-slate-900 text-white rounded-[1.75rem] font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 shadow-2xl transition-all active:scale-95">Neural Process</button>
                        </div>
                        <div className="p-10 bg-slate-50/50 rounded-[3rem] border border-slate-100 border-dashed text-center">
                           <div className="w-16 h-16 bg-white rounded-[1.5rem] flex items-center justify-center mx-auto mb-6 shadow-sm">
                              <svg className="w-8 h-8 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                           </div>
                           <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.3em] italic">Awaiting Parameters</p>
                        </div>
                     </div>
                   </div>
                </div>
             </div>
          )}
        </div>
      </main>

      {/* AI Assistant - Large Professional Flyout */}
      {aiChatOpen && (
        <div className="fixed inset-0 z-[100] flex items-end lg:items-center justify-end p-6 lg:p-12 pointer-events-none">
           <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md pointer-events-auto transition-opacity duration-700" onClick={() => setAiChatOpen(false)}></div>
           <div className="w-full lg:w-[500px] h-[85vh] lg:h-[750px] bg-white shadow-[0_40px_100px_-15px_rgba(0,0,0,0.3)] rounded-[3.5rem] flex flex-col relative pointer-events-auto animate-slide-up border border-white/50 overflow-hidden">
              <div className="p-10 border-b border-slate-50 flex justify-between items-center bg-slate-900 text-white relative">
                 <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 rounded-full blur-[80px] pointer-events-none"></div>
                 <div className="flex items-center gap-6 relative z-10">
                    <div className="w-16 h-16 bg-blue-600 rounded-[1.75rem] flex items-center justify-center shadow-2xl shadow-blue-500/20 animate-subtle-pulse border border-blue-400/20">
                       <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                    </div>
                    <div>
                       <h3 className="font-black text-xl tracking-tight leading-none">V-Neural Engine</h3>
                       <p className="text-[10px] text-blue-400 font-black uppercase tracking-[0.2em] mt-2">Core Operational Intelligence</p>
                    </div>
                 </div>
                 <button onClick={() => setAiChatOpen(false)} className="bg-white/10 p-3 rounded-2xl hover:bg-white/20 transition-all active:scale-90 relative z-10">
                   <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                 </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-10 space-y-8 bg-slate-50/20 no-scrollbar">
                 {chatMessages.length === 0 && (
                   <div className="h-full flex flex-col items-center justify-center text-center px-10 animate-slide-up">
                      <div className="w-24 h-24 bg-white shadow-2xl rounded-[3rem] flex items-center justify-center mb-8 border border-slate-50 ring-12 ring-slate-50/50">
                        <svg className="w-12 h-12 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
                      </div>
                      <h4 className="text-2xl font-black text-slate-900 mb-3 tracking-tight">Facility Neural Hub</h4>
                      <p className="text-sm font-bold text-slate-400 leading-relaxed">Active monitoring, policy retrieval, and operational guidance at your command.</p>
                   </div>
                 )}
                 {chatMessages.map((msg, idx) => (
                   <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-slide-up`}>
                      <div className={`max-w-[85%] px-7 py-5 rounded-[2.25rem] text-[13px] font-bold leading-relaxed shadow-xl ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-tr-none shadow-blue-100' : 'bg-white text-slate-800 border border-slate-50 rounded-tl-none'}`}>
                         {msg.text}
                      </div>
                   </div>
                 ))}
                 {isAiThinking && (
                   <div className="flex justify-start">
                      <div className="bg-white border border-slate-50 px-7 py-4 rounded-[2rem] rounded-tl-none flex gap-2 shadow-sm">
                         <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></span>
                         <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.1s]"></span>
                         <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.2s]"></span>
                      </div>
                   </div>
                 )}
              </div>

              <div className="p-10 bg-white border-t border-slate-50 rounded-b-[3.5rem] relative">
                 <div className="flex gap-4">
                    <input 
                      value={chatInput} 
                      onChange={e => setChatInput(e.target.value)} 
                      onKeyPress={e => e.key === 'Enter' && handleAskAI()} 
                      placeholder="Input query for V-Neural..." 
                      className="flex-1 bg-slate-50 border border-slate-100 rounded-[1.75rem] px-8 py-5 text-sm font-bold outline-none focus:ring-8 focus:ring-blue-500/5 transition-all duration-500 placeholder:text-slate-300" 
                    />
                    <button onClick={handleAskAI} className="p-5 bg-blue-600 text-white rounded-[1.75rem] shadow-2xl shadow-blue-500/20 hover:bg-blue-700 transition-all active:scale-90 group">
                      <svg className="w-7 h-7 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
                    </button>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default App;
