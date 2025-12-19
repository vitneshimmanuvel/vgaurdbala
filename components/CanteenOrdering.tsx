
import React, { useState } from 'react';
import { MEALS } from '../constants';
import { Order, Shift } from '../types';

const CanteenOrdering: React.FC = () => {
  const [selectedShift, setSelectedShift] = useState<Shift>(Shift.SHIFT_1);
  const [selectedMeal, setSelectedMeal] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [showToken, setShowToken] = useState<string | null>(null);

  const handlePlaceOrder = () => {
    if (!selectedMeal) return;
    const newOrder: Order = {
      id: Math.random().toString(36).substr(2, 9).toUpperCase(),
      employeeId: 'VG-ADMIN',
      mealId: selectedMeal,
      shift: selectedShift,
      token: `TKN-${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'pending'
    };
    setOrders([newOrder, ...orders]);
    setShowToken(newOrder.token);
    setSelectedMeal(null);
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex overflow-x-auto gap-3 pb-2 no-scrollbar">
        {Object.values(Shift).map((shift) => (
          <button
            key={shift}
            onClick={() => setSelectedShift(shift)}
            className={`flex-none px-6 py-4 rounded-2xl border-2 transition-all text-left ${
              selectedShift === shift 
                ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-100' 
                : 'border-gray-100 bg-white hover:border-gray-200'
            }`}
          >
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Shift</p>
            <p className={`font-black text-sm whitespace-nowrap ${selectedShift === shift ? 'text-blue-700' : 'text-gray-700'}`}>{shift.split('(')[0].trim()}</p>
          </button>
        ))}
      </div>

      <div className="bg-white p-4 lg:p-6 rounded-3xl border border-gray-200 shadow-sm">
        <h3 className="text-lg font-black text-gray-800 mb-6 flex items-center justify-between">
          Daily Menu
          <span className="text-[10px] bg-green-100 text-green-700 px-3 py-1 rounded-full uppercase tracking-widest">Fresh Today</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {MEALS.map((meal) => (
            <div 
              key={meal.id}
              onClick={() => setSelectedMeal(meal.id)}
              className={`relative cursor-pointer group p-5 rounded-2xl border-2 transition-all flex justify-between items-center ${
                selectedMeal === meal.id ? 'border-orange-500 bg-orange-50 scale-[0.98]' : 'border-gray-50 bg-gray-50/50 hover:border-orange-200'
              }`}
            >
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                    meal.type === 'Veg' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}>
                    {meal.type}
                  </span>
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{meal.category}</span>
                </div>
                <p className="font-bold text-gray-900 group-hover:text-orange-700 transition-colors">{meal.name}</p>
              </div>
              <div className={`w-6 h-6 rounded-full border-2 transition-all flex items-center justify-center ${
                selectedMeal === meal.id ? 'bg-orange-500 border-orange-500' : 'bg-white border-gray-200'
              }`}>
                {selectedMeal === meal.id && (
                  <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8">
          <button
            disabled={!selectedMeal}
            onClick={handlePlaceOrder}
            className={`w-full py-5 rounded-2xl font-black tracking-widest transition-all shadow-xl active:scale-95 ${
              selectedMeal 
                ? 'bg-blue-600 text-white shadow-blue-200 hover:bg-blue-700' 
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            }`}
          >
            GENERATE FOOD TOKEN
          </button>
        </div>
      </div>

      {showToken && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xl flex items-center justify-center z-[100] p-4 animate-fade-in">
          <div className="bg-white rounded-[40px] p-8 max-w-sm w-full text-center shadow-2xl overflow-hidden relative border-[12px] border-gray-900">
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-orange-500 to-blue-500"></div>
            <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 12l2 2 4-4" /></svg>
            </div>
            <h4 className="text-2xl font-black text-gray-900 mb-1 tracking-tight">V-GUARD CANTEEN</h4>
            <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-8">Digital Meal Ticket</p>
            
            <div className="bg-gray-900 text-white p-8 rounded-[30px] mb-8 shadow-inner">
               <div className="w-full aspect-square bg-white rounded-2xl mb-6 flex items-center justify-center border-8 border-gray-800">
                  <div className="p-4 bg-white">
                    {/* Simulated QR Code for scanner visibility */}
                    <div className="w-32 h-32 bg-gray-900 grid grid-cols-4 gap-1 p-2">
                       {Array(16).fill(0).map((_, i) => <div key={i} className={`rounded-sm ${Math.random() > 0.5 ? 'bg-white' : 'bg-transparent'}`}></div>)}
                    </div>
                  </div>
               </div>
               <p className="text-4xl font-black tracking-widest font-mono text-orange-400">{showToken}</p>
            </div>

            <div className="flex justify-between items-center px-4 mb-8 text-[10px] font-black text-gray-400 uppercase tracking-widest">
               <span>ID: VG-EMP-001</span>
               <span>SH: {selectedShift.split(' ')[1]}</span>
               <span>{new Date().toLocaleDateString()}</span>
            </div>
            
            <button 
              onClick={() => setShowToken(null)}
              className="w-full py-4 bg-gray-100 text-gray-900 rounded-2xl font-black hover:bg-gray-200 transition-colors"
            >
              CLOSE TICKET
            </button>
          </div>
        </div>
      )}

      {orders.length > 0 && (
        <div className="space-y-4">
          <h4 className="text-sm font-black text-gray-500 uppercase tracking-widest px-2">Order History</h4>
          {orders.map((o) => (
            <div key={o.id} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex justify-between items-center group">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center font-black text-blue-600 text-xs border border-gray-100">
                  {o.token.split('-')[1]}
                </div>
                <div>
                  <p className="font-bold text-gray-900 text-sm">{MEALS.find(m => m.id === o.mealId)?.name}</p>
                  <p className="text-[10px] text-gray-400 font-bold uppercase">{o.timestamp} • {o.shift.split('(')[0]}</p>
                </div>
              </div>
              <span className="px-3 py-1 bg-blue-50 text-blue-700 text-[10px] font-black rounded-full uppercase">Valid</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CanteenOrdering;
