/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { SpareItem, ReminderConfig } from '../types';
import { Upload, Calendar, AlertTriangle, CheckCircle, Database, Plus, Trash2, Edit2, Check, HelpCircle } from 'lucide-react';

interface SpreadsheetManagerProps {
  spares: SpareItem[];
  setSpares: (spares: SpareItem[]) => void;
  reminder: ReminderConfig;
  setReminder: (reminder: ReminderConfig) => void;
  onSystemLog: (text: string) => void;
}

export default function SpreadsheetManager({
  spares,
  setSpares,
  reminder,
  setReminder,
  onSystemLog,
}: SpreadsheetManagerProps) {
  const [dragOver, setDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Manual entry editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<SpareItem>>({});
  
  // New item draft state
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newForm, setNewForm] = useState<Partial<SpareItem>>({
    name: '',
    partNumber: '',
    quantity: 0,
    category: 'General Hardware',
    location: '',
    minRequired: 0
  });

  // Calculate days passed since last update
  const getLastUpdateDate = () => {
    if (!reminder.lastUpdated) return null;
    return new Date(reminder.lastUpdated);
  };

  const daysSinceUpdate = () => {
    const lastDate = getLastUpdateDate();
    if (!lastDate) return 999;
    const diffTime = Math.abs(new Date().getTime() - lastDate.getTime());
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  };

  const isDUE = daysSinceUpdate() >= reminder.reminderDaysInterval;

  // Process uploaded files (Excel or CSV)
  const handleSpreadsheetFile = (file: File) => {
    setIsProcessing(true);
    setSuccessMessage(null);
    onSystemLog(`Initiating raw payload parse for file: ${file.name}`);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        // Convert to array of arrays to investigate headers
        const rows = XLSX.utils.sheet_to_json<any[]>(worksheet, { header: 1 });
        if (rows.length === 0) {
          throw new Error("Target file spreadsheet appears to be empty.");
        }

        const headers: string[] = (rows[0] as string[]).map(h => String(h).trim().toLowerCase());
        onSystemLog(`Detected candidate headers: [ ${headers.join(', ')} ]`);

        // Guess column mappings intelligently
        const nameIdx = headers.findIndex(h => h.includes('name') || h.includes('spare') || h.includes('item') || h.includes('desc'));
        const codeIdx = headers.findIndex(h => h.includes('part') || h.includes('code') || h.includes('no') || h.includes('sku') || h.includes('id'));
        const qtyIdx = headers.findIndex(h => h.includes('qty') || h.includes('quantity') || h.includes('stock') || h.includes('count') || h.includes('avail'));
        const catIdx = headers.findIndex(h => h.includes('cat') || h.includes('group') || h.includes('type'));
        const locIdx = headers.findIndex(h => h.includes('loc') || h.includes('bin') || h.includes('rack') || h.includes('slot'));
        const minIdx = headers.findIndex(h => h.includes('min') || h.includes('limit') || h.includes('warn') || h.includes('threshold') || h.includes('required'));

        // Convert rows to SpareItem object
        const parsedItems: SpareItem[] = [];
        const rawJson = XLSX.utils.sheet_to_json<any>(worksheet);

        rawJson.forEach((row: any, index: number) => {
          const rowKeys = Object.keys(row);
          
          // Get values by index mapping or direct names
          const nameVal = nameIdx !== -1 ? row[rowKeys[nameIdx]] : row['name'] || row['spare'] || row['item'] || row['description'] || '';
          const codeVal = codeIdx !== -1 ? row[rowKeys[codeIdx]] : row['partNumber'] || row['part_number'] || row['code'] || row['sku'] || '';
          const qtyVal = qtyIdx !== -1 ? row[rowKeys[qtyIdx]] : row['quantity'] || row['qty'] || row['stock'] || row['count'] || 0;
          const catVal = catIdx !== -1 ? row[rowKeys[catIdx]] : row['category'] || row['type'] || row['group'] || 'General Hardware';
          const locVal = locIdx !== -1 ? row[rowKeys[locIdx]] : row['location'] || row['bin'] || row['rack'] || '';
          const minVal = minIdx !== -1 ? row[rowKeys[minIdx]] : row['minRequired'] || row['minimum'] || row['min'] || 0;

          if (nameVal) {
            parsedItems.push({
              id: `excel-${Date.now()}-${index}`,
              name: String(nameVal).trim(),
              partNumber: codeVal ? String(codeVal).trim() : `PN-${index + 100}`,
              quantity: isNaN(Number(qtyVal)) ? 0 : Number(qtyVal),
              category: String(catVal).trim(),
              location: locVal ? String(locVal).trim() : 'Warehouse Main',
              minRequired: isNaN(Number(minVal)) ? 0 : Number(minVal),
              lastUpdated: new Date().toISOString()
            });
          }
        });

        if (parsedItems.length === 0) {
          throw new Error("Could not parse any valid spare items. Please verify column headers.");
        }

        // Save parsed spares in state & localStorage
        setSpares(parsedItems);
        localStorage.setItem('stockbot_inventory', JSON.stringify(parsedItems));

        // Update reminder log
        const updatedReminder = {
          ...reminder,
          lastUpdated: new Date().toISOString(),
          isDismissed: false
        };
        setReminder(updatedReminder);
        localStorage.setItem('stockbot_last_updated', JSON.stringify(updatedReminder));

        setSuccessMessage(`Success: Imported ${parsedItems.length} spares list. Header mappings successfully verified!`);
        onSystemLog(`Import successful! ${parsedItems.length} items catalogued inside physical storage RAM.`);
      } catch (err: any) {
        console.error(err);
        onSystemLog(`ERROR during spreadsheet indexing: ${err.message || err}`);
        alert(`Parsing failure: ${err.message || 'Make sure your file has valid columns representing Part Number, Spare Name, and Quantity.'}`);
      } finally {
        setIsProcessing(false);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleSpreadsheetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleSpreadsheetFile(e.target.files[0]);
    }
  };

  const triggerSearchFile = () => {
    fileInputRef.current?.click();
  };

  const resetReminderCountdown = () => {
    const updatedReminder = {
      ...reminder,
      lastUpdated: new Date().toISOString(),
      isDismissed: true
    };
    setReminder(updatedReminder);
    localStorage.setItem('stockbot_last_updated', JSON.stringify(updatedReminder));
    onSystemLog("Verification routine complete. Reminder snooze counter reset to 30 days.");
  };

  // Add new spare logic
  const handleAddNewItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.name || !newForm.partNumber) {
      alert("Name and Part Number coordinates are required.");
      return;
    }

    const newItem: SpareItem = {
      id: `manual-${Date.now()}`,
      name: newForm.name,
      partNumber: newForm.partNumber,
      quantity: Number(newForm.quantity) || 0,
      category: newForm.category || 'General Hardware',
      location: newForm.location || 'Staging Shelf',
      minRequired: Number(newForm.minRequired) || 0,
      lastUpdated: new Date().toISOString()
    };

    const nextSpares = [newItem, ...spares];
    setSpares(nextSpares);
    localStorage.setItem('stockbot_inventory', JSON.stringify(nextSpares));
    onSystemLog(`Added manually configured item ID: ${newItem.partNumber}`);
    
    // Clear form
    setIsAddingNew(false);
    setNewForm({
      name: '',
      partNumber: '',
      quantity: 0,
      category: 'General Hardware',
      location: '',
      minRequired: 0
    });
  };

  // Delete spare item
  const handleDeleteSpare = (id: string, name: string) => {
    if (confirm(`Purge spare reference '${name}' from offline local index?`)) {
      const nextSpares = spares.filter(s => s.id !== id);
      setSpares(nextSpares);
      localStorage.setItem('stockbot_inventory', JSON.stringify(nextSpares));
      onSystemLog(`Purged inventory record: ${name}`);
    }
  };

  // Start edit
  const startEdit = (item: SpareItem) => {
    setEditingId(item.id);
    setEditForm({ ...item });
  };

  // Save edit
  const saveEdit = (id: string) => {
    const updated = spares.map(item => {
      if (item.id === id) {
        return {
          ...item,
          ...editForm,
          lastUpdated: new Date().toISOString()
        } as SpareItem;
      }
      return item;
    });
    setSpares(updated);
    localStorage.setItem('stockbot_inventory', JSON.stringify(updated));
    setEditingId(null);
    onSystemLog(`Updated stock attributes for item PN: ${editForm.partNumber}`);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-4 md:p-6" id="spreadsheet-dashboard-interface">
      
      {/* LEFT COLUMN: Data Control room & alerts */}
      <div className="lg:col-span-5 flex flex-col gap-6">
        
        {/* MONTHLY UPDATE REMINDER ZONE */}
        <div className={`p-5 rounded-2xl border-2 flex flex-col justify-between h-auto transition-all duration-300 shadow-[2px_2px_0_rgba(45,35,10,1)] ${
          isDUE && !reminder.isDismissed
            ? 'bg-[#fffbeb] border-amber-600 animate-pulse'
            : 'bg-[#efebe0] border-[#2d2a24]'
        }`} id="reminder-alert-system">
          <div>
            <div className="flex items-center gap-3">
              <Calendar className={`w-6 h-6 ${isDUE && !reminder.isDismissed ? 'text-amber-700' : 'text-[#2d2a24]/50'}`} />
              <h2 className="text-xs font-black tracking-wider text-[#2d2a24] uppercase font-mono">
                Monthly Recency Check
              </h2>
            </div>

            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-xs border-b border-[#2d2a24]/20 pb-2 text-[#2d2a24] font-bold">
                <span>Last Upload Registered:</span>
                <span className="font-mono text-glow-warm text-emerald-800">
                  {getLastUpdateDate() ? getLastUpdateDate()?.toLocaleDateString() : 'NEVER RECORDED'}
                </span>
              </div>
              <div className="flex justify-between text-xs border-b border-[#2d2a24]/20 pb-2 text-[#2d2a24] font-bold">
                <span>Database File Recency:</span>
                <span className="font-mono text-glow-warm">
                  {getLastUpdateDate() ? `${daysSinceUpdate()} days old` : 'INITIAL COLD SETUP'}
                </span>
              </div>
              <div className="flex justify-between text-xs pb-1 text-[#2d2a24] font-bold">
                <span>Expected Interval:</span>
                <span className="font-mono">Every {reminder.reminderDaysInterval} Days</span>
              </div>
            </div>

            {isDUE && !reminder.isDismissed ? (
              <div className="mt-4 p-3 bg-amber-100 border-2 border-amber-600 rounded-xl flex items-start gap-2 text-glow-warm" id="alarm-banner">
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 leading-relaxed font-mono font-semibold">
                  <span className="font-extrabold uppercase text-amber-900">ALARM: OUT OF SYNC!</span> It is recommended to update the spares catalog index monthly to ensure precise local quantities.
                </div>
              </div>
            ) : (
              <div className="mt-4 p-3 bg-[#f3fbf6] border-2 border-emerald-700 rounded-xl flex items-center gap-2" id="normal-timer-banner">
                <CheckCircle className="w-5 h-5 text-emerald-700 shrink-0" />
                <div className="text-xs text-emerald-800 font-mono font-bold">
                  Sufficient update intervals logged inside memory bank.
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <button
              id="confirm-recency-btn"
              onClick={resetReminderCountdown}
              className="px-3.5 py-1.5 bg-[#2d2a24] hover:bg-[#433f36] text-[#fdfaf1] rounded-lg text-xs font-mono font-bold transition-all cursor-pointer shadow-sm"
            >
              Confirm Recency (Snooze 30 Days)
            </button>
            <button
              id="set-interval-15"
              onClick={() => {
                const next = { ...reminder, reminderDaysInterval: reminder.reminderDaysInterval === 30 ? 15 : 30 };
                setReminder(next);
                localStorage.setItem('stockbot_last_updated', JSON.stringify(next));
                onSystemLog(`Telemetry tracking cycle altered to: ${next.reminderDaysInterval} days.`);
              }}
              className="px-2.5 py-1.5 bg-[#fdfaf1] border-2 border-[#2d2a24] hover:bg-[#efebe0] text-[10px] text-[#2d2a24] font-bold rounded-lg transition-all font-mono cursor-pointer"
            >
              Cycle Check: {reminder.reminderDaysInterval}d
            </button>
          </div>
        </div>

        {/* Drag and Drop excel Uploader */}
        <div 
          id="crt-file-uploader"
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`p-6 border-2 border-dashed rounded-2xl text-center transition-all cursor-pointer shadow-[2px_2px_0_rgba(45,42,36,0.5)] ${
            dragOver 
              ? 'border-amber-600 bg-amber-50' 
              : 'border-[#2d2a24]/40 hover:border-[#2d2a24] bg-[#efebe0]'
          }`}
          onClick={triggerSearchFile}
        >
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept=".xlsx,.xls,.csv" 
            className="hidden" 
          />
          <div className="flex flex-col items-center gap-3">
            <div className="p-3 bg-[#fdfaf1] rounded-full border-2 border-[#2d2a24]">
              <Upload className="w-8 h-8 text-[#2d2a24] animate-bounce" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-[#2d2a24] font-mono tracking-wider">FEED SPARES SPREADSHEET (.XLSX / .CSV)</p>
              <p className="text-[10px] text-[#2d2a24]/60 mt-1 font-mono font-bold uppercase">Drag & Drop monthly update file or click to choose</p>
            </div>
            
            <div className="w-full border-t border-[#2d2a24]/20 my-2 pt-2">
              <span className="text-[9px] font-mono text-emerald-800 bg-[#edfbf2] border border-emerald-900/30 px-2.5 py-1 rounded-md font-bold uppercase tracking-wider">
                Intelligent Columns Mapper Active
              </span>
            </div>
            <p className="text-[9px] text-[#2d2a24]/50 leading-normal max-w-xs mx-auto font-mono font-semibold">
              StockBot scans names, SKU parts codes, and balances automatically offline.
            </p>
          </div>
        </div>

        {isProcessing && (
          <div className="p-3 bg-amber-50 text-amber-800 border-2 border-amber-300 text-xs font-mono rounded-lg animate-pulse text-center font-bold">
            Parsing spreadsheet matrix and syncing magnetic arrays...
          </div>
        )}

        {successMessage && (
          <div className="p-3 bg-emerald-50 text-emerald-800 border-2 border-emerald-300 text-xs font-mono rounded-lg text-center font-bold">
            {successMessage}
          </div>
        )}

      </div>

      {/* RIGHT COLUMN: Spares index browser and simple manual tweaks */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        
        {/* DATABASE TABLE BAR */}
        <div className="bg-[#efebe0] border-2 border-[#2d2a24] rounded-2xl p-4 flex flex-col h-full shadow-[2px_2px_0_rgba(45,42,36,1)]" id="internal-database-grid">
          <div className="flex justify-between items-center border-b border-[#2d2a24]/20 pb-3">
            <div className="flex items-center gap-2">
              <Database className="w-5 h-5 text-[#2d2a24]" />
              <h2 className="text-xs font-black tracking-widest text-[#2d2a24] uppercase font-mono">
                Local Registry Storage ({spares.length} Spares)
              </h2>
            </div>
            
            <button
              id="add-spare-btn"
              onClick={() => setIsAddingNew(!isAddingNew)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2d2a24] text-[#fdfaf1] hover:bg-[#433f36] rounded-lg text-xs transition-colors cursor-pointer font-mono font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              {isAddingNew ? 'Close Form' : 'Insert Spare'}
            </button>
          </div>

          {/* MANUAL ENTRY FORM */}
          {isAddingNew && (
            <form onSubmit={handleAddNewItem} className="mt-3 p-4 bg-[#fdfaf1] border-2 border-[#2d2a24] rounded-xl space-y-3" id="insert-spare-form">
              <h3 className="text-xs font-extrabold text-[#2d2a24] font-mono tracking-wider uppercase border-b border-[#2d2a24]/20 pb-1">
                Configure New Spare Matrix
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] text-[#2d2a24]/60 block font-mono font-bold">Part Code (SKU)</label>
                  <input
                    type="text"
                    required
                    value={newForm.partNumber}
                    onChange={(e) => setNewForm({ ...newForm, partNumber: e.target.value })}
                    className="w-full bg-[#fdfaf1] border-2 border-[#2d2a24] rounded-lg px-2.5 py-1 text-xs text-[#2d2a24] font-mono font-bold focus:outline-none"
                    placeholder="e.g. PART-M12-BOLT"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-[#2d2a24]/60 block font-mono font-bold">Spare Part Name</label>
                  <input
                    type="text"
                    required
                    value={newForm.name}
                    onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
                    className="w-full bg-[#fdfaf1] border-2 border-[#2d2a24] rounded-lg px-2.5 py-1 text-xs text-[#2d2a24] font-mono font-bold focus:outline-none"
                    placeholder="e.g. M12 High Duty Bolt"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-[#2d2a24]/60 block font-mono font-bold">Avail Count</label>
                  <input
                    type="number"
                    min="0"
                    value={newForm.quantity}
                    onChange={(e) => setNewForm({ ...newForm, quantity: Number(e.target.value) })}
                    className="w-full bg-[#fdfaf1] border-2 border-[#2d2a24] rounded-lg px-2.5 py-1 text-xs text-[#2d2a24] font-mono font-bold focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-[#2d2a24]/60 block font-mono font-bold">Alarms Threshold (Min)</label>
                  <input
                    type="number"
                    min="0"
                    value={newForm.minRequired}
                    onChange={(e) => setNewForm({ ...newForm, minRequired: Number(e.target.value) })}
                    className="w-full bg-[#fdfaf1] border-2 border-[#2d2a24] rounded-lg px-2.5 py-1 text-xs text-[#2d2a24] font-mono font-bold focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-[#2d2a24]/60 block font-mono font-bold">Category</label>
                  <input
                    type="text"
                    value={newForm.category}
                    onChange={(e) => setNewForm({ ...newForm, category: e.target.value })}
                    className="w-full bg-[#fdfaf1] border-2 border-[#2d2a24] rounded-lg px-2.5 py-1 text-xs text-[#2d2a24] font-mono font-bold focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-[#2d2a24]/60 block font-mono font-bold">Storage Bin Location</label>
                  <input
                    type="text"
                    value={newForm.location}
                    onChange={(e) => setNewForm({ ...newForm, location: e.target.value })}
                    className="w-full bg-[#fdfaf1] border-2 border-[#2d2a24] rounded-lg px-2.5 py-1 text-xs text-[#2d2a24] font-mono font-bold focus:outline-none"
                    placeholder="e.g. Shelf C, Row 3"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1 animate-crt-flicker">
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#2d2a24] text-[#fdfaf1] hover:bg-stone-800 font-bold font-mono rounded-lg text-xs cursor-pointer shadow-sm"
                >
                  SAVE RECORD TO LOCAL DB
                </button>
              </div>
            </form>
          )}

          {/* TABLE SCROLLER CONTAINER */}
          <div className="mt-3 overflow-y-auto max-h-[380px] border-2 border-[#2d2a24] rounded-xl flex-grow bg-[#fdfaf1]" id="registry-table-scrollbox">
            <table className="w-full text-left text-xs font-mono" id="spares-registry-data-table">
              <thead className="bg-[#2d2a24] text-[#fdfaf1] border-b-2 border-[#2d2a24] sticky top-0 uppercase text-[10px] select-none">
                <tr>
                  <th className="p-2.5 w-1/4">PART_CODE</th>
                  <th className="p-2.5 w-1/3">DESCRIPTION</th>
                  <th className="p-2.5 w-1/12 text-center">QTY</th>
                  <th className="p-2.5 w-1/6">BIN</th>
                  <th className="p-2.5 w-1/12 text-center">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-[#2d2a24]/10 text-[#2d2a24]">
                {spares.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-stone-500 italic font-bold">
                      SYSTEM STOCK RECORD EMPTY. IMPORT A SPARES SPREADSHEET TO BEGIN.
                    </td>
                  </tr>
                ) : (
                  spares.map((spare) => {
                    const isEditing = editingId === spare.id;
                    const isLow = spare.quantity <= (spare.minRequired || 0);

                    return (
                      <tr 
                        key={spare.id} 
                        className={`hover:bg-[#efebe0]/50 transition-colors ${
                          isLow ? 'bg-amber-100/50' : ''
                        }`}
                      >
                        {/* PART NUMBER */}
                        <td className="p-2.5">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editForm.partNumber || ''}
                              onChange={(e) => setEditForm({ ...editForm, partNumber: e.target.value })}
                              className="bg-[#fdfaf1] border-2 border-[#2d2a24] rounded px-1.5 py-0.5 text-xs text-[#2d2a24] font-mono font-bold w-full"
                            />
                          ) : (
                            <span className="font-extrabold text-[#2d2a24]">{spare.partNumber}</span>
                          )}
                        </td>

                        {/* NAME */}
                        <td className="p-2.5">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editForm.name || ''}
                              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                              className="bg-[#fdfaf1] border-2 border-[#2d2a24] rounded px-1.5 py-0.5 text-xs text-[#2d2a24] font-mono font-bold w-full"
                            />
                          ) : (
                            <div>
                              <div className="font-extrabold text-[#2d2a24] line-clamp-1">{spare.name}</div>
                              <div className="text-[9px] text-[#2d2a24]/50 font-mono font-bold">{spare.category}</div>
                            </div>
                          )}
                        </td>

                        {/* QUANTITY */}
                        <td className="p-2.5 text-center">
                          {isEditing ? (
                            <input
                              type="number"
                              value={editForm.quantity}
                              onChange={(e) => setEditForm({ ...editForm, quantity: Number(e.target.value) })}
                              className="bg-[#fdfaf1] border-2 border-[#2d2a24] rounded px-1.5 py-0.5 text-xs text-[#2d2a24] font-mono font-bold w-16 text-center"
                            />
                          ) : (
                            <span className={`font-black px-2 py-0.5 rounded border-2 ${
                              isLow 
                                ? 'bg-amber-100 text-red-700 border-red-600 animate-pulse' 
                                : 'bg-[#efebe0] text-[#2d2a24] border-[#2d2a24]'
                            }`}>
                              {spare.quantity}
                            </span>
                          )}
                        </td>

                        {/* LOCATION */}
                        <td className="p-2.5">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editForm.location || ''}
                              onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                              className="bg-[#fdfaf1] border-2 border-[#2d2a24] rounded px-1.5 py-0.5 text-xs text-[#2d2a24] font-mono font-bold w-full"
                            />
                          ) : (
                            <span className="text-[#2d2a24]/60 font-bold truncate block max-w-[124px]">{spare.location || 'N/A'}</span>
                          )}
                        </td>

                        {/* ACTIONS */}
                        <td className="p-2.5 text-center">
                          <div className="flex gap-2 justify-center">
                            {isEditing ? (
                              <button
                                onClick={() => saveEdit(spare.id)}
                                className="p-1 bg-[#2d2a24] hover:bg-[#433f36] text-[#fdfaf1] border-2 border-[#2d2a24] rounded cursor-pointer"
                                title="Save changes"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <button
                                onClick={() => startEdit(spare)}
                                className="p-1 bg-[#efebe0] hover:bg-[#2d2a24] text-[#2d2a24] hover:text-[#fdfaf1] border-2 border-[#2d2a24] rounded cursor-pointer transition-all"
                                title="Edit Spare Item"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteSpare(spare.id, spare.name)}
                              className="p-1 bg-red-100 hover:bg-red-700 hover:text-white text-red-700 border-2 border-red-700 rounded cursor-pointer transition-all"
                              title="Delete Item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          
          <div className="mt-3 text-[9px] text-[#2d2a24]/40 font-bold font-mono flex items-center gap-1.5 select-none self-end uppercase">
            <span className="w-2 h-2 rounded-full bg-emerald-600 shadow-[0_0_4px_rgba(5,150,105,0.4)]" />
            Double check quantities before running machinery.
          </div>
        </div>
      </div>

    </div>
  );
}
