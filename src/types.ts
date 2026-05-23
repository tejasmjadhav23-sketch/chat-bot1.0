/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface SpareItem {
  id: string;
  partNumber: string;
  name: string;
  quantity: number;
  category: string;
  location?: string;
  minRequired?: number;
  lastUpdated?: string;
}

export type RobotState = 'idle' | 'searching' | 'happy' | 'confused' | 'typing';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
  matchedItems?: SpareItem[];
  metadata?: {
    isInstruction?: boolean;
    isSystem?: boolean;
  };
}

export interface ReminderConfig {
  lastUpdated: string; // ISO String
  reminderDaysInterval: number; // default 30 days
  isDismissed: boolean;
}
