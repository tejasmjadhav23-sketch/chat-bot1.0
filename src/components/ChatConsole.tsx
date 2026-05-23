/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { SpareItem, ChatMessage, RobotState } from '../types';
import RetroRobot from './RetroRobot';
import { Send, Terminal, CornerDownLeft, Sparkle } from 'lucide-react';

interface ChatConsoleProps {
  spares: SpareItem[];
  robotState: RobotState;
  setRobotState: (state: RobotState) => void;
  messages: ChatMessage[];
  setMessages: (updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => void;
  systemLogs: string[];
  onSystemLog: (text: string) => void;
}

export default function ChatConsole({
  spares,
  robotState,
  setRobotState,
  messages,
  setMessages,
  systemLogs,
  onSystemLog,
}: ChatConsoleProps) {
  const [inputValue, setInputValue] = useState('');
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom whenever messages list grows
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle inquiry submission & offline pattern recognition
  const submitInquiry = (queryText: string) => {
    if (!queryText.trim()) return;

    // Save user's submission
    const userMessage: ChatMessage = {
      id: `m-user-${Date.now()}`,
      sender: 'user',
      text: queryText,
      timestamp: new Date().toLocaleTimeString(),
    };

    setMessages((prev: ChatMessage[]) => [...prev, userMessage]);
    setInputValue('');
    setRobotState('searching');
    onSystemLog(`Initiating stock telemetry matching scanning sequence for query: "${queryText}"`);

    // Simulate retro tube computing delay
    setTimeout(() => {
      const normalizedQuery = queryText.toLowerCase().trim();
      let matchedResult: SpareItem[] = [];

      // Pattern 1: User looking for low stock or alarms
      if (
        normalizedQuery.includes('low') || 
        normalizedQuery.includes('alert') || 
        normalizedQuery.includes('warning') || 
        normalizedQuery.includes('alarm') || 
        normalizedQuery.includes('shortage') ||
        normalizedQuery.includes('below minimum')
      ) {
        matchedResult = spares.filter(s => s.quantity <= (s.minRequired || 0));
        onSystemLog(`Alarm filter triggered. Found ${matchedResult.length} spares failing safety margins.`);
      } 
      // Pattern 2: List everything
      else if (
        normalizedQuery.includes('all spares') || 
        normalizedQuery.includes('show all') || 
        normalizedQuery.includes('entire stock') || 
        normalizedQuery.includes('list everything') || 
        normalizedQuery.includes('inventory list') ||
        normalizedQuery === 'all' ||
        normalizedQuery === 'list'
      ) {
        matchedResult = [...spares];
        onSystemLog(`Catalog dump requested. Found ${matchedResult.length} entries.`);
      } 
      // Pattern 3: Fuzzy keyword match across name, partNumber, category, and locations
      else {
        // Break down query into words for individual scoring
        const queryWords = normalizedQuery.split(/\s+/).filter(w => w.length > 1);
        
        matchedResult = spares.filter(s => {
          const itemVal = `${s.name} ${s.partNumber} ${s.category} ${s.location || ''}`.toLowerCase();
          
          // Direct match
          if (itemVal.includes(normalizedQuery)) return true;
          
          // Word matching
          return queryWords.some(word => itemVal.includes(word));
        });
        onSystemLog(`Keyword scanning found ${matchedResult.length} matches in database.`);
      }

      // Draft reply message
      let replyText = '';
      let nextState: RobotState = 'idle';

      if (matchedResult.length > 0) {
        nextState = 'happy';
        if (normalizedQuery.includes('low') || normalizedQuery.includes('alarm')) {
          replyText = `⚠️ ENQUIRY REPORT: I have detected ${matchedResult.length} item(s) running below designated buffer margins. Verify physical storage bins and submit restocking forms.`;
        } else {
          replyText = `✓ DATABASE SPLICE: Target coordinates localized. Found ${matchedResult.length} matching record(s) inside local dictionary nodes:`;
        }
      } else {
        nextState = 'confused';
        replyText = `✖ ENQUIRY MISALIGNED: Scan complete. Local catalog doesn't list any coordinates answering to phrase "${queryText}". Try alternate terms (e.g., 'bolt', 'O-ring').`;
      }

      const botMessage: ChatMessage = {
        id: `m-bot-${Date.now()}`,
        sender: 'bot',
        text: replyText,
        timestamp: new Date().toLocaleTimeString(),
        matchedItems: matchedResult,
      };

      setMessages((prev: ChatMessage[]) => [...prev, botMessage]);
      setRobotState(nextState);

      // Return to idle after a small delay
      setTimeout(() => {
        setRobotState('idle');
      }, 3500);

    }, 850);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      submitInquiry(inputValue);
    }
  };

  const executeSuggestedChip = (chipQuery: string) => {
    submitInquiry(chipQuery);
  };

  // Default suggested chips to speed up interactions
  const SUGGESTION_CHIPS = [
    { label: '🔍 O-rings', query: 'o-ring' },
    { label: '⚠️ Under Limit Alarms', query: 'show low stock' },
    { label: '⚙ Stepper Motors', query: 'stepper motor' },
    { label: '🗳 All Registered Spares', query: 'list all spares' }
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-4 md:p-6 h-full" id="chat-console-screen">
      
      {/* LEFT CHAT CONSOLE LOGS & ROBOT - 8 columns */}
      <div className="lg:col-span-8 flex flex-col bg-[#fdfaf1] border-2 border-[#2d2a24] rounded-2xl overflow-hidden h-[510px]" id="chat-chassis-box">
        
        {/* Term Header Panel */}
        <div className="bg-[#efebe0] border-b-2 border-[#2d2a24] px-4 py-3 flex justify-between items-center select-none" id="term-header-dashboard">
          <div className="flex items-center gap-2">
            <Terminal className="w-4.5 h-4.5 text-[#2d2a24]" />
            <span className="text-xs font-extrabold tracking-widest text-[#2d2a24] uppercase font-mono">
              StockBot Terminal Core v1.0.4
            </span>
          </div>
          <div className="flex gap-1.5 items-center">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse" />
            <span className="text-[10px] font-mono text-emerald-800 font-bold">STK_ON</span>
          </div>
        </div>

        {/* MESSAGES CORE SCROLL CONTAINER */}
        <div className="flex-grow p-4 overflow-y-auto space-y-4 font-mono text-sm leading-relaxed bg-[#fdfaf1]" id="conversation-scrolldrawer">
          
          {messages.map((m) => {
            const isBot = m.sender === 'bot';
            return (
              <div 
                key={m.id} 
                id={`chat-msg-${m.id}`}
                className={`flex gap-3 max-w-[85%] ${
                  isBot ? 'mr-auto items-start animate-fade-in' : 'ml-auto flex-row-reverse text-right'
                }`}
              >
                {/* Visual Avatar icons */}
                <div className={`w-10 h-10 select-none shrink-0 border-2 border-[#2d2a24] font-bold text-xs flex items-center justify-center ${
                  isBot ? 'bg-[#2d2a24] text-[#fdfaf1]' : 'bg-[#efebe0] text-[#2d2a24]'
                }`}>
                  {isBot ? 'SYS' : 'USR'}
                </div>

                <div className="space-y-1">
                  <div className={`p-4 border-2 border-[#2d2a24] leading-relaxed text-left font-mono shadow-[2px_2px_0_rgba(45,42,36,1)] ${
                    isBot 
                      ? 'bg-[#efebe0] text-[#2d2a24]' 
                      : 'bg-[#2d2a24] text-[#fdfaf1]'
                  }`}>
                    {/* Speech Bubble */}
                    <p className="whitespace-pre-line text-xs md:text-sm font-semibold">{m.text}</p>
                    
                    {/* Render matching interactive catalog results inline in the bubble */}
                    {m.matchedItems && m.matchedItems.length > 0 && (
                      <div className="mt-4 space-y-2 border-t border-[#2d2a24]/30 pt-3" id="inline-part-results">
                        {m.matchedItems.map((item, idx) => {
                          const isLow = item.quantity <= (item.minRequired || 0);
                          return (
                            <div 
                              key={`${item.id}-${idx}`}
                              className={`border-2 border-[#2d2a24] p-2.5 flex justify-between items-center text-xs ${
                                isLow ? 'bg-amber-100' : 'bg-[#fdfaf1]'
                              }`}
                            >
                              <div className="space-y-0.5">
                                <span className={`font-bold font-mono px-1 border-r border-b border-[#2d2a24] bg-[#2d2a24] text-[#fdfaf1] mr-1.5`}>
                                  {item.partNumber}
                                </span>
                                <h4 className="text-[12px] text-[#2d2a24] font-bold tracking-tight line-clamp-1 mt-1">{item.name}</h4>
                                <div className="text-[10px] text-[#2d2a24]/60 font-medium">Bin Coordinates: {item.location || 'Bin Store'}</div>
                              </div>
                              <div className="text-right shrink-0 pl-3 border-l border-[#2d2a24]/20">
                                <div className="text-[10px] text-[#2d2a24]/50 font-bold uppercase">AVAIL</div>
                                <div className="text-lg font-black font-mono text-[#2d2a24]">
                                  {item.quantity} units
                                </div>
                                {isLow && (
                                  <span className="text-[9px] bg-red-600 text-[#fdfaf1] font-extrabold px-1.5 py-0.5">
                                    ALARM!
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <div className="text-[9px] text-[#2d2a24]/40 px-1 font-bold text-right">
                    {m.timestamp}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={chatBottomRef} />
        </div>

        {/* SUGGESTION CHIPS BLOCK */}
        <div className="px-4 py-3.5 bg-[#efebe0] border-t-2 border-[#2d2a24] flex flex-wrap gap-1.5 items-center select-none" id="suggestions-rowbar">
          <span className="text-[10px] uppercase font-bold text-[#2d2a24]/50 font-mono flex items-center gap-1 shrink-0">
            <Sparkle className="w-3.5 h-3.5 text-amber-600" /> CHIPS:
          </span>
          {SUGGESTION_CHIPS.map((chip, n) => (
            <button
              id={`sug-chip-${n}`}
              key={chip.label}
              onClick={() => {
                onSystemLog(`Suggested Chip Selected: ${chip.query}`);
                executeSuggestedChip(chip.query);
              }}
              className="text-[10px] px-3 py-1 bg-[#fdfaf1] border-2 border-[#2d2a24] hover:bg-[#2d2a24] hover:text-[#fdfaf1] transition-all font-mono font-bold cursor-pointer"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* CONTROL INPUT ROW */}
        <div className="p-4 bg-[#efebe0] border-t-2 border-[#2d2a24] flex gap-3 items-center" id="con-input-group">
          <div className="relative flex-grow">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-[#2d2a24] opacity-50">&gt;</span>
            <input
              id="terminal-input-chat"
              type="text"
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                if (robotState === 'idle') {
                  setRobotState('typing');
                  setTimeout(() => {
                    setRobotState('idle');
                  }, 2000);
                }
              }}
              onKeyDown={handleKeyPress}
              placeholder="Type spare part name or code here..."
              className="w-full bg-[#fdfaf1] border-2 border-[#2d2a24] text-[#2d2a24] rounded-lg py-3 pl-10 pr-24 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-[#2d2a24]/20 text-glow-warm placeholder:italic placeholder:opacity-40"
            />
            <div className="absolute right-3.5 top-3.5 text-[#2d2a24]/30 font-mono text-[9px] pointer-events-none select-none flex items-center gap-1">
              <span>RETURN</span>
              <CornerDownLeft className="w-3.5 h-3.5" />
            </div>
          </div>
          <button
            id="send-enquiry-btn"
            onClick={() => submitInquiry(inputValue)}
            className="px-8 py-3 bg-[#2d2a24] text-[#fdfaf1] hover:bg-[#3f3b33] font-black font-mono text-xs cursor-pointer flex items-center gap-1.5 transition-all shadow-sm"
          >
            <span>SEND</span>
          </button>
        </div>

      </div>

      {/* RIGHT SIDE PANEL: ROBOT COMPANION & DIAGNOSTIC SYSTEM LOGS - 4 columns */}
      <div className="lg:col-span-4 flex flex-col gap-4 h-[510px]" id="diagnostic-right-console">
        
        {/* PHYSICAL ROBOT HOUSING */}
        <div className="bg-[#efebe0] border-2 border-[#2d2a24] rounded-2xl p-4 flex flex-col items-center justify-center gap-4 relative shadow-[2px_2px_0_rgba(45,42,36,1)]" id="physical-robot-bay">
          <h3 className="text-[10px] font-bold tracking-wider text-[#2d2a24]/55 uppercase font-mono select-none">
            - ROBOT ATTENDANT -
          </h3>
          
          <div className="relative p-2.5 bg-[#fdfaf1] border-2 border-[#2d2a24] rounded-xl">
            <RetroRobot state={robotState} />
            <div className="absolute -top-1.5 -right-2.5 bg-[#2d2a24] text-[#fdfaf1] text-[7px] font-bold px-1 rounded">
              BEEP!
            </div>
          </div>

          <div className="text-center mt-1 select-none">
            <div className="text-xs text-[#2d2a24] font-mono font-extrabold tracking-normal text-glow-warm">
              {robotState === 'idle' && 'BEEP: STANDBY WATCH'}
              {robotState === 'searching' && 'DATABASES INDEXING...'}
              {robotState === 'happy' && 'TELEMETRY SECURED!'}
              {robotState === 'confused' && 'DATA STREAM BROKEN'}
              {robotState === 'typing' && 'TRANSMITTING RECT'}
            </div>
            <p className="text-[9px] text-[#2d2a24]/55 font-mono max-w-xs leading-normal mt-1.5 mx-auto font-bold uppercase">
              CO-TRANSCEIVER SYNC: EXCEL_DB
            </p>
          </div>
        </div>

        {/* HARDWARE DIAGNOSTIC LOGS SECTION */}
        <div className="bg-[#f7f3e8] border-2 border-[#2d2a24] rounded-2xl p-3 flex flex-col flex-grow overflow-hidden select-none font-mono" id="chassis-diagnostic-logs">
          <div className="flex items-center gap-1.5 border-b border-[#2d2a24]/20 pb-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-[#2d2a24] animate-pulse" />
            <h4 className="text-[9px] font-bold text-[#2d2a24] uppercase tracking-widest">
              SYSTEM DIAGNOSTICS LOG
            </h4>
          </div>

          {/* TELEMETRY FEED */}
          <div className="flex-grow overflow-y-auto mt-2 text-[10px] text-[#2d2a24]/60 space-y-1 pr-1 leading-snug">
            {systemLogs.map((log, index) => (
              <div key={index} className="flex gap-1 items-start font-semibold">
                <span className="text-[#2d2a24] shrink-0">⟫</span>
                <span className="break-all">{log}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
