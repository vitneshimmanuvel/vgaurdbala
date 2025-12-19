
import React, { useState, useRef, useEffect } from 'react';
import { ZONES, DEPT_COLORS } from '../constants';
import { Employee } from '../types';

interface TrackingMapProps {
  employees: Employee[];
  emergencyZoneId: string | null;
}

const TrackingMap: React.FC<TrackingMapProps> = ({ employees, emergencyZoneId }) => {
  const [activeZone, setActiveZone] = useState<string | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  
  // Navigation State
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const lastPointerPos = useRef({ x: 0, y: 0 });
  const mapRef = useRef<SVGSVGElement>(null);

  // Zoom Logic: Enhanced to zoom towards mouse pointer
  const handleWheel = (e: React.WheelEvent) => {
    if (!mapRef.current) return;
    e.preventDefault();
    
    const rect = mapRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const factor = Math.pow(1.1, -e.deltaY / 100); 
    const newScale = Math.min(Math.max(transform.scale * factor, 0.4), 6);
    
    const pointX = (mouseX - transform.x) / transform.scale;
    const pointY = (mouseY - transform.y) / transform.scale;

    const newX = mouseX - pointX * newScale;
    const newY = mouseY - pointY * newScale;

    setTransform({ x: newX, y: newY, scale: newScale });
  };

  // Pan Logic
  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return; 
    setIsDragging(true);
    lastPointerPos.current = { x: e.clientX, y: e.clientY };
    (e.target as Element).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPointerPos.current.x;
    const dy = e.clientY - lastPointerPos.current.y;
    
    setTransform(prev => ({
      ...prev,
      x: prev.x + dx,
      y: prev.y + dy
    }));
    
    lastPointerPos.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    (e.target as Element).releasePointerCapture(e.pointerId);
  };

  const resetMap = () => setTransform({ x: 0, y: 0, scale: 1 });

  return (
    <div className="flex flex-col lg:flex-row gap-8 h-full min-h-[720px] animate-in fade-in duration-700">
      {/* High-Fidelity Map Matrix */}
      <div className="flex-1 bg-white rounded-[2.5rem] premium-shadow border border-slate-100 p-8 flex flex-col relative overflow-hidden group/map">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
          <div className="text-left">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Industrial HUD Matrix</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse"></span>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Global Floor Node • Total: {employees.length} Active Signals</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(DEPT_COLORS).map(([dept, color]) => (
              <div key={dept} className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-xl border border-slate-100 shadow-sm transition-transform hover:scale-105">
                <span className="w-2.5 h-2.5 rounded-full ring-2 ring-white shadow-sm" style={{ backgroundColor: color }}></span>
                <span className="text-[9px] font-black text-slate-500 uppercase tracking-tight">{dept}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={`flex-1 relative border border-slate-100 rounded-[2.5rem] bg-slate-50/50 factory-map overflow-hidden shadow-inner select-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}>
          {/* Controls Overlay */}
          <div className="absolute bottom-8 right-8 z-20 flex flex-col gap-3">
            <div className="bg-slate-900/90 backdrop-blur-xl p-2 rounded-2xl flex flex-col gap-1 shadow-2xl border border-white/10">
              <button 
                onClick={() => setTransform(p => ({ ...p, scale: Math.min(p.scale * 1.2, 6) }))}
                className="w-10 h-10 flex items-center justify-center text-white hover:bg-white/10 rounded-xl transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 6v12M6 12h12" /></svg>
              </button>
              <div className="h-px bg-white/10 mx-2" />
              <button 
                onClick={() => setTransform(p => ({ ...p, scale: Math.max(p.scale / 1.2, 0.4) }))}
                className="w-10 h-10 flex items-center justify-center text-white hover:bg-white/10 rounded-xl transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M20 12H4" /></svg>
              </button>
            </div>
            <button 
              onClick={resetMap}
              className="bg-white p-3 rounded-2xl shadow-xl border border-slate-100 text-slate-900 hover:bg-slate-50 transition-all active:scale-90"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            </button>
          </div>

          <svg 
            ref={mapRef}
            width="100%" 
            height="100%" 
            viewBox="0 0 800 500" 
            className="w-full h-full touch-none"
            preserveAspectRatio="xMidYMid meet"
            onWheel={handleWheel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          >
            <defs>
              <filter id="marker-glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>
            
            <g transform={`translate(${transform.x}, ${transform.y}) scale(${transform.scale})`} className="transition-transform duration-100 ease-out">
              {/* Zones */}
              {ZONES.map((zone) => (
                <g key={zone.id} onMouseEnter={() => setActiveZone(zone.id)} onMouseLeave={() => setActiveZone(null)}>
                  <rect
                    x={zone.x} y={zone.y} width={zone.w} height={zone.h} rx="24"
                    className={`transition-all duration-700 ease-in-out ${
                      emergencyZoneId === zone.id 
                        ? 'fill-red-500/5 stroke-red-500 stroke-[4] animate-pulse' 
                        : activeZone === zone.id ? 'fill-blue-500/5 stroke-blue-400 stroke-[1.5]' : 'fill-white/70 stroke-slate-200 stroke-[1]'
                    }`}
                  />
                  <text x={zone.x + 20} y={zone.y + 36} className={`text-[10px] font-black uppercase tracking-[0.15em] ${emergencyZoneId === zone.id ? 'fill-red-600' : 'fill-slate-400'} opacity-70 pointer-events-none transition-colors duration-500`}>
                    {zone.name}
                  </text>
                </g>
              ))}

              {/* Employee & Visitor Markers with Visible Details */}
              {employees.map((emp) => {
                const isActive = selectedEmployee?.id === emp.id;
                
                return (
                  <g 
                    key={emp.id} 
                    className="cursor-pointer group/marker"
                    onClick={(e) => { e.stopPropagation(); setSelectedEmployee(emp); }}
                  >
                    {/* Signal Trace Layer */}
                    <circle 
                        cx={emp.location.x} 
                        cy={emp.location.y} 
                        r={isActive ? "18" : "14"} 
                        className={`fill-none stroke-[1] marker-transition ${isActive ? 'stroke-blue-500 animate-[ping_3s_infinite]' : 'stroke-slate-200 opacity-0 group-hover/marker:opacity-100'}`} 
                    />

                    {/* Information Label Overlay - ALWAYS VISIBLE as per request */}
                    <g className="marker-transition transition-opacity duration-300">
                        {/* Background for readability */}
                        <rect 
                            x={emp.location.x - 45} 
                            y={emp.location.y - 45} 
                            width="90" 
                            height="28" 
                            rx="10" 
                            className={`fill-white/90 stroke-slate-200 stroke-[1] pointer-events-none marker-transition ${isActive ? 'stroke-blue-400 fill-white shadow-xl' : 'shadow-sm'}`} 
                        />
                        {/* Name */}
                        <text 
                            x={emp.location.x} 
                            y={emp.location.y - 31} 
                            textAnchor="middle" 
                            className={`text-[9px] font-black pointer-events-none marker-transition uppercase tracking-tight ${isActive ? 'fill-blue-600' : 'fill-slate-800'}`}
                        >
                            {emp.name.split(' ')[0]}
                        </text>
                        {/* ID */}
                        <text 
                            x={emp.location.x} 
                            y={emp.location.y - 21} 
                            textAnchor="middle" 
                            className={`text-[7px] font-extrabold pointer-events-none marker-transition uppercase tracking-widest ${isActive ? 'fill-blue-400' : 'fill-slate-400'}`}
                        >
                            {emp.id}
                        </text>
                        
                        {/* Connector Line */}
                        <line 
                            x1={emp.location.x} 
                            y1={emp.location.y - 17} 
                            x2={emp.location.x} 
                            y2={emp.location.y - 10} 
                            className={`marker-transition ${isActive ? 'stroke-blue-300' : 'stroke-slate-300'}`}
                            strokeWidth="1"
                        />
                    </g>

                    {/* Main Node Point */}
                    <circle 
                      cx={emp.location.x} 
                      cy={emp.location.y} 
                      r={isActive ? "8.5" : "7"} 
                      fill={DEPT_COLORS[emp.dept]} 
                      className={`stroke-white marker-transition ${isActive ? 'stroke-[4]' : 'stroke-[2.5]'} shadow-2xl transition-all duration-300`}
                      style={{ filter: isActive ? 'url(#marker-glow)' : 'none' }}
                    />
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      </div>

      {/* Persistent Details Hub */}
      <div className={`w-full lg:w-[420px] transition-all duration-700 transition-expo ease-out ${selectedEmployee ? 'translate-x-0 opacity-100' : 'translate-x-12 opacity-0 pointer-events-none lg:w-0'}`}>
        {selectedEmployee && (
          <div className="bg-white rounded-[3rem] premium-shadow border border-slate-100 h-full overflow-hidden flex flex-col">
            <div className="p-10 border-b border-slate-50 relative bg-slate-900 text-white">
               <button 
                 onClick={() => setSelectedEmployee(null)}
                 className="absolute top-10 right-10 p-2 text-white/40 hover:text-white hover:bg-white/10 rounded-2xl transition-all"
               >
                 <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
               </button>
               <div className="flex items-center gap-7">
                 <div className="w-24 h-24 rounded-[2rem] overflow-hidden shadow-2xl ring-4 ring-white/10 p-1 bg-white">
                    <img 
                      src={`https://api.dicebear.com/7.x/initials/svg?seed=${selectedEmployee.name}&backgroundColor=${DEPT_COLORS[selectedEmployee.dept].replace('#', '')}&fontFamily=Plus Jakarta Sans`} 
                      alt="Avatar" className="w-full h-full object-cover rounded-[1.75rem]" 
                    />
                 </div>
                 <div className="text-left">
                    <h3 className="text-2xl font-black tracking-tight leading-none mb-2">{selectedEmployee.name}</h3>
                    <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest leading-none">{selectedEmployee.id}</p>
                    <div className="flex gap-2.5 mt-4">
                       <span className="px-4 py-1.5 bg-white/10 text-white rounded-full text-[9px] font-black uppercase tracking-tighter border border-white/5">{selectedEmployee.gender}</span>
                       <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-tighter border ${selectedEmployee.status === 'present' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-red-500/20 text-red-400 border-red-500/30'}`}>{selectedEmployee.status}</span>
                    </div>
                 </div>
               </div>
            </div>
            
            <div className="flex-1 p-10 space-y-10 overflow-y-auto no-scrollbar">
               <div className="space-y-8">
                  <div className="flex justify-between items-center">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Signal Telemetry</p>
                    <span className="flex h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"></span>
                  </div>
                  {[
                    { label: 'Operational Unit', value: `${selectedEmployee.dept} Center`, icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5' },
                    { label: 'Map Sector', value: ZONES.find(z => z.id === selectedEmployee.location.zone)?.name || 'Unknown', icon: 'M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z' },
                    { label: 'Last Network Ping', value: selectedEmployee.lastSeen, icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' }
                  ].map((field) => (
                    <div key={field.label} className="flex items-start gap-6 group">
                       <div className="w-12 h-12 rounded-[1.25rem] bg-slate-50 flex items-center justify-center text-slate-400 shrink-0 group-hover:bg-blue-50 group-hover:text-blue-600 transition-all duration-300">
                         <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d={field.icon} /></svg>
                       </div>
                       <div className="text-left">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{field.label}</span>
                          <span className="block text-base font-extrabold text-slate-800 mt-1">{field.value}</span>
                       </div>
                    </div>
                  ))}
               </div>
               
               <div className="pt-10 border-t border-slate-100">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6 text-left">Quick Protocols</p>
                  <div className="grid grid-cols-2 gap-4">
                    <button className="flex flex-col items-center gap-3 p-6 bg-slate-900 text-white rounded-[2rem] hover:bg-slate-800 transition-all shadow-xl active:scale-95 group">
                      <svg className="w-6 h-6 text-blue-400 group-hover:animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13" /></svg>
                      <span className="text-[10px] font-black uppercase tracking-widest">Voice Link</span>
                    </button>
                    <button className="flex flex-col items-center gap-3 p-6 bg-white border border-slate-200 text-slate-900 rounded-[2rem] hover:bg-slate-50 transition-all shadow-sm active:scale-95 group">
                      <svg className="w-6 h-6 text-slate-400 group-hover:rotate-12 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7" /></svg>
                      <span className="text-[10px] font-black uppercase tracking-widest">Audit Logs</span>
                    </button>
                  </div>
               </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TrackingMap;
