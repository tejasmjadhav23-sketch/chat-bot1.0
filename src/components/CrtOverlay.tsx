/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';

interface CrtOverlayProps {
  children: React.ReactNode;
  isPowerOn: boolean;
  setIsPowerOn: (on: boolean) => void;
  isScanlineEnabled: boolean;
  setIsScanlineEnabled: (enabled: boolean) => void;
}

export default function CrtOverlay({
  children,
  isPowerOn,
  setIsPowerOn,
  isScanlineEnabled,
  setIsScanlineEnabled,
}: CrtOverlayProps) {
  return (
    <div className="relative w-full max-w-7xl mx-auto p-4 md:p-6 lg:p-8" id="crt-housing-envelope">
      
      {/* Heavy vintage desktop enclosure with 3D shadows */}
      <div className="relative bg-[#2e2b24] border-[16px] border-[#1c1915] rounded-[40px] shadow-[0_0_100px_rgba(0,0,0,0.65)] overflow-hidden p-3 md:p-5" id="crt-bezel-frame">
        {/* Soft edge highlights */}
        <div className="absolute inset-0 border-t-4 border-l-4 border-white/10 pointer-events-none rounded-[24px] z-20" />
        
        {/* Analog hardware markings in chassis gutters */}
        <div className="absolute inset-x-6 bottom-1 h-5 flex justify-between items-center text-[9px] text-[#efebe0]/30 font-mono z-30" id="bezel-screw-accents">
          <span className="tracking-widest">⚙ STOCK-MASTER CHASSIS MODEL STK-BOT-01</span>
          <div className="flex gap-3">
            <span>● PHOSPHOR WARM COATING</span>
            <span>● MEM: 640KB // CORES: 1</span>
          </div>
        </div>

        {/* Inner high-contrast screen slot */}
        <div className={`relative transition-all duration-700 min-h-[580px] rounded-[24px] overflow-hidden shadow-[inset_0_0_80px_rgba(0,0,0,0.3)] ${
          isPowerOn 
            ? 'bg-[#fdfaf1] ring-4 ring-[#2d2a24]' 
            : 'bg-[#181715] ring-4 ring-black'
        }`} id="crt-screen-slot">
          
          {/* Authentic phosphorus display filter layers */}
          <div className={`absolute inset-0 pointer-events-none transition-opacity duration-1000 z-10 ${
            isPowerOn ? 'opacity-100' : 'opacity-0'
          }`}>
            <div className="crt-vignette absolute inset-0" />
            {isScanlineEnabled && <div className="crt-scanlines absolute inset-0" />}
            <div className="crt-curve absolute inset-0" />
            <div className="crt-refresh-bar" />
          </div>

          {/* Screen Content Wrapper */}
          <div className={`relative w-full min-h-[580px] flex flex-col transition-all duration-500 ${
            isPowerOn 
              ? 'opacity-100 scale-100' 
              : 'opacity-0 scale-[0.01] pointer-events-none filter blur-sm brightness-150 saturate-0'
          }`}>
            <div className="absolute inset-0 animate-crt-flicker">
              {children}
            </div>
          </div>

          {/* CRT Shutoff visual mask */}
          {!isPowerOn && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#100f0d] text-stone-700 font-mono text-center p-8 select-none z-10 animate-pulse" id="crt-power-off-graphic">
              <span className="text-xs font-bold tracking-widest text-[#efebe0]/10">TERMINAL COLD STAT</span>
              <span className="text-[10px] mt-2 text-[#efebe0]/5">PULL TOGGLE SWITCH BELOW TO GENERATE BEAM</span>
            </div>
          )}
        </div>
      </div>

      {/* Tactile analog switcher console (Artistic Flair cream woodgrain/heavy card styling) */}
      <div className="mt-4 flex flex-wrap justify-between items-center bg-[#efebe0] border-2 border-[#2d2a24] rounded-2xl px-6 py-4 shadow-xl text-[#2d2a24] font-mono h-auto" id="chassis-tactile-controllers">
        <div className="flex items-center gap-6">
          <div className="flex flex-col">
            <span className="text-[9px] text-[#2d2a24]/60 uppercase tracking-widest font-extrabold">CO-PROCESSOR BEAM</span>
            <div className="flex items-center gap-2 mt-1">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse shadow-[0_0_6px_#059669]" />
              <span className="text-xs font-extrabold text-emerald-800">TELEMETRY_OK</span>
            </div>
          </div>

          {/* Scanline Switch */}
          <button
            id="toggle-scanline-btn"
            onClick={() => setIsScanlineEnabled(!isScanlineEnabled)}
            className={`px-3 py-1.5 rounded border-2 text-xs font-bold tracking-wider transition-all cursor-pointer ${
              isScanlineEnabled 
                ? 'bg-[#2d2a24] text-[#fdfaf1] border-[#2d2a24] shadow' 
                : 'bg-transparent text-[#2d2a24]/60 border-[#2d2a24]/30 hover:border-[#2d2a24]'
            }`}
          >
            {isScanlineEnabled ? 'SCANLINES: CRT_ON' : 'SCANLINES: BYPASS'}
          </button>
        </div>

        {/* Vintage Heavy physical control switch link */}
        <div className="flex items-center gap-3">
          <span className="text-xs text-[#2d2a24]/80 font-bold uppercase tracking-wider">TERMINAL TUBE INGRESS:</span>
          <button
            id="power-switch-button"
            onClick={() => setIsPowerOn(!isPowerOn)}
            className={`relative w-16 h-8 rounded-full transition-colors cursor-pointer border-2 border-[#2d2a24] ${
              isPowerOn ? 'bg-[#9fdfb0] shadow-inner' : 'bg-[#e2ddd5]'
            }`}
          >
            <span className="sr-only">Toggle App Power</span>
            <motion.div
              layout
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              className={`w-6 h-6 rounded-full flex items-center justify-center ${
                isPowerOn ? 'bg-[#15803d]' : 'bg-[#7a7469]'
              }`}
              style={{
                marginLeft: isPowerOn ? '2.1rem' : '0.15rem',
                marginTop: '0.05rem'
              }}
            >
              <div className="w-2 h-2 rounded-full bg-white/40" />
            </motion.div>
          </button>
          <span className={`text-xs font-extrabold tracking-widest transition-colors ${isPowerOn ? 'text-[#15803d]' : 'text-[#7a7469]'}`}>
            {isPowerOn ? 'READY_RUN' : 'OFFLINE'}
          </span>
        </div>
      </div>
    </div>
  );
}
