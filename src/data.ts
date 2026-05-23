/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SpareItem } from './types';

export const DEFAULT_SPARES: SpareItem[] = [
  {
    id: 's1',
    name: 'Cathode Ray Tube Phosphor Glass 12" Amber',
    partNumber: 'CRT-12-AMB',
    quantity: 6,
    category: 'Display Components',
    location: 'Safe Room Rack A-1',
    minRequired: 2,
    lastUpdated: '2026-05-15T09:00:00Z',
  },
  {
    id: 's2',
    name: 'Precision Stepper Motor NEMA 17',
    partNumber: 'MOT-NEMA-17',
    quantity: 18,
    category: 'Actuators & Motors',
    location: 'Bin M-102',
    minRequired: 5,
    lastUpdated: '2026-05-15T09:00:00Z',
  },
  {
    id: 's3',
    name: 'High-Temperature Silicon O-Ring (ID 12mm)',
    partNumber: 'OR-SIL-12',
    quantity: 142,
    category: 'Seals & Gaskets',
    location: 'Small Drawers S-04',
    minRequired: 40,
    lastUpdated: '2026-05-12T14:30:00Z',
  },
  {
    id: 's4',
    name: 'Solenoid Gas Flow Valve 24V DC',
    partNumber: 'VAL-SOL-24',
    quantity: 3,
    category: 'Pneumatics & Valves',
    location: 'Cabinet V-8',
    minRequired: 4,
    lastUpdated: '2026-05-10T11:15:00Z',
  },
  {
    id: 's5',
    name: 'M8 Stainless Steel Hex Bolt (35mm Length)',
    partNumber: 'BOL-M8SS-35',
    quantity: 320,
    category: 'Hardware & Fasteners',
    location: 'Bulk Tub B-12',
    minRequired: 100,
    lastUpdated: '2026-05-15T09:00:00Z',
  },
  {
    id: 's6',
    name: 'Ceramic Core Heating Element 220V 500W',
    partNumber: 'HT-CER-500W',
    quantity: 8,
    category: 'Thermal Assemblies',
    location: 'Shelf T-15',
    minRequired: 2,
    lastUpdated: '2026-05-08T16:45:00Z',
  },
  {
    id: 's7',
    name: 'Optocoupler Matrix Isolation Module',
    partNumber: 'IC-OPT-MX4',
    quantity: 34,
    category: 'Electronic Components',
    location: 'Static ESD Tray E-3',
    minRequired: 15,
    lastUpdated: '2026-05-15T09:00:00Z',
  },
  {
    id: 's8',
    name: 'Heavy Duty Gearbox Gasket Cover Seal',
    partNumber: 'GSK-GBX-HD9',
    quantity: 12,
    category: 'Seals & Gaskets',
    location: 'Cabinet G-1',
    minRequired: 5,
    lastUpdated: '2026-05-15T09:00:00Z',
  }
];
