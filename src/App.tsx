/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { SpareItem, ReminderConfig, RobotState, ChatMessage } from './types';
import { DEFAULT_SPARES } from './data';
import CrtOverlay from './components/CrtOverlay';
import ChatConsole from './components/ChatConsole';
import SpreadsheetManager from './components/SpreadsheetManager';
import { 
  Terminal, 
  MessageSquareCode, 
  FileSpreadsheet, 
  Cpu, 
  Volume2, 
  VolumeX, 
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'chat' | 'manager'>('chat');
  const [isPowerOn, setIsPowerOn] = useState(true);
  const [isScanlineEnabled, setIsScanlineEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [robotState, setRobotState] = useState<RobotState>('idle');
  const [systemLogs, setSystemLogs] = useState<string[]>([]);
  
  // Local storage lists
  const [spares, setSpares] = useState<SpareItem[]>([]);
  const [reminder, setReminder] = useState<ReminderConfig>({
    lastUpdated: new Date().toISOString(),
    reminderDaysInterval: 30,
    isDismissed: false
  });

  // Chat message logs
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  // Telemetry logger helper
  const addSystemLog = (text: string) => {
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    setSystemLogs((prev) => [`[${timestamp}] ${text}`, ...prev.slice(0, 49)]);
  };

  // Sound play helper (tactile clicks)
  const playTactileClick = () => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(450, audioCtx.currentTime); // Low retro click
      gainNode.gain.setValueAtTime(0.02, audioCtx.currentTime); // very subtle
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.05);
    } catch (e) {
      // Audio context may require interactive gesture first
    }
  };

  // Initial Boot Cycle
  useEffect(() => {
    // 1. Restore spares database
    const cachedSpares = localStorage.getItem('stockbot_inventory');
    let loadedSpares = DEFAULT_SPARES;
    if (cachedSpares) {
      try {
        loadedSpares = JSON.parse(cachedSpares);
        addSystemLog(`Restored ${loadedSpares.length} spare nodes from local persistent sectors.`);
      } catch (err) {
        addSystemLog("CAUTION: Persistent cache corrupt. Restoring default mechanical spares.");
      }
    } else {
      localStorage.setItem('stockbot_inventory', JSON.stringify(DEFAULT_SPARES));
      addSystemLog("Initialized storage array with default machine spare inventory catalog.");
    }
    setSpares(loadedSpares);

    // 2. Restore reminder recency timing
    const cachedReminder = localStorage.getItem('stockbot_last_updated');
    if (cachedReminder) {
      try {
        const parsedReminder = JSON.parse(cachedReminder);
        setReminder(parsedReminder);
        addSystemLog(`Recency schedule verified. Remaining life cycles logged.`);
      } catch (err) {}
    } else {
      const initialReminder = {
        lastUpdated: new Date().toISOString(),
        reminderDaysInterval: 30,
        isDismissed: false
      };
      setReminder(initialReminder);
      localStorage.setItem('stockbot_last_updated', JSON.stringify(initialReminder));
    }

    // 3. Populate default bot welcoming message
    const welcomeMsg: ChatMessage = {
      id: 'welcome',
      sender: 'bot',
      text: `▶ STOCKBOT STATION CORE: READY FOR ENQUIRY ◀\n\nWelcome back to StockBot, your offline vintage spare logistics attendant. Custom designed using modern warm-white paper CRT screen layers.\n\nPlease state a spare part name, code (e.g. 'BOL-M8SS-35' or 'NEMA'), or ask for low-stock alarms to check current quantities instantly.\n\nUse the 'Spreadsheet Master' console panel above to import your monthly Excel file or snooze the update cycles locally.`,
      timestamp: new Date().toLocaleTimeString(),
    };
    setMessages([welcomeMsg]);
    addSystemLog("StockBot paper-amber high-contrast CRT screen graphics operational. Mainframe READY.");
  }, []);

  // Compute stats for CRT banner
  const lowStockItemsCount = spares.filter(s => s.quantity <= (s.minRequired || 0)).length;
  const totalStockQty = spares.reduce((acc, curr) => acc + curr.quantity, 0);

  const handleTabSwitch = (tab: 'chat' | 'manager') => {
    playTactileClick();
    setActiveTab(tab);
    addSystemLog(`Input focus routed to tab deck: "${tab === 'chat' ? 'MAINFRAME INQUIRY' : 'SPREADSHEET MANAGER'}"`);
  };

  return (
    <div className="min-h-screen bg-[#222] text-[#2d2a24] py-6 px-4 flex flex-col items-center justify-between selection:bg-[#2d2a24] selection:text-[#fdfaf1]" id="main-application-view">
      
      {/* GLOWING AMBER CRT CHASSIS WRAPPER */}
      <CrtOverlay
        isPowerOn={isPowerOn}
        setIsPowerOn={(power) => {
          playTactileClick();
          setIsPowerOn(power);
          addSystemLog(`System main transformer command: ${power ? 'COLD BOOT INITIALIZED' : 'POWER CORE DUMP'}`);
        }}
        isScanlineEnabled={isScanlineEnabled}
        setIsScanlineEnabled={setIsScanlineEnabled}
      >
        <div className="flex flex-col h-full min-h-[580px] w-full bg-[#fdfaf1]" id="inner-crt-graphics-terminal">
          
          {/* HEADER SECTOR: Station telemetry branding & vital statistics */}
          <header className="bg-[#efebe0] border-b-2 border-[#2d2a24] px-6 py-4 flex flex-wrap justify-between items-center select-none" id="crt-terminal-header">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 bg-red-600 rounded-full shadow-[0_0_8px_rgba(220,13,13,0.5)]" />
              <div>
                <h1 className="text-xl font-bold tracking-tighter text-[#2d2a24] font-mono text-glow-warm">
                  STOCKBOT <span className="text-xs font-normal opacity-60">v1.0.4 - OFFLINE PANEL</span>
                </h1>
                <p className="text-[10px] text-[#2d2a24]/50 uppercase tracking-widest font-mono">
                  Offline Ray Tube Logistics Mainframe
                </p>
              </div>
            </div>

            {/* LIVE BAR GRAPHIC COUNTERS FOR IMMEDIATE FEEDBACK */}
            <div className="flex gap-4 mt-2 sm:mt-0 font-mono text-xs" id="station-telemetry-scoreboard">
              <div className="bg-[#f7f3e8] border-2 border-[#2d2a24] px-3 py-1.5 rounded-lg text-left">
                <span className="text-[9px] text-[#2d2a24]/50 uppercase block font-bold">Registry Blocks</span>
                <span className="font-extrabold text-[#2d2a24]">{spares.length} nodes</span>
              </div>
              <div className="bg-[#f7f3e8] border-2 border-[#2d2a24] px-3 py-1.5 rounded-lg text-left">
                <span className="text-[9px] text-[#2d2a24]/50 uppercase block font-bold">Total In Stock</span>
                <span className="font-extrabold text-[#2d2a24]">{totalStockQty} items</span>
              </div>
              <div className={`border-2 px-3 py-1.5 rounded-lg text-left transition-colors ${
                lowStockItemsCount > 0 
                  ? 'bg-amber-100 border-red-600 text-red-700 font-extrabold animate-pulse' 
                  : 'bg-[#f7f3e8] border-[#2d2a24] text-[#2d2a24]'
              }`}>
                <span className="text-[9px] text-[#2d2a24]/50 uppercase block font-bold">Under Limit Alarm</span>
                <span className="font-extrabold">{lowStockItemsCount} spares</span>
              </div>
            </div>
          </header>

          {/* APP MODE PUSH-BUTTONS SECTOR */}
          <div className="bg-[#efebe0] border-b-2 border-[#2d2a24] px-5 py-2.5 flex justify-between items-center select-none animate-crt-flicker font-mono" id="console-deck-tabs-dock">
            <div className="flex gap-2">
              <button
                id="tab-mainframe"
                onClick={() => handleTabSwitch('chat')}
                className={`flex items-center gap-2 px-4 py-1.5 rounded border-2 text-xs font-bold tracking-wider uppercase transition-all cursor-pointer ${
                  activeTab === 'chat'
                    ? 'bg-[#2d2a24] text-[#fdfaf1] border-[#2d2a24]'
                    : 'bg-[#fdfaf1]/70 text-[#2d2a24]/60 border-[#2d2a24]/30 hover:border-[#2d2a24]'
                }`}
              >
                <MessageSquareCode className="w-3.5 h-3.5" />
                <span>[1] MAINFRAME ENQUIRIES</span>
              </button>

              <button
                id="tab-spreadsheet"
                onClick={() => handleTabSwitch('manager')}
                className={`flex items-center gap-2 px-4 py-1.5 rounded border-2 text-xs font-bold tracking-wider uppercase transition-all cursor-pointer ${
                  activeTab === 'manager'
                    ? 'bg-[#2d2a24] text-[#fdfaf1] border-[#2d2a24]'
                    : 'bg-[#fdfaf1]/70 text-[#2d2a24]/60 border-[#2d2a24]/30 hover:border-[#2d2a24]'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>[2] SPREADSHEET MASTER</span>
              </button>
            </div>

            {/* COLD WAR TAC-SWITCH CONTROLS */}
            <div className="flex items-center gap-3">
              <button
                id="toggle-audio-clicks"
                onClick={() => {
                  setSoundEnabled(!soundEnabled);
                  addSystemLog(`Audio amplifier toggled: ${!soundEnabled ? 'AMPLIFIER CHIP ACQUISITION' : 'STANDSTILL SILENCE'}`);
                }}
                className="p-1.5 bg-[#fdfaf1] hover:bg-[#efebe0] text-[#2d2a24] border-2 border-[#2d2a24] rounded-lg cursor-pointer transition-all"
                title={soundEnabled ? 'Mute Speaker' : 'Enable click sound effects'}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4 text-[#2d2a24]" /> : <VolumeX className="w-4 h-4 text-[#2d2a24]/40" />}
              </button>
            </div>
          </div>

          {/* ACTIVE GRAPHIC ROUTING INTERFACE */}
          <main className="flex-grow bg-[#fdfaf1] overflow-hidden" id="crt-contents-frame-window">
            {activeTab === 'chat' ? (
              <ChatConsole
                spares={spares}
                robotState={robotState}
                setRobotState={setRobotState}
                messages={messages}
                setMessages={setMessages}
                systemLogs={systemLogs}
                onSystemLog={addSystemLog}
              />
            ) : (
              <SpreadsheetManager
                spares={spares}
                setSpares={setSpares}
                reminder={reminder}
                setReminder={setReminder}
                onSystemLog={addSystemLog}
              />
            )}
          </main>
        </div>
      </CrtOverlay>

      {/* FOOTER METRICS RAIL: Cozy matching vintage status footer with dark active bars */}
      <footer className="w-full max-w-7xl mx-auto mt-4 px-8 py-2 bg-[#2d2a24] rounded-lg border-2 border-[#2d2a24] flex justify-between items-center text-[10px] text-[#fdfaf1] font-mono select-none" id="outer-footer-telemetry">
        <div className="flex gap-4 uppercase font-bold">
          <span>CORES: MT-80</span>
          <span>MEMORY: 640KB RAM</span>
          <span>STORAGE: OFFLINE DECK</span>
          <span>SYS_ID: STK-BOT-01</span>
        </div>
        <div className="tracking-widest animate-pulse font-extrabold uppercase text-[9px]">
          TERMINAL ONLINE _
        </div>
      </footer>
    </div>
  );
}
