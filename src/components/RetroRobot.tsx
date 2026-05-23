/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';
import { RobotState } from '../types';

interface RetroRobotProps {
  state: RobotState;
}

export default function RetroRobot({ state }: RetroRobotProps) {
  // Define animation presets based on state
  const getEyeExpression = () => {
    switch (state) {
      case 'searching':
        return (
          // Scanning sweeping bars
          <svg viewBox="0 0 60 20" className="w-full h-full p-1" id="robot-display-searching">
            <motion.rect
              x="5" y="6" width="10" height="8" rx="1" fill="#fed7aa"
              animate={{ x: [5, 45, 5] }}
              transition={{ repeat: Infinity, duration: 1.2, ease: "easeInOut" }}
            />
            <motion.rect
              x="25" y="8" width="8" height="4" rx="1" fill="#fed7aa"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ repeat: Infinity, duration: 0.6 }}
            />
          </svg>
        );
      case 'happy':
        return (
          // Joyful curved arcs \  /
          <div className="flex justify-around items-center w-full h-full px-2" id="robot-display-happy">
            <motion.div 
              className="text-[#fed7aa] font-bold text-lg select-none"
              animate={{ scale: [1, 1.2, 1], y: [0, -2, 0] }}
              transition={{ repeat: Infinity, duration: 0.8 }}
            >
              ^‿^
            </motion.div>
          </div>
        );
      case 'confused':
        return (
          // Scrambled dots/question state
          <div className="flex justify-around items-center w-full h-full px-2" id="robot-display-confused">
            <motion.div 
              className="text-[#fed7aa] font-medium text-sm select-none"
              animate={{ rotate: [-8, 8, -8] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
            >
              ⚙?⚙
            </motion.div>
          </div>
        );
      case 'typing':
        return (
          // Dynamic scrolling data signal bytes
          <div className="flex flex-col justify-center items-center w-full h-full font-mono text-[8px] text-[#fed7aa] overflow-hidden leading-tight" id="robot-display-typing">
            <motion.span 
              animate={{ y: [0, -12] }} 
              transition={{ ease: "linear", duration: 1, repeat: Infinity }}
              className="whitespace-nowrap"
            >
              101010
            </motion.span>
            <motion.span 
              animate={{ y: [0, -12] }} 
              transition={{ ease: "linear", duration: 1, repeat: Infinity, delay: 0.3 }}
              className="whitespace-nowrap"
            >
              011101
            </motion.span>
          </div>
        );
      case 'idle':
      default:
        return (
          // Calm glowing blinking standard displays
          <div className="flex justify-around items-center w-full h-full px-3" id="robot-display-idle">
            <motion.div 
              className="w-3 h-3 rounded-full bg-[#fed7aa] shadow-[0_0_8px_#ffedd5]"
              animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
              transition={{ repeat: Infinity, duration: 3, times: [0, 0.9, 0.93, 0.96, 1] }}
            />
            <motion.div 
              className="w-3 h-3 rounded-full bg-[#fed7aa] shadow-[0_0_8px_#ffedd5]"
              animate={{ scaleY: [1, 1, 0.1, 1, 1] }}
              transition={{ repeat: Infinity, duration: 3, times: [0, 0.91, 0.94, 0.97, 1] }}
            />
          </div>
        );
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center p-2 bg-[#2d2a24] border-2 border-[#1c1915] rounded-xl shadow-md select-none w-24 h-28" id="stockbot-left-robot">
      {/* Tiny Antenna w/ blinking amber/white LED bulb */}
      <div className="absolute -top-3 flex flex-col items-center">
        <motion.div 
          className="w-2.5 h-2.5 rounded-full bg-[#ffedd5] shadow-[0_0_10px_#fed7aa]"
          animate={{
            opacity: state === 'searching' ? [0.4, 1, 0.4] : state === 'typing' ? [0.2, 1, 0.2] : [0.6, 1, 0.6],
            scale: state === 'searching' ? [0.9, 1.2, 0.9] : 1
          }}
          transition={{ repeat: Infinity, duration: state === 'searching' ? 0.4 : 1.5 }}
        />
        <div className="w-1 h-3 bg-[#1c1915]" />
      </div>

      {/* Main retro monitor robot face */}
      <div className="w-full h-16 bg-[#120e0b] border-2 border-black rounded p-1 flex items-center justify-center overflow-hidden relative">
        {/* CRT Scanline overlay inside robot mask */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0)_50%,rgba(0,0,0,0.4)_50%)] bg-[size:100%_4px] pointer-events-none opacity-40" />
        
        {/* Animated robot screens display */}
        {getEyeExpression()}
      </div>

      {/* Robot metallic chin plate / speaker vents details */}
      <div className="w-full mt-2 flex flex-col items-center gap-1">
        <div className="flex gap-1 justify-center">
          <span className="w-1.5 h-1.5 bg-[#120e0b] rounded-full" />
          <span className="w-1.5 h-1.5 bg-[#fdfaf1]/50 rounded-full" />
          <span className="w-1.5 h-1.5 bg-[#120e0b] rounded-full" />
        </div>
        <div className="text-[8px] font-mono tracking-wider font-extrabold text-[#fed7aa] leading-none uppercase">
          {state}
        </div>
      </div>
    </div>
  );
}
