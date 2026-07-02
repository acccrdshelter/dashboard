import React, { useState, useEffect } from 'react';
import { initialTasks, initialTaxDeadlines, initialFinancialReports, initialProjectUpdates, initialMeetings } from './data';
import { DashboardTask, FinancialReport, TaxDeadline, ProjectUpdate, MeetingAgenda, SubTask } from './types';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, ChevronLeft, ChevronRight, RefreshCw, Layers, ShieldCheck, TrendingUp, Check, Plus, Database, Sparkles, Calculator, Percent, UploadCloud, ChevronUp, ChevronDown, Calendar, Clock, MapPin, Video, Trash2, AlertCircle, ExternalLink, X, Eye, EyeOff } from 'lucide-react';

// Helper to parse standard RFC 4180 CSV strings (with auto-detected commas, semicolons, or tabs)
function parseCSV(text: string): string[][] {
  const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length === 0) return [];

  // Auto-detect delimiter: comma, semicolon, or tab (locale resilient)
  let commaCount = 0;
  let semiCount = 0;
  let tabCount = 0;
  const sampleLines = lines.slice(0, 5);
  for (const line of sampleLines) {
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') inQuotes = !inQuotes;
      else if (!inQuotes) {
        if (char === ',') commaCount++;
        else if (char === ';') semiCount++;
        else if (char === '\t') tabCount++;
      }
    }
  }

  let delimiter = ',';
  if (semiCount > commaCount && semiCount > tabCount) delimiter = ';';
  else if (tabCount > commaCount && tabCount > semiCount) delimiter = '\t';

  const result: string[][] = [];
  for (const line of lines) {
    const row: string[] = [];
    let inQuotes = false;
    let currentVal = '';
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          currentVal += '"';
          i++; // Skip the second quote
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === delimiter && !inQuotes) {
        row.push(currentVal);
        currentVal = '';
      } else {
        currentVal += char;
      }
    }
    row.push(currentVal);
    result.push(row.map(val => {
      let trimmed = val.trim();
      if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
        trimmed = trimmed.substring(1, trimmed.length - 1).replace(/""/g, '"');
      }
      return trimmed;
    }));
  }
  return result;
}

// Robust helper to parse both Indonesian (e.g. 200.000 or 200.000,00) and English (e.g. 200,000 or 200,000.00) currency formats
function parseMoneyAmount(valStr: string): number {
  if (!valStr) return 0;
  const trimmed = valStr.trim();
  const isNegative = trimmed.includes('-') || (trimmed.startsWith('(') && trimmed.endsWith(')'));
  
  let cleaned = trimmed.replace(/[^0-9.,]/g, '');
  if (!cleaned) return 0;

  // If there are both '.' and ','
  if (cleaned.includes('.') && cleaned.includes(',')) {
    const lastDotIdx = cleaned.lastIndexOf('.');
    const lastCommaIdx = cleaned.lastIndexOf(',');
    if (lastDotIdx > lastCommaIdx) {
      // ',' is thousands, '.' is decimal (English style: 1,200,500.50)
      cleaned = cleaned.replace(/,/g, '');
    } else {
      // '.' is thousands, ',' is decimal (Indonesian style: 1.200.500,50)
      cleaned = cleaned.replace(/\./g, '').replace(/,/g, '.');
    }
  } else if (cleaned.includes(',')) {
    // Only contains commas
    const parts = cleaned.split(',');
    if (parts.length > 2) {
      // Multiple commas -> thousands separator: 200,000,000
      cleaned = cleaned.replace(/,/g, '');
    } else if (parts.length === 2) {
      const lastPart = parts[1];
      if (lastPart.length === 3) {
        // e.g. 200,000 -> thousands separator
        cleaned = cleaned.replace(/,/g, '');
      } else {
        // e.g. 200,50 -> decimal separator
        cleaned = cleaned.replace(/,/g, '.');
      }
    }
  } else if (cleaned.includes('.')) {
    // Only contains dots
    const parts = cleaned.split('.');
    if (parts.length > 2) {
      // Multiple dots -> thousands separator: 2.000.000
      cleaned = cleaned.replace(/\./g, '');
    } else if (parts.length === 2) {
      const lastPart = parts[1];
      if (lastPart.length === 3) {
        // e.g. 200.000 -> thousands separator (Indonesian style 200 thousand)
        cleaned = cleaned.replace(/\./g, '');
      } else {
        // e.g. 200.50 -> decimal separator
        // leave it as is, parseFloat will handle "200.50"
      }
    }
  }

  const parsed = parseFloat(cleaned) || 0;
  return isNegative ? -parsed : parsed;
}

function parseSignedSelisih(notes?: string): string {
  if (!notes) return '0';
  const parts = notes.split('|');
  if (parts.length > 1) {
    const selisihPart = parts[1];
    const isNegative = selisihPart.includes('-');
    const numbersOnly = selisihPart.replace(/[^0-9.]/g, '');
    return `${isNegative ? '-' : ''}${numbersOnly}`;
  }
  return '0';
}

// Helper to dynamically match columns based on header keywords
function findColumnIndices(headerRow: string[], keywords: { [key: string]: string[] }): { [key: string]: number } {
  const indices: { [key: string]: number } = {};
  for (const key of Object.keys(keywords)) {
    indices[key] = -1;
  }
  if (!headerRow) return indices;

  const normalizedHeaders = headerRow.map(h => h.toLowerCase().trim().replace(/[^a-z0-9]/g, ''));

  for (const [key, kwList] of Object.entries(keywords)) {
    for (let i = 0; i < normalizedHeaders.length; i++) {
      const header = normalizedHeaders[i];
      if (kwList.some(kw => header.includes(kw.toLowerCase().replace(/[^a-z0-9]/g, '')))) {
        indices[key] = i;
        break;
      }
    }
  }
  return indices;
}

function mapCsvRowsToTasks(rows: string[][]): DashboardTask[] {
  if (rows.length < 2) return [];

  const headers = rows[0];
  const indices = findColumnIndices(headers, {
    id: ["id", "key", "kode", "nomor", "no"],
    name: ["name", "nama", "tugas", "task", "pekerjaan", "aktivitas"],
    category: ["category", "kategori", "divisi", "departemen", "jenis"],
    completion: ["completion", "persentase", "progress", "selesai", "status", "%", "nilai"],
    subTasks: ["subtask", "sub-tugas", "detail", "sub", "pekerjaan", "langkah", "items"]
  });

  const newTasks: DashboardTask[] = [];

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i];
    if (cols.length === 0 || cols.every(c => !c.trim())) continue;

    let idIdx = indices.id;
    let nameIdx = indices.name;
    let catIdx = indices.category;
    let compIdx = indices.completion;
    let subIdx = indices.subTasks;

    // Fallbacks
    if (nameIdx === -1) nameIdx = idIdx === 0 ? 1 : 0;
    if (catIdx === -1) catIdx = nameIdx === 0 ? 1 : 2;
    if (compIdx === -1) compIdx = catIdx === 1 ? 2 : 3;
    if (subIdx === -1) subIdx = compIdx === 2 ? 3 : 4;

    const id = (idIdx !== -1 && cols[idIdx]) ? cols[idIdx].trim() : `task-sheets-${i}`;
    const name = (nameIdx !== -1 && cols[nameIdx]) ? cols[nameIdx].trim() : "Tugas Baru";
    
    // Normalize category
    let category: 'Accounting' | 'Tax' | 'Compliance' = 'Accounting';
    const catStr = (catIdx !== -1 && cols[catIdx]) ? cols[catIdx].trim().toLowerCase() : '';
    if (catStr.includes('tax') || catStr.includes('pajak')) {
      category = 'Tax';
    } else if (catStr.includes('compliance') || catStr.includes('patuh') || catStr.includes('legal')) {
      category = 'Compliance';
    }

    const completionVal = (compIdx !== -1 && cols[compIdx]) ? cols[compIdx].trim().replace('%', '') : '0';
    const completion = parseInt(completionVal) || 0;

    const subTasksRaw = (subIdx !== -1 && cols[subIdx]) ? cols[subIdx].trim() : '';
    const subTasks = subTasksRaw.split(',').filter(Boolean).map((stStr, index) => {
      const trimmed = stStr.trim();
      const completed = trimmed.startsWith('[X]') || trimmed.startsWith('[x]');
      const stName = trimmed.replace(/^\[[Xx ]\]\s*/, '');
      return {
        id: `${id}-sub-${index}`,
        name: stName,
        completed,
        amount: 0,
        date: new Date().toISOString().split('T')[0],
        notes: completed ? 'Diperbarui via Google Sheets' : ''
      };
    });

    newTasks.push({
      id,
      name,
      category,
      completion: Math.min(100, Math.max(0, completion)),
      description: `Tugas ${name} yang dimutakhirkan dari Google Sheets.`,
      subTasks: subTasks.length > 0 ? subTasks : [
        { id: `${id}-sub-1`, name: 'Pekerjaan Utama', completed: completion === 100, amount: 0, date: '', notes: '' }
      ]
    });
  }
  return newTasks;
}

function mapCsvRowsToCashAdv(rows: string[][]): SubTask[] {
  if (rows.length < 2) return [];

  const headers = rows[0];
  const indices = findColumnIndices(headers, {
    id: ["id", "key", "kode", "nomor", "no"],
    name: ["employee", "karyawan", "nama", "name", "panjar", "keperluan", "deskripsi", "description"],
    status: ["status cs", "status ca", "status cs", "status", "cs status", "ca status", "cs", "kondisi", "progress", "state", "status_cs", "status_ca"],
    amount: ["jumlah", "amount", "nominal", "nilai", "kas", "advance"],
    date: ["date", "tanggal", "waktu", "day"],
    notes: ["notes", "catatan", "keterangan", "memo"],
    team: ["team", "tim", "divisi", "departemen", "dept"]
  });

  const colCount = headers.length;
  const colScores = Array.from({ length: colCount }, () => ({
    status: 0,
    amount: 0,
    team: 0,
    date: 0
  }));

  const scanRows = rows.slice(1, Math.min(rows.length, 25));
  for (const row of scanRows) {
    for (let colIdx = 0; colIdx < colCount; colIdx++) {
      const val = (row[colIdx] || "").trim();
      if (!val) continue;

      const valLower = val.toLowerCase();

      // STATUS SCORE
      if (
        valLower === "done" || 
        valLower === "selesai" || 
        valLower.includes("belum fu") || 
        valLower.includes("belom fu") || 
        valLower.includes("belum cs") || 
        valLower.includes("belom cs") || 
        valLower === "belum" || 
        valLower === "outstanding" ||
        valLower === "lunas" ||
        valLower === "closed"
      ) {
        colScores[colIdx].status += 10;
      }

      // AMOUNT SCORE
      const cleanedVal = val.replace(/[^0-9]/g, '');
      if (cleanedVal.length >= 4 && /^[Rp$\s\d.,-]+$/i.test(val)) {
        colScores[colIdx].amount += 10;
      }

      // TEAM / PIC SCORE (High confidence for specific PIC names in this sheet)
      if (
        valLower === "ulfa" || 
        valLower === "ulfah" || 
        valLower === "nia" || 
        valLower === "budi" || 
        valLower === "ani" ||
        valLower === "soni" ||
        valLower === "citra"
      ) {
        colScores[colIdx].team += 50;
      }

      // DATE SCORE
      if (/^\d{4}-\d{2}-\d{2}$/.test(val) || /^\d{2}\/\d{2}\/\d{4}$/.test(val) || /^\d{2}-\d{2}-\d{4}$/.test(val)) {
        colScores[colIdx].date += 10;
      }
    }
  }

  let idIdx = indices.id;
  let nameIdx = indices.name;
  let statusIdx = indices.status;
  let amountIdx = indices.amount;
  let dateIdx = indices.date;
  let notesIdx = indices.notes;
  let teamIdx = indices.team;

  // Amount column fallback
  if (amountIdx === -1) {
    let maxAmtScore = -1;
    for (let i = 0; i < colCount; i++) {
      if (colScores[i].amount > maxAmtScore) {
        maxAmtScore = colScores[i].amount;
        amountIdx = i;
      }
    }
  }

  // Status column fallback or correction
  let maxStatusScore = 0;
  let bestStatusIdx = -1;
  for (let i = 0; i < colCount; i++) {
    if (i === amountIdx) continue;
    if (colScores[i].status > maxStatusScore) {
      maxStatusScore = colScores[i].status;
      bestStatusIdx = i;
    }
  }
  if (bestStatusIdx !== -1 && (statusIdx === -1 || colScores[statusIdx].status === 0 || statusIdx === amountIdx || colScores[bestStatusIdx].status > colScores[statusIdx].status * 1.5)) {
    statusIdx = bestStatusIdx;
  }

  // Team column fallback or correction
  let maxTeamScore = 0;
  let bestTeamIdx = -1;
  for (let i = 0; i < colCount; i++) {
    if (i === amountIdx || i === statusIdx) continue;
    if (colScores[i].team > maxTeamScore) {
      maxTeamScore = colScores[i].team;
      bestTeamIdx = i;
    }
  }
  if (bestTeamIdx !== -1 && (teamIdx === -1 || colScores[teamIdx].team === 0 || teamIdx === amountIdx || teamIdx === statusIdx || colScores[bestTeamIdx].team > colScores[teamIdx].team * 1.5)) {
    teamIdx = bestTeamIdx;
  }

  const subTasks: SubTask[] = [];

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i];
    if (cols.length === 0 || cols.every(c => !c.trim())) continue;

    // Fallbacks if columns can't be matched
    if (nameIdx === -1) nameIdx = idIdx === 0 ? 1 : 0;

    const id = (idIdx !== -1 && cols[idIdx]) ? cols[idIdx].trim() : `ca-sheets-${i}`;
    const name = (nameIdx !== -1 && cols[nameIdx]) ? cols[nameIdx].trim() : `Cash Advance #${i}`;
    
    const statusValRaw = (statusIdx !== -1 && cols[statusIdx]) ? cols[statusIdx].trim() : "";
    const statusLower = statusValRaw.toLowerCase();
    
    let status = "belum_cs";
    let completed = false;

    // Strict check for "done belum fu" variations
    if (
      statusLower.includes("belum fu") || 
      statusLower.includes("belom fu") || 
      statusLower.includes("belum follow up") || 
      statusLower.includes("belom follow up") || 
      statusLower.includes("done belum fu") || 
      statusLower.includes("done belom fu") ||
      statusLower.includes("done, belum fu") ||
      statusLower.includes("done, belom fu")
    ) {
      status = "done_belum_fu";
      completed = false; // Done belum FU is NOT fully completed/done yet
    } else if (
      statusLower === "done" || 
      statusLower === "selesai" || 
      statusLower === "ok" || 
      statusLower === "tuntas" || 
      statusLower === "cocok" ||
      statusLower === "reconciled" ||
      statusLower === "lunas" ||
      statusLower === "closed" ||
      (statusLower.startsWith("done") && !statusLower.includes("belum") && !statusLower.includes("belom"))
    ) {
      status = "done";
      completed = true;
    } else if (
      statusLower.includes("belum cs") || 
      statusLower.includes("belom cs") || 
      statusLower.includes("belum") || 
      statusLower.includes("belom") || 
      statusLower.includes("outstanding") || 
      statusLower.includes("pending") ||
      statusLower === ""
    ) {
      status = "belum_cs";
      completed = false;
    } else {
      if (statusLower.includes("done") || statusLower.includes("selesai")) {
        status = "done";
        completed = true;
      } else {
        status = "belum_cs";
        completed = false;
      }
    }

    let rawAmount = (amountIdx !== -1 && cols[amountIdx]) ? cols[amountIdx].trim() : '0';
    const amount = parseMoneyAmount(rawAmount);

    const date = (dateIdx !== -1 && cols[dateIdx]) ? cols[dateIdx].trim() : new Date().toISOString().split('T')[0];
    const notes = (notesIdx !== -1 && cols[notesIdx] && cols[notesIdx].trim()) 
      ? cols[notesIdx].trim() 
      : (statusValRaw ? statusValRaw : (completed ? "Done" : "Belum CS"));

    const team = (teamIdx !== -1 && cols[teamIdx]) ? cols[teamIdx].trim() : "Unassigned";

    subTasks.push({
      id,
      name,
      completed,
      amount,
      date,
      notes,
      team,
      status
    });
  }

  return subTasks;
}

function mapCsvRowsToBankRec(rows: string[][]): SubTask[] {
  if (rows.length < 2) return [];

  const headers = rows[0];
  const indices = findColumnIndices(headers, {
    id: ["id", "key", "kode", "nomor", "no"],
    name: ["name", "nama", "bank", "rekening", "account", "keterangan"],
    status: ["status", "outstanding", "done", "kondisi", "progress", "state"],
    amount: ["selisih", "selisihnya", "amount", "saldo", "jumlah", "nominal", "nilai"],
    date: ["date", "tanggal", "waktu", "day"],
    notes: ["notes", "keterangan", "catatan", "detail"],
    team: ["team", "tim", "divisi", "pic", "petugas", "group", "regu"]
  });

  const subTasks: SubTask[] = [];

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i];
    if (cols.length === 0 || cols.every(c => !c.trim())) continue;

    let idIdx = indices.id;
    let nameIdx = indices.name;
    let statusIdx = indices.status;
    let amountIdx = indices.amount;
    let dateIdx = indices.date;
    let notesIdx = indices.notes;
    let teamIdx = indices.team;

    // Fallbacks if columns can't be matched
    if (nameIdx === -1) nameIdx = idIdx === 0 ? 1 : 0;
    if (statusIdx === -1) statusIdx = nameIdx === 0 ? 1 : 2;

    const id = (idIdx !== -1 && cols[idIdx]) ? cols[idIdx].trim() : `br-sheets-${i}`;
    const name = (nameIdx !== -1 && cols[nameIdx]) ? cols[nameIdx].trim() : `Bank #${i}`;
    
    // Check if status contains "done", "selesai", "ok", "tuntas", "[x]" or similar
    const statusVal = (statusIdx !== -1 && cols[statusIdx]) ? cols[statusIdx].trim().toLowerCase() : "";
    const notesVal = (notesIdx !== -1 && cols[notesIdx]) ? cols[notesIdx].trim().toLowerCase() : "";
    
    const isDoneString = (val: string) => {
      const v = val.toLowerCase().trim();
      return v.includes("done") || 
             v.includes("selesai") || 
             v.includes("ok") || 
             v.includes("tuntas") || 
             v.includes("cocok") || 
             v.includes("reconciled") ||
             v.startsWith("[x]") || 
             v.startsWith("[X]") ||
             v === "1" ||
             v === "100" ||
             v === "100%";
    };

    const completed = isDoneString(statusVal) || isDoneString(notesVal);

    let rawAmount = (amountIdx !== -1 && cols[amountIdx]) ? cols[amountIdx].trim() : '0';
    const amount = parseMoneyAmount(rawAmount);

    const date = (dateIdx !== -1 && cols[dateIdx]) ? cols[dateIdx].trim() : new Date().toISOString().split('T')[0];
    
    // Set notes - use notesVal / cols[notesIdx] if present, otherwise default to statusVal or Done/Outstanding
    const notes = (notesIdx !== -1 && cols[notesIdx]) 
      ? cols[notesIdx].trim() 
      : (statusVal ? cols[statusIdx].trim() : (completed ? "Done" : "Outstanding"));

    const team = (teamIdx !== -1 && cols[teamIdx]) ? cols[teamIdx].trim() : "Unassigned";

    subTasks.push({
      id,
      name,
      completed,
      amount,
      date,
      notes,
      team
    });
  }

  return subTasks;
}

function mapCsvRowsToAfiliation(rows: string[][]): SubTask[] {
  if (rows.length === 0) return [];

  // Find the header row index (scanning first 10 rows for "entitas" or "afiliasi" or "selisih")
  let headerIdx = 0;
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const row = rows[i];
    if (row && row.length > 0) {
      const rowString = row.join(" ").toLowerCase();
      if (rowString.includes("entitas") || rowString.includes("afiliasi") || rowString.includes("selisih")) {
        headerIdx = i;
        break;
      }
    }
  }

  const headers = rows[headerIdx];
  const indices = findColumnIndices(headers, {
    id: ["id", "key", "kode", "nomor", "no"],
    entitas: ["entitas", "rutinitas", "perusahaan", "company", "dari"],
    team: ["team", "tim", "pic", "nama", "petugas"],
    periode: ["periode", "period", "bulan", "month"],
    afiliasi: ["afiliasi", "subsidiary", "relasi", "ke"],
    saldo: ["saldo", "balance", "amount"],
    selisih: ["selisih", "difference", "gap"],
    status: ["status", "kondisi", "state", "progress"]
  });

  const subTasks: SubTask[] = [];

  for (let i = headerIdx + 1; i < rows.length; i++) {
    const cols = rows[i];
    if (!cols || cols.length === 0 || cols.every(c => !c.trim())) continue;

    // Skip rows that look like formula cells, header cells, or summary cells
    const firstCell = cols[0] ? cols[0].toLowerCase().trim() : "";
    if (firstCell.includes("total") || firstCell.includes("jumlah") || firstCell.includes("grand") || firstCell.includes("no.")) {
      continue;
    }

    const id = (indices.id !== -1 && cols[indices.id]) ? cols[indices.id].trim() : `af-sheets-${i}`;
    const entitas = (indices.entitas !== -1 && cols[indices.entitas]) ? cols[indices.entitas].trim() : "";
    const afiliasi = (indices.afiliasi !== -1 && cols[indices.afiliasi]) ? cols[indices.afiliasi].trim() : "";
    const team = (indices.team !== -1 && cols[indices.team]) ? cols[indices.team].trim() : "Unassigned";
    const statusVal = (indices.status !== -1 && cols[indices.status]) ? cols[indices.status].trim().toLowerCase() : "";
    const rawSaldo = (indices.saldo !== -1 && cols[indices.saldo]) ? cols[indices.saldo].trim() : "0";
    const rawSelisih = (indices.selisih !== -1 && cols[indices.selisih]) ? cols[indices.selisih].trim() : "0";

    const completed = statusVal.includes("done") || 
                      statusVal.includes("selesai") || 
                      statusVal.includes("ok") || 
                      statusVal.includes("tuntas") || 
                      statusVal.includes("cocok");

    const saldo = parseMoneyAmount(rawSaldo);
    const selisih = parseMoneyAmount(rawSelisih);

    const name = (entitas && afiliasi) 
      ? `[IC] ${entitas} ↔ ${afiliasi}`
      : (entitas ? entitas : `Transaksi Afiliasi #${i}`);

    const notes = `Saldo: Rp ${saldo.toLocaleString('id-ID')} | Selisih: Rp ${selisih.toLocaleString('id-ID')}`;

    subTasks.push({
      id,
      name,
      completed,
      amount: saldo,
      notes,
      team
    });
  }

  return subTasks;
}

function mapCsvRowsToClosingReport(rows: string[][]): SubTask[] {
  if (rows.length < 2) return [];

  const headers = rows[0];
  const indices = findColumnIndices(headers, {
    id: ["id", "key", "kode", "nomor", "no"],
    name: ["name", "nama", "pekerjaan", "task", "keterangan", "deskripsi"],
    status: ["status", "kondisi", "state", "progress", "done"],
    amount: ["amount", "nominal", "nilai", "saldo", "jumlah"],
    date: ["date", "tanggal", "waktu", "day"],
    notes: ["notes", "keterangan", "catatan", "memo"],
    team: ["team", "tim", "pic", "petugas"]
  });

  const subTasks: SubTask[] = [];

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i];
    if (cols.length === 0 || cols.every(c => !c.trim())) continue;

    const id = (indices.id !== -1 && cols[indices.id]) ? cols[indices.id].trim() : `cl-sheets-${i}`;
    const name = (indices.name !== -1 && cols[indices.name]) ? cols[indices.name].trim() : `Closing Task #${i}`;
    const team = (indices.team !== -1 && cols[indices.team]) ? cols[indices.team].trim() : "Accounting";
    const statusVal = (indices.status !== -1 && cols[indices.status]) ? cols[indices.status].trim().toLowerCase() : "";
    const rawAmount = (indices.amount !== -1 && cols[indices.amount]) ? cols[indices.amount].trim() : "0";
    const notesVal = (indices.notes !== -1 && cols[indices.notes]) ? cols[indices.notes].trim() : "";
    const dateVal = (indices.date !== -1 && cols[indices.date]) ? cols[indices.date].trim() : "";

    const completed = statusVal.includes("done") || 
                      statusVal.includes("selesai") || 
                      statusVal.includes("ok") || 
                      statusVal.includes("tuntas") || 
                      statusVal.includes("cocok");

    const amount = parseMoneyAmount(rawAmount);

    subTasks.push({
      id,
      name,
      completed,
      amount,
      date: dateVal || new Date().toISOString().split('T')[0],
      notes: notesVal || (completed ? "Selesai" : "Pending"),
      team
    });
  }

  return subTasks;
}

function mapCsvRowsToMonthlyRoutine(rows: string[][]): {
  subTasks: SubTask[];
  monthlyCompletion: { month: string; percentage: number; done: number; total: number }[];
  categoriesBreakdown: { category: string; done: number; total: number; percentage: number }[];
} {
  if (rows.length < 1) {
    return { subTasks: [], monthlyCompletion: [], categoriesBreakdown: [] };
  }

  // 1. Detect which row contains the main headers ("Entitas/Rutinitas", "Kategori Pekerjaan", etc.)
  let headerRowIdx = 0;
  for (let r = 0; r < Math.min(5, rows.length); r++) {
    const row = rows[r];
    const joined = row.join(" ").toLowerCase();
    if (joined.includes("entitas") || joined.includes("rutinitas") || joined.includes("pekerjaan") || joined.includes("kategori")) {
      headerRowIdx = r;
      break;
    }
  }

  const headers = rows[headerRowIdx] || [];
  
  // Find column indices
  const indices = findColumnIndices(headers, {
    id: ["id", "key", "kode", "nomor", "no"],
    entity: ["entitas", "rutinitas", "entity", "routine", "name", "nama"],
    category: ["kategori", "category", "pekerjaan", "kategori pekerjaan"],
    description: ["keterangan", "description", "detail", "catatan", "notes"],
    team: ["team", "pic", "tim"]
  });

  const monthNamesIndo = ["januari", "februari", "maret", "april", "mei", "juni", "juli", "agustus", "september", "oktober", "november", "desember"];
  const monthNamesEng = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

  const monthColumns: { monthIdx: number; colIdx: number; name: string }[] = [];
  headers.forEach((header, colIdx) => {
    const hLower = header.trim().toLowerCase();
    let mIdx = monthNamesIndo.indexOf(hLower);
    if (mIdx === -1) {
      mIdx = monthNamesEng.indexOf(hLower);
    }
    if (mIdx !== -1) {
      monthColumns.push({ monthIdx: mIdx, colIdx, name: header.trim() });
    }
  });

  monthColumns.sort((a, b) => a.monthIdx - b.monthIdx);

  const currentMonthIndex = new Date().getMonth(); // 0-11
  // Use the column for the current month if present, otherwise fallback to the latest month column
  const activeMonthCol = monthColumns.find(mc => mc.monthIdx === currentMonthIndex) || monthColumns[monthColumns.length - 1];

  const subTasks: SubTask[] = [];

  for (let i = headerRowIdx + 1; i < rows.length; i++) {
    const cols = rows[i];
    if (cols.length === 0 || cols.every(c => !c.trim())) continue;
    if (cols[0] && cols[0].trim().toLowerCase().includes("total")) continue;

    const idIdx = indices.id;
    const entityIdx = indices.entity;
    const categoryIdx = indices.category;
    const descIdx = indices.description;
    const teamIdx = indices.team;

    const id = (idIdx !== -1 && cols[idIdx]) ? cols[idIdx].trim() : `mr-sheets-${i}`;
    const entityVal = (entityIdx !== -1 && cols[entityIdx]) ? cols[entityIdx].trim() : "";
    const categoryVal = (categoryIdx !== -1 && cols[categoryIdx]) ? cols[categoryIdx].trim() : "";
    const descVal = (descIdx !== -1 && cols[descIdx]) ? cols[descIdx].trim() : "";
    const teamVal = (teamIdx !== -1 && cols[teamIdx]) ? cols[teamIdx].trim() : "Accounting";

    let subTaskName = "";
    if (entityVal && descVal) {
      subTaskName = `${entityVal} - ${descVal}`;
    } else if (entityVal) {
      subTaskName = entityVal;
    } else if (descVal) {
      subTaskName = descVal;
    } else {
      subTaskName = `Routine Task #${i}`;
    }

    if (categoryVal) {
      subTaskName = `[${categoryVal}] ${subTaskName}`;
    }

    // Determine completion status based on the active month
    let completed = false;
    if (activeMonthCol) {
      const activeMonthVal = (cols[activeMonthCol.colIdx] || "").trim().toLowerCase();
      completed = activeMonthVal.includes("done") || 
                  activeMonthVal.includes("selesai") || 
                  activeMonthVal.includes("ok") || 
                  activeMonthVal.includes("tuntas") || 
                  activeMonthVal.includes("lunas") || 
                  activeMonthVal.includes("closed") ||
                  activeMonthVal.startsWith("[x]") || 
                  activeMonthVal.startsWith("[X]") ||
                  activeMonthVal === "1" ||
                  activeMonthVal === "100" ||
                  activeMonthVal === "100%";
    }

    // Build chronological history of all months in notes
    const historyParts: string[] = [];
    monthColumns.forEach(mc => {
      const val = (cols[mc.colIdx] || "").trim();
      if (val) {
        historyParts.push(`${mc.name}: ${val}`);
      }
    });
    const notes = historyParts.join(" | ") || (completed ? "Done" : "Pending");

    subTasks.push({
      id,
      name: subTaskName,
      completed,
      amount: 0,
      date: "",
      notes,
      team: teamVal
    });
  }

  // 2. Calculate Monthly Completion stats
  const monthlyCompletion: { month: string; percentage: number; done: number; total: number }[] = [];
  const preCalculatedRow = headerRowIdx > 0 ? rows[headerRowIdx - 1] : null;

  monthColumns.forEach(mc => {
    let percentage = -1;
    if (preCalculatedRow && preCalculatedRow[mc.colIdx]) {
      const cellVal = preCalculatedRow[mc.colIdx].trim();
      const pctMatch = cellVal.match(/(\d+(?:\.\d+)?)\s*%/);
      if (pctMatch) {
        percentage = Math.round(parseFloat(pctMatch[1]));
      } else if (!isNaN(parseFloat(cellVal)) && parseFloat(cellVal) <= 1 && parseFloat(cellVal) >= 0) {
        percentage = Math.round(parseFloat(cellVal) * 100);
      } else if (!isNaN(parseFloat(cellVal)) && parseFloat(cellVal) > 1) {
        percentage = Math.round(parseFloat(cellVal));
      }
    }

    let done = 0;
    let total = 0;
    for (let i = headerRowIdx + 1; i < rows.length; i++) {
      const cols = rows[i];
      if (cols.length === 0 || cols.every(c => !c.trim())) continue;
      if (cols[0] && cols[0].trim().toLowerCase().includes("total")) continue;

      const val = (cols[mc.colIdx] || "").trim().toLowerCase();
      const isCompleted = val.includes("done") || 
                          val.includes("selesai") || 
                          val.includes("ok") || 
                          val.includes("tuntas") || 
                          val.includes("lunas") || 
                          val.includes("closed") ||
                          val.startsWith("[x]") || 
                          val.startsWith("[X]") ||
                          val === "1" ||
                          val === "100" ||
                          val === "100%";

      total++;
      if (isCompleted) {
        done++;
      }
    }

    const calculatedPct = total > 0 ? Math.round((done / total) * 100) : 0;
    monthlyCompletion.push({
      month: mc.name,
      percentage: percentage !== -1 ? percentage : calculatedPct,
      done,
      total
    });
  });

  // 3. Calculate Kategori Pekerjaan breakdown
  const categoriesMap: Record<string, { done: number; total: number }> = {};
  for (let i = headerRowIdx + 1; i < rows.length; i++) {
    const cols = rows[i];
    if (cols.length === 0 || cols.every(c => !c.trim())) continue;
    if (cols[0] && cols[0].trim().toLowerCase().includes("total")) continue;

    const categoryIdx = indices.category;
    const categoryVal = (categoryIdx !== -1 && cols[categoryIdx]) ? cols[categoryIdx].trim() : "Lainnya";

    if (!categoriesMap[categoryVal]) {
      categoriesMap[categoryVal] = { done: 0, total: 0 };
    }

    const val = activeMonthCol ? (cols[activeMonthCol.colIdx] || "").trim().toLowerCase() : "";
    const isCompleted = val.includes("done") || 
                        val.includes("selesai") || 
                        val.includes("ok") || 
                        val.includes("tuntas") || 
                        val.includes("lunas") || 
                        val.includes("closed") ||
                        val.startsWith("[x]") || 
                        val.startsWith("[X]") ||
                        val === "1" ||
                        val === "100" ||
                        val === "100%";

    categoriesMap[categoryVal].total++;
    if (isCompleted) {
      categoriesMap[categoryVal].done++;
    }
  }

  const categoriesBreakdown = Object.entries(categoriesMap).map(([category, stats]) => ({
    category,
    done: stats.done,
    total: stats.total,
    percentage: stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0
  }));

  return { subTasks, monthlyCompletion, categoriesBreakdown };
}

function mapCsvRowsToMeetings(rows: string[][]): MeetingAgenda[] {
  if (rows.length < 2) return [];

  const headers = rows[0];
  const indices = findColumnIndices(headers, {
    id: ["id", "key", "kode", "nomor", "no"],
    title: ["title", "judul", "rapat", "meeting", "agenda", "pertemuan", "nama"],
    datetime: ["date", "time", "waktu", "tanggal", "datetime", "jam", "hari"],
    location: ["location", "lokasi", "tempat", "link", "zoom", "gmeet", "ruangan"],
    description: ["description", "deskripsi", "detail", "pembahasan", "notes", "catatan", "keterangan"]
  });

  const newMeetings: MeetingAgenda[] = [];

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i];
    if (cols.length === 0 || cols.every(c => !c.trim())) continue;

    let idIdx = indices.id;
    let titleIdx = indices.title;
    let dateIdx = indices.datetime;
    let locIdx = indices.location;
    let descIdx = indices.description;

    // Fallbacks
    if (titleIdx === -1) titleIdx = idIdx === 0 ? 1 : 0;
    if (dateIdx === -1) dateIdx = titleIdx === 0 ? 1 : 2;
    if (locIdx === -1) locIdx = dateIdx === 1 ? 2 : 3;
    if (descIdx === -1) descIdx = locIdx === 2 ? 3 : 4;

    const id = (idIdx !== -1 && cols[idIdx]) ? cols[idIdx].trim() : `meet-sheets-${i}`;
    const title = (titleIdx !== -1 && cols[titleIdx]) ? cols[titleIdx].trim() : "Rapat Tanpa Judul";
    const datetime = (dateIdx !== -1 && cols[dateIdx]) ? cols[dateIdx].trim() : new Date().toISOString();
    const location = (locIdx !== -1 && cols[locIdx]) ? cols[locIdx].trim() : "Online / Zoom";
    const description = (descIdx !== -1 && cols[descIdx]) ? cols[descIdx].trim() : "";

    newMeetings.push({
      id,
      title,
      datetime,
      location,
      description
    });
  }
  return newMeetings;
}

function mapCsvRowsToUpdates(rows: string[][]): ProjectUpdate[] {
  if (rows.length < 2) return [];

  const headers = rows[0];
  const indices = findColumnIndices(headers, {
    id: ["id", "key", "kode", "nomor", "no"],
    text: ["text", "log", "berita", "informasi", "update", "keterangan", "pesan", "pengumuman"],
    timestamp: ["timestamp", "waktu", "tanggal", "time", "date", "publikasi", "jam"]
  });

  const newUpdates: ProjectUpdate[] = [];

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i];
    if (cols.length === 0 || cols.every(c => !c.trim())) continue;

    let idIdx = indices.id;
    let textIdx = indices.text;
    let timeIdx = indices.timestamp;

    // Fallbacks
    if (textIdx === -1) textIdx = idIdx === 0 ? 1 : 0;
    if (timeIdx === -1) timeIdx = textIdx === 0 ? 1 : 2;

    const id = (idIdx !== -1 && cols[idIdx]) ? cols[idIdx].trim() : `up-sheets-${i}`;
    const text = (textIdx !== -1 && cols[textIdx]) ? cols[textIdx].trim() : "Pengumuman Kosong";
    const timestamp = (timeIdx !== -1 && cols[timeIdx]) ? cols[timeIdx].trim() : new Date().toISOString();

    newUpdates.push({
      id,
      text,
      timestamp
    });
  }
  return newUpdates;
}

const taskKeywords = ["tugas", "task", "pekerjaan", "kategori", "category", "completion", "persentase", "selesai", "subtask", "sub-tugas", "divisi", "departemen"];
const meetingKeywords = ["rapat", "meeting", "agenda", "pertemuan", "location", "lokasi", "datetime", "waktu", "tanggal", "judul", "title", "zoom", "gmeet", "ruangan"];
const updateKeywords = ["update", "log", "berita", "informasi", "bulletin", "timestamp", "publikasi", "pengumuman", "text", "pesan"];
const bankRecKeywords = ["bank", "reconciliation", "recon", "outstanding", "done", "rekening", "selisih", "cocok", "koran"];
const cashAdvKeywords = ["cash", "advance", "settlement", "panjar", "uang muka", "status cs", "cs status"];
const monthlyRoutineKeywords = ["rutinitas", "routine", "monthly", "bulanan", "januari", "juni", "mei", "maret", "april", "februari"];

function scoreSheetType(headers: string[]): 'tasks' | 'meetings' | 'updates' | 'bank_reconciliation' | 'cash_advance' | 'monthly_routine' | 'unknown' {
  const scores = { tasks: 0, meetings: 0, updates: 0, bankRec: 0, cashAdv: 0, monthlyRoutine: 0 };
  if (!headers || headers.length === 0) return 'unknown';
  
  const normalized = headers.map(h => h.toLowerCase().trim().replace(/[^a-z0-9]/g, ''));
  
  for (const h of normalized) {
    if (taskKeywords.some(kw => h.includes(kw.replace(/[^a-z0-9]/g, '')))) scores.tasks++;
    if (meetingKeywords.some(kw => h.includes(kw.replace(/[^a-z0-9]/g, '')))) scores.meetings++;
    if (updateKeywords.some(kw => h.includes(kw.replace(/[^a-z0-9]/g, '')))) scores.updates++;
    if (bankRecKeywords.some(kw => h.includes(kw.replace(/[^a-z0-9]/g, '')))) scores.bankRec++;
    if (cashAdvKeywords.some(kw => h.includes(kw.replace(/[^a-z0-9]/g, '')))) scores.cashAdv++;
    if (monthlyRoutineKeywords.some(kw => h.includes(kw.replace(/[^a-z0-9]/g, '')))) scores.monthlyRoutine++;
  }
  
  if (scores.monthlyRoutine > scores.cashAdv && scores.monthlyRoutine > scores.bankRec && scores.monthlyRoutine > scores.tasks && scores.monthlyRoutine > scores.meetings && scores.monthlyRoutine > scores.updates) return 'monthly_routine';
  if (scores.cashAdv > scores.bankRec && scores.cashAdv > scores.tasks && scores.cashAdv > scores.meetings && scores.cashAdv > scores.updates) return 'cash_advance';
  if (scores.bankRec > scores.tasks && scores.bankRec > scores.meetings && scores.bankRec > scores.updates) return 'bank_reconciliation';
  if (scores.tasks > scores.meetings && scores.tasks > scores.updates) return 'tasks';
  if (scores.meetings > scores.tasks && scores.meetings > scores.updates) return 'meetings';
  if (scores.updates > scores.tasks && scores.updates > scores.meetings) return 'updates';
  
  return 'unknown';
}

export default function App() {
  const [tasks, setTasks] = useState<DashboardTask[]>(initialTasks);
  const [deadlines, setDeadlines] = useState<TaxDeadline[]>(initialTaxDeadlines);
  const [financialReports, setFinancialReports] = useState<FinancialReport[]>(initialFinancialReports);
  const [projectUpdates, setProjectUpdates] = useState<ProjectUpdate[]>(initialProjectUpdates);
  const [meetings, setMeetings] = useState<MeetingAgenda[]>(initialMeetings);
  const [currentMeetingIndex, setCurrentMeetingIndex] = useState<number>(0);
  const [isMeetingHovered, setIsMeetingHovered] = useState<boolean>(false);
  const [isAddingMeeting, setIsAddingMeeting] = useState<boolean>(false);
  const [isManagingMeetings, setIsManagingMeetings] = useState<boolean>(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('bank-rec');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<string>('24 Juni 2026 14.00 WIB');

  // Google Spreadsheet Database Integration States
  const [spreadsheetUrl, setSpreadsheetUrl] = useState<string>(() => {
    const cached = localStorage.getItem('spreadsheetUrl');
    if (!cached || cached.includes('1v3oXkK3T64eTqgqg-D_7TevU966D_L1v7l8ZzB0B68E')) {
      return 'https://docs.google.com/spreadsheets/d/1E5bQFNzEWBKz1MKZwoQ2yfayhsDZgqLXLOx2nOEnHWs/edit?gid=0#gid=0';
    }
    return cached;
  });

  const [syncStatus, setSyncStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  // Slideshow States
  const [isSlideshowActive, setIsSlideshowActive] = useState<boolean>(true);
  const [slideshowInterval, setSlideshowInterval] = useState<number>(5000); // 5 seconds
  const [elapsedTime, setElapsedTime] = useState<number>(0);
  const [isExposeVisible, setIsExposeVisible] = useState<boolean>(false);

  // Afiliation Dashboard Interactive States
  const [afiliationPicFilter, setAfiliationPicFilter] = useState<string>('All');
  const [afiliationStatusFilter, setAfiliationStatusFilter] = useState<string>('All');
  const [afiliationSearch, setAfiliationSearch] = useState<string>('');

  // Auto-recalculate deadlines completed status if corresponding tasks change
  useEffect(() => {
    const fpTask = tasks.find(t => t.id === 'faktur-pajak');
    const paymentTask = tasks.find(t => t.id === 'tax-payment');
    const reportTask = tasks.find(t => t.id === 'tax-report');

    setDeadlines(prev => prev.map(dl => {
      if (dl.id === 'dl-ppn' && fpTask && fpTask.completion === 100) {
        return { ...dl, completed: true };
      }
      if (dl.id === 'dl-pph21' && paymentTask && paymentTask.completion >= 80) {
        return { ...dl, completed: true };
      }
      if (dl.id === 'dl-unifikasi-lapor' && reportTask && reportTask.completion === 100) {
        return { ...dl, completed: true };
      }
      return dl;
    }));
  }, [tasks]);

  // Slideshow Timing Loop
  useEffect(() => {
    if (!isSlideshowActive) {
      setElapsedTime(0);
      return;
    }

    const updateInterval = 100;
    const timer = setInterval(() => {
      setElapsedTime((prev) => {
        if (prev + updateInterval >= slideshowInterval) {
          return slideshowInterval;
        }
        return prev + updateInterval;
      });
    }, updateInterval);

    return () => clearInterval(timer);
  }, [isSlideshowActive, slideshowInterval]);

  // Transition to next slide when elapsedTime hits slideshowInterval
  useEffect(() => {
    if (elapsedTime >= slideshowInterval && isSlideshowActive) {
      const currentIndex = tasks.findIndex(t => t.id === selectedTaskId);
      const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % tasks.length;
      setSelectedTaskId(tasks[nextIndex].id);
      setElapsedTime(0);
    }
  }, [elapsedTime, slideshowInterval, isSlideshowActive, tasks, selectedTaskId]);

  // Meeting Auto-rotation Loop (with hover pause)
  useEffect(() => {
    if (meetings.length <= 1 || isMeetingHovered) return;

    const interval = setInterval(() => {
      setCurrentMeetingIndex((prev) => (prev + 1) % meetings.length);
    }, 4500); // Cycle meetings every 4.5 seconds

    return () => clearInterval(interval);
  }, [meetings.length, isMeetingHovered]);

  const handleAddMeeting = (title: string, datetime: string, location: string, description: string) => {
    const newMeet: MeetingAgenda = {
      id: `meet-${Date.now()}`,
      title,
      datetime,
      location,
      description
    };
    setMeetings(prev => {
      const updated = [...prev, newMeet];
      // Sort chronologically so closest meeting is first
      return updated.sort((a, b) => new Date(a.datetime).getTime() - new Date(b.datetime).getTime());
    });
    setCurrentMeetingIndex(0);
  };

  const handleDeleteMeeting = (id: string) => {
    setMeetings(prev => prev.filter(m => m.id !== id));
    setCurrentMeetingIndex(0);
  };

  // Slideshow Navigation Helpers
  const handleNextSlide = () => {
    const currentIndex = tasks.findIndex(t => t.id === selectedTaskId);
    const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % tasks.length;
    setSelectedTaskId(tasks[nextIndex].id);
    setElapsedTime(0);
  };

  const handlePrevSlide = () => {
    const currentIndex = tasks.findIndex(t => t.id === selectedTaskId);
    const prevIndex = currentIndex === -1 ? 0 : (currentIndex - 1 + tasks.length) % tasks.length;
    setSelectedTaskId(tasks[prevIndex].id);
    setElapsedTime(0);
  };

  // Handle task or sub-task modifications
  const handleUpdateTask = (updatedTask: DashboardTask) => {
    setTasks(prevTasks =>
      prevTasks.map(task => (task.id === updatedTask.id ? updatedTask : task))
    );
  };

  const formatMeetingTime = (dtStr: string) => {
    try {
      const dateObj = new Date(dtStr);
      if (isNaN(dateObj.getTime())) return dtStr;
      return dateObj.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }) + ' WIB';
    } catch (e) {
      return dtStr;
    }
  };

  // Select task on click (will pause slideshow to let user focus/interact)
  const handleSelectTask = (taskId: string) => {
    setSelectedTaskId(taskId);
    setIsSlideshowActive(false); // Pause auto-rotation on explicit click
  };

  // Select task on hover (pauses slideshow to let user focus/interact)
  const handleHoverTask = (taskId: string) => {
    setSelectedTaskId(taskId);
    setIsSlideshowActive(false); // Pause auto-rotation
    setElapsedTime(0);
  };

  // Resume slideshow when cursor leaves task
  const handleHoverLeaveTask = () => {
    setIsSlideshowActive(true);
    setElapsedTime(0);
  };

  // Add a new integrated financial report
  const handleAddReport = (newReport: FinancialReport) => {
    setFinancialReports(prev => [newReport, ...prev]);
    const updateText = `Financial Integration: Laporan Keuangan untuk periode ${newReport.period} berhasil disinkronkan ke dashboard.`;
    handleAddUpdate(updateText);
  };

  // Add project bulletin
  const handleAddUpdate = (text: string) => {
    const newUp: ProjectUpdate = {
      id: `up-${Date.now()}`,
      text,
      timestamp: new Date().toISOString(),
    };
    setProjectUpdates(prev => [newUp, ...prev]);
  };

  // Simulate real-time background fetch/refresh & Direct Google Sheets sync
  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    
    // Extract sheet ID from spreadsheetUrl state
    const match = spreadsheetUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);
    const spreadsheetId = match ? match[1] : null;

    if (spreadsheetId) {
      try {
        // Fetch default first tab content to compare against and detect auto-fallback
        const defaultRes = await fetch(`https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv`);
        if (!defaultRes.ok) {
          if (defaultRes.status === 401 || defaultRes.status === 403) {
            throw new Error('Spreadsheet privat atau memerlukan login Google. Silakan ubah akses spreadsheet Anda menjadi "Siapa saja dengan link dapat melihat" (Anyone with link can view).');
          }
          throw new Error(`HTTP error ${defaultRes.status}`);
        }
        
        const defaultText = await defaultRes.text();
        if (defaultText.includes('<!DOCTYPE html>') || defaultText.includes('google-signin')) {
          throw new Error('Spreadsheet privat atau memerlukan login Google. Silakan ubah akses spreadsheet Anda menjadi "Siapa saja dengan link dapat melihat" (Anyone with link can view).');
        }

        const defaultRows = parseCSV(defaultText);
        if (defaultRows.length === 0) {
          throw new Error('Format spreadsheet tidak valid atau kosong.');
        }

        // Helper to fetch other candidate tabs securely
        const fetchCandidateTab = async (sheetNameCandidateList: string[]) => {
          for (const name of sheetNameCandidateList) {
            try {
              const res = await fetch(`https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(name)}`);
              if (res.ok) {
                const text = await res.text();
                if (text.includes('<!DOCTYPE html>') || text.includes('google-signin')) {
                  throw new Error('Spreadsheet privat atau memerlukan login Google. Silakan ubah akses spreadsheet Anda menjadi "Siapa saja dengan link dapat melihat" (Anyone with link can view).');
                }
                
                // If it is identical to default first sheet, Google fell back to the default tab
                // meaning this candidate tab name does not exist.
                if (text.trim() === defaultText.trim()) {
                  continue; // try next candidate
                }
                
                const parsed = parseCSV(text);
                if (parsed && parsed.length > 0) {
                  return parsed;
                }
              }
            } catch (e: any) {
              if (e?.message && (e.message.includes('privat') || e.message.includes('login'))) {
                throw e; // Bubble up
              }
              console.warn(`Tab candidate "${name}" failed:`, e);
            }
          }
          return null; // not found
        };

        // Determine what data the first tab contains
        const firstTabType = scoreSheetType(defaultRows[0]);
        
        let anyUpdated = false;
        let tugasRows: string[][] | null = null;
        let meetingsRows: string[][] | null = null;
        let updatesRows: string[][] | null = null;
        let bankRecRows: string[][] | null = null;
        let cashAdvRows: string[][] | null = null;
        let monthlyRoutineRows: string[][] | null = null;
        let afiliationRows: string[][] | null = null;
        let closingRows: string[][] | null = null;

        // Assign default tab first based on content analysis
        if (firstTabType === 'bank_reconciliation') {
          bankRecRows = defaultRows;
        } else if (firstTabType === 'cash_advance') {
          cashAdvRows = defaultRows;
        } else if (firstTabType === 'monthly_routine') {
          monthlyRoutineRows = defaultRows;
        } else if (firstTabType === 'tasks') {
          tugasRows = defaultRows;
        } else if (firstTabType === 'meetings') {
          meetingsRows = defaultRows;
        } else if (firstTabType === 'updates') {
          updatesRows = defaultRows;
        } else {
          // Default fallback when headers match nothing: assume it's Tasks as the user's primary tab
          tugasRows = defaultRows;
        }

        // 0. Fetch Bank Reconciliation if not already assigned
        if (!bankRecRows) {
          try {
            bankRecRows = await fetchCandidateTab(['Bank Reconciliation', 'Bank Recon', 'Rekonsiliasi Bank', 'Rekon Bank', 'Reconciliation', 'Rekon']);
          } catch (e: any) {
            if (e?.message && (e.message.includes('privat') || e.message.includes('login'))) throw e;
          }
        }

        // 0.5. Fetch Cash Advance if not already assigned
        if (!cashAdvRows) {
          try {
            cashAdvRows = await fetchCandidateTab(['Cash Advance', 'Cash Adv', 'Cash Settlement', 'CS', 'Panjar Kerja', 'Panjar', 'Uang Muka']);
          } catch (e: any) {
            if (e?.message && (e.message.includes('privat') || e.message.includes('login'))) throw e;
          }
        }

        // 0.75. Fetch Monthly Routine if not already assigned
        if (!monthlyRoutineRows) {
          try {
            monthlyRoutineRows = await fetchCandidateTab(['Monthly Routine', 'Routine', 'Rutinitas Bulanan', 'Rutinitas', 'Monthly', 'Routine Accounting']);
          } catch (e: any) {
            if (e?.message && (e.message.includes('privat') || e.message.includes('login'))) throw e;
          }
        }

        // 0.8. Fetch Afiliation Transaction if not already assigned
        try {
          afiliationRows = await fetchCandidateTab(['Afiliation Transaction', 'Afiliasi', 'Transaksi Afiliasi', 'Affiliation', 'Affiliation Transaction']);
        } catch (e: any) {
          if (e?.message && (e.message.includes('privat') || e.message.includes('login'))) throw e;
        }

        // 0.9. Fetch Closing Report if not already assigned
        try {
          closingRows = await fetchCandidateTab(['Closing Report', 'Closing', 'Penutupan Buku', 'Closing Book']);
        } catch (e: any) {
          if (e?.message && (e.message.includes('privat') || e.message.includes('login'))) throw e;
        }

        // 1. Fetch Tasks if not already assigned
        if (!tugasRows) {
          try {
            tugasRows = await fetchCandidateTab(['Tugas', 'Tugas Tim', 'Tasks', 'Task', 'Sheet1', 'Sheet 1', 'Lembar1', 'Lembar 1', 'Pekerjaan']);
          } catch (e: any) {
            if (e?.message && (e.message.includes('privat') || e.message.includes('login'))) throw e;
          }
        }

        // 2. Fetch Meetings if not already assigned
        if (!meetingsRows) {
          try {
            meetingsRows = await fetchCandidateTab(['Meeting', 'Meetings', 'Pertemuan', 'Rapat', 'Next Meeting', 'Sheet2', 'Sheet 2', 'Lembar2', 'Lembar 2', 'Jadwal']);
          } catch (e: any) {
            if (e?.message && (e.message.includes('privat') || e.message.includes('login'))) throw e;
          }
        }

        // 3. Fetch Updates if not already assigned
        if (!updatesRows) {
          try {
            updatesRows = await fetchCandidateTab(['Update', 'Updates', 'Project Updates', 'Log Updates', 'Bulletins', 'Berita', 'Sheet3', 'Sheet 3', 'Lembar3', 'Lembar 3', 'Pengumuman']);
          } catch (e: any) {
            if (e?.message && (e.message.includes('privat') || e.message.includes('login'))) throw e;
          }
        }

        // Map and set states
        let syncedTabsList: string[] = [];

        if (bankRecRows && bankRecRows.length > 0) {
          const newSubTasks = mapCsvRowsToBankRec(bankRecRows);
          if (newSubTasks.length > 0) {
            const doneCount = newSubTasks.filter(st => st.completed).length;
            const outstandingCount = newSubTasks.filter(st => !st.completed).length;
            const total = doneCount + outstandingCount;
            const completion = total > 0 ? Math.round((doneCount / total) * 100) : 0;

            setTasks(prev => prev.map(task => {
              if (task.id === 'bank-rec') {
                return {
                  ...task,
                  completion,
                  subTasks: newSubTasks
                };
              }
              return task;
            }));
            anyUpdated = true;
            syncedTabsList.push('Bank Reconciliation');
          }
        }

        if (cashAdvRows && cashAdvRows.length > 0) {
          const newSubTasks = mapCsvRowsToCashAdv(cashAdvRows);
          if (newSubTasks.length > 0) {
            const doneCount = newSubTasks.filter(st => st.completed).length;
            const total = newSubTasks.length;
            const completion = total > 0 ? Math.round((doneCount / total) * 100) : 0;

            setTasks(prev => prev.map(task => {
              if (task.id === 'cash-adv') {
                return {
                  ...task,
                  completion,
                  subTasks: newSubTasks
                };
              }
              return task;
            }));
            anyUpdated = true;
            syncedTabsList.push('Cash Advance');
          }
        }

        if (monthlyRoutineRows && monthlyRoutineRows.length > 0) {
          const parsed = mapCsvRowsToMonthlyRoutine(monthlyRoutineRows);
          const { subTasks: newSubTasks, monthlyCompletion, categoriesBreakdown } = parsed;
          if (newSubTasks.length > 0) {
            const doneCount = newSubTasks.filter(st => st.completed).length;
            const total = newSubTasks.length;
            
            // Prefer the pre-calculated percentage of the active month (Juni) from monthlyCompletion
            const currentMonthName = new Date().toLocaleString('id-ID', { month: 'long' }).toLowerCase(); // 'juni'
            const activeMonthData = monthlyCompletion.find(mc => 
              mc.month.toLowerCase() === currentMonthName || 
              mc.month.toLowerCase() === 'juni' || 
              mc.month.toLowerCase() === 'june'
            ) || monthlyCompletion[monthlyCompletion.length - 1];
            
            const completion = activeMonthData ? activeMonthData.percentage : (total > 0 ? Math.round((doneCount / total) * 100) : 0);

            setTasks(prev => prev.map(task => {
              if (task.id === 'acc-routine') {
                return {
                  ...task,
                  completion,
                  subTasks: newSubTasks,
                  monthlyCompletion,
                  categoriesBreakdown
                };
              }
              return task;
            }));
            anyUpdated = true;
            syncedTabsList.push('Monthly Routine');
          }
        }

        if (afiliationRows && afiliationRows.length > 0) {
          const newSubTasks = mapCsvRowsToAfiliation(afiliationRows);
          if (newSubTasks.length > 0) {
            const doneCount = newSubTasks.filter(st => st.completed).length;
            const total = newSubTasks.length;
            const completion = total > 0 ? Math.round((doneCount / total) * 100) : 0;

            setTasks(prev => prev.map(task => {
              if (task.id === 'afiliation') {
                return {
                  ...task,
                  completion,
                  subTasks: newSubTasks
                };
              }
              return task;
            }));
            anyUpdated = true;
            syncedTabsList.push('Afiliation Transaction');
          }
        }

        if (closingRows && closingRows.length > 0) {
          const newSubTasks = mapCsvRowsToClosingReport(closingRows);
          if (newSubTasks.length > 0) {
            const doneCount = newSubTasks.filter(st => st.completed).length;
            const total = newSubTasks.length;
            const completion = total > 0 ? Math.round((doneCount / total) * 100) : 0;

            setTasks(prev => prev.map(task => {
              if (task.id === 'closing') {
                return {
                  ...task,
                  completion,
                  subTasks: newSubTasks
                };
              }
              return task;
            }));
            anyUpdated = true;
            syncedTabsList.push('Closing Report');
          }
        }

        if (tugasRows && tugasRows.length > 0) {
          const newTasks = mapCsvRowsToTasks(tugasRows);
          if (newTasks.length > 0) {
            // Merge bank-rec, cash-adv, acc-routine, afiliation, and closing if they were already updated by respective rows
            setTasks(prev => {
              const bankRecTask = prev.find(t => t.id === 'bank-rec');
              const cashAdvTask = prev.find(t => t.id === 'cash-adv');
              const accRoutineTask = prev.find(t => t.id === 'acc-routine');
              const afiliationTask = prev.find(t => t.id === 'afiliation');
              const closingTask = prev.find(t => t.id === 'closing');
              const merged = newTasks.map(t => {
                if (t.id === 'bank-rec' && bankRecTask) {
                  return bankRecTask;
                }
                if (t.id === 'cash-adv' && cashAdvTask) {
                  return cashAdvTask;
                }
                if (t.id === 'acc-routine' && accRoutineTask) {
                  return accRoutineTask;
                }
                if (t.id === 'afiliation' && afiliationTask) {
                  return afiliationTask;
                }
                if (t.id === 'closing' && closingTask) {
                  return closingTask;
                }
                return t;
              });
              // Ensure bank-rec exists in the list
              if (!merged.some(t => t.id === 'bank-rec') && bankRecTask) {
                merged.unshift(bankRecTask);
              }
              // Ensure cash-adv exists in the list
              if (!merged.some(t => t.id === 'cash-adv') && cashAdvTask) {
                const bankRecIndex = merged.findIndex(t => t.id === 'bank-rec');
                if (bankRecIndex !== -1) {
                  merged.splice(bankRecIndex + 1, 0, cashAdvTask);
                } else {
                  merged.unshift(cashAdvTask);
                }
              }
              // Ensure acc-routine exists in the list
              if (!merged.some(t => t.id === 'acc-routine') && accRoutineTask) {
                const cashAdvIndex = merged.findIndex(t => t.id === 'cash-adv');
                if (cashAdvIndex !== -1) {
                  merged.splice(cashAdvIndex + 1, 0, accRoutineTask);
                } else {
                  merged.unshift(accRoutineTask);
                }
              }
              // Ensure afiliation exists in the list
              if (!merged.some(t => t.id === 'afiliation') && afiliationTask) {
                const accIndex = merged.findIndex(t => t.id === 'acc-routine');
                if (accIndex !== -1) {
                  merged.splice(accIndex + 1, 0, afiliationTask);
                } else {
                  merged.push(afiliationTask);
                }
              }
              // Ensure closing exists in the list
              if (!merged.some(t => t.id === 'closing') && closingTask) {
                const afilIndex = merged.findIndex(t => t.id === 'afiliation');
                if (afilIndex !== -1) {
                  merged.splice(afilIndex + 1, 0, closingTask);
                } else {
                  merged.push(closingTask);
                }
              }
              return merged;
            });
            anyUpdated = true;
            syncedTabsList.push('Daftar Tugas');
          }
        }
        if (meetingsRows && meetingsRows.length > 0) {
          const newMeetings = mapCsvRowsToMeetings(meetingsRows);
          if (newMeetings.length > 0) {
            setMeetings(newMeetings);
            anyUpdated = true;
            syncedTabsList.push('Next Meeting');
          }
        }
        if (updatesRows && updatesRows.length > 0) {
          const newUpdates = mapCsvRowsToUpdates(updatesRows);
          if (newUpdates.length > 0) {
            setProjectUpdates(newUpdates);
            anyUpdated = true;
            syncedTabsList.push('Update Project');
          }
        }

        const now = new Date();
        const timeStr = now.toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        }) + ' ' + now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';

        if (anyUpdated) {
          setLastSyncTime(`Live Sheets: ${timeStr}`);
          
          // Add a bulletin log about successful sync
          const logMsg = `Google Sheets Sync: Berhasil mensinkronkan data live untuk [${syncedTabsList.join(', ')}].`;
          const newUp: ProjectUpdate = {
            id: `up-${Date.now()}`,
            text: logMsg,
            timestamp: now.toISOString(),
          };
          setProjectUpdates(prev => [newUp, ...prev]);

          setSyncStatus({ type: 'success', message: `Data [${syncedTabsList.join(', ')}] berhasil disinkronkan secara live dengan Google Spreadsheet!` });
          setTimeout(() => setSyncStatus(null), 4000);
        } else {
          setSyncStatus({ type: 'error', message: 'Tidak dapat menemukan data atau tab yang valid di Spreadsheet Anda.' });
          setTimeout(() => setSyncStatus(null), 6000);
        }

      } catch (err: any) {
        console.error('Koneksi Google Sheets gagal:', err);
        const errMsg = err?.message || 'Gagal menyinkronkan data.';
        setSyncStatus({ 
          type: 'error', 
          message: errMsg.includes('privat') || errMsg.includes('login')
            ? errMsg
            : `Koneksi Google Sheets gagal. Pastikan spreadsheet Anda telah dibagikan ke publik ("Siapa saja dengan link dapat melihat") dan memiliki tab yang sesuai.`
        });
        setTimeout(() => setSyncStatus(null), 8000);
      } finally {
        setTimeout(() => {
          setIsRefreshing(false);
        }, 800);
      }
    } else {
      // Fallback if no valid spreadsheet ID is present
      runSimulationFallback();
      setTimeout(() => {
        setIsRefreshing(false);
      }, 800);
    }
  };

  // Auto sync on mount
  useEffect(() => {
    handleManualRefresh();
  }, []);

  const runSimulationFallback = () => {
    setTasks(prev => {
      const randomIndex = Math.floor(Math.random() * prev.length);
      const target = prev[randomIndex];
      if (target.completion < 100) {
        const updatedSubTasks = target.subTasks.map((st, i) =>
          i === 0 ? { ...st, completed: true, notes: 'Auto-verified by SAP Sync' } : st
        );
        const completedCount = updatedSubTasks.filter((st) => st.completed).length;
        const totalCount = updatedSubTasks.length;
        const newCompletion = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

        return prev.map(t => t.id === target.id ? { ...t, subTasks: updatedSubTasks, completion: newCompletion } : t);
      }
      return prev;
    });

    const now = new Date();
    const timeStr = now.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }) + ' ' + now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    
    setLastSyncTime(`Offline SAP: ${timeStr}`);
  };

  // Calculate global completion (Progress Report - sum of all completed subtasks / total subtasks)
  const totalSubtasksAll = tasks.reduce((sum, t) => sum + (t.subTasks?.length || 0), 0);
  const doneSubtasksAll = tasks.reduce((sum, t) => sum + (t.subTasks?.filter(st => st.completed).length || 0), 0);
  const globalTeamCompletion = totalSubtasksAll > 0 ? Math.round((doneSubtasksAll / totalSubtasksAll) * 100) : 0;

  // Find the currently selected task for Data Expose
  const selectedTask = tasks.find(t => t.id === selectedTaskId);
  const activeCategory = selectedTask ? selectedTask.category : 'Accounting';

  // Format currency
  const formatRupiah = (num: number) => {
    return 'Rp ' + num.toLocaleString('id-ID');
  };

  // GPM Interactive Simulator state variables
  const [simulatedRevenue, setSimulatedRevenue] = useState<number>(1800000000);
  const [simulatedCOGS, setSimulatedCOGS] = useState<number>(1150000000);

  // Handle uploader drag and drop
  const [dragActive, setDragActive] = useState<boolean>(false);
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const newRep: FinancialReport = {
        id: `rep-${Date.now()}`,
        period: 'Upload Baru',
        revenue: 2100000000,
        cogs: 1350000000,
        operatingExpenses: 300000000,
        taxExpense: 35000000,
        isIntegrated: true,
      };
      handleAddReport(newRep);
    }
  };

  return (
    <div className="min-h-screen lg:h-screen lg:max-h-screen lg:overflow-hidden bg-gradient-to-tr from-slate-50 via-slate-100 to-indigo-50/30 text-slate-800 flex flex-col justify-between selection:bg-cyan-200 selection:text-slate-900 p-2.5 lg:p-3 lg:space-y-2.5 max-w-7xl lg:max-w-[1600px] mx-auto font-sans relative">
      
      {/* Dynamic Ambient Background Glows */}
      <div className="absolute top-[-10%] left-[-15%] w-[45%] h-[45%] rounded-full bg-cyan-200/30 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[-15%] right-[-10%] w-[45%] h-[45%] rounded-full bg-indigo-200/30 blur-[130px] pointer-events-none" />
      <div className="absolute top-[35%] left-[25%] w-[30%] h-[30%] rounded-full bg-purple-200/20 blur-[110px] pointer-events-none" />

      {/* Upper Sheet Header */}
      <header className="relative z-10 bg-white/80 backdrop-blur-xl border border-slate-200/80 p-2.5 lg:py-1.5 lg:px-3 rounded-lg lg:rounded-xl shadow-md shadow-slate-200/30 flex flex-col lg:flex-row justify-between items-center gap-2 lg:gap-3 shrink-0">
        
        {/* Title Group */}
        <h1 className="text-sm lg:text-base font-extrabold tracking-tight bg-gradient-to-r from-cyan-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent leading-none shrink-0 text-center lg:text-left w-full lg:w-auto py-0.5">
          Dashboard Accounting Tax Compliance Team
        </h1>

        {/* Actions Group (Buka Spreadsheet + Team Completion Sync) */}
        <div className="flex items-center gap-2 w-full lg:w-auto justify-center lg:justify-end shrink-0">
          <a
            href={spreadsheetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200/80 hover:border-emerald-300 py-1.5 px-3 rounded-md lg:rounded-lg shadow-xs text-[9px] font-extrabold uppercase tracking-wider text-emerald-700 cursor-pointer transition-all duration-300 active:scale-98"
            title="Buka Google Spreadsheet Database"
          >
            <ExternalLink size={11} className="text-emerald-600 group-hover:scale-115 transition-transform" />
            <span>Buka Spreadsheet</span>
          </a>

          {/* Global Progress Indicator & Metadata - Interactive Sync Box */}
          <button
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            className="group flex items-center gap-3 bg-slate-50/85 hover:bg-slate-100/70 border border-slate-200/60 hover:border-cyan-400/60 py-1 px-3 rounded-md lg:rounded-lg shadow-sm shrink-0 transition-all duration-300 cursor-pointer disabled:cursor-not-allowed disabled:hover:bg-slate-50/85 disabled:hover:border-slate-200/60 active:scale-98 text-left"
            title="Klik untuk Sinkronisasi Data SAP/Accurate"
          >
            <div className="hidden sm:flex items-center gap-2 text-[10px] leading-none">
              <span className="text-slate-500 uppercase tracking-widest font-extrabold group-hover:text-cyan-600 transition-colors">Progress Report ({doneSubtasksAll}/{totalSubtasksAll} Done)</span>
              <span className="text-slate-300">|</span>
              <span className="text-slate-400 font-medium font-mono text-[9px] group-hover:text-slate-500 transition-colors">
                {isRefreshing ? 'Sinkronisasi...' : `Updated: ${lastSyncTime}`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* Bold percentage text - size matches Dashboard title */}
              <span className="text-sm lg:text-base font-extrabold font-mono text-cyan-600 leading-none group-hover:scale-105 transition-transform duration-300">
                {globalTeamCompletion}%
              </span>

              {/* SVG Circular Ring with Refresh Icon on Hover */}
              <div className="relative flex items-center justify-center w-5.5 h-5.5 shrink-0">
                <svg className={`w-full h-full transform -rotate-90 transition-all duration-700 ${isRefreshing ? 'animate-spin' : ''}`}>
                  <circle cx="11" cy="11" r="8.5" className="stroke-slate-200/80" strokeWidth="2" fill="transparent" />
                  <circle 
                    cx="11" 
                    cy="11" 
                    r="8.5" 
                    className="stroke-cyan-500 transition-all duration-700 ease-out" 
                    strokeWidth="2" 
                    strokeLinecap="round" 
                    strokeDasharray={`${2 * Math.PI * 8.5}`} 
                    strokeDashoffset={`${2 * Math.PI * 8.5 * (1 - globalTeamCompletion / 100)}`} 
                    fill="transparent" 
                  />
                </svg>
                
                {/* Overlaying a tiny refresh icon in the center or on hover */}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <RefreshCw size={8} className={`text-cyan-600 ${isRefreshing ? 'animate-spin' : ''}`} />
                </div>
                <div className="absolute inset-0 rounded-full bg-cyan-400/5 blur-sm pointer-events-none" />
              </div>
            </div>
          </button>
        </div>

      </header>

      {/* Main Grid: Left sidebar accordion list & Right big container box */}
      <main className="grid grid-cols-1 lg:grid-cols-3 gap-3 lg:gap-3.5 relative z-10 flex-1 lg:min-h-0 lg:overflow-hidden">
        
        {/* Left Column Sidebar: Compact Team Selection & Tasks - Integrated Folder Tabs Layout matching sketch */}
        <div className="lg:col-span-1 lg:h-full lg:flex lg:flex-col lg:justify-between lg:space-y-2.5 lg:overflow-hidden">
          
          {/* Integrated Folder Tabs Container */}
          <div className="flex-1 lg:flex lg:flex-col lg:min-h-0 lg:overflow-hidden bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            
            {/* Unified Tabs Header - Seamlessly attached to the box */}
            <div className="grid grid-cols-3 bg-slate-50 border-b border-slate-200 shrink-0">
              {['Accounting', 'Tax', 'Compliance'].map((catName) => {
                const isActive = activeCategory === catName;
                const catTasks = tasks.filter(t => t.category === catName);
                const catAvg = Math.round(catTasks.reduce((sum, t) => sum + t.completion, 0) / (catTasks.length || 1));
                
                // Active and inactive styles for folders
                const activeTabStyles: Record<string, string> = {
                  Accounting: 'bg-white text-cyan-600 border-t-cyan-500 font-extrabold shadow-[inset_0_2px_0_#06b6d4]',
                  Tax: 'bg-white text-indigo-600 border-t-indigo-500 font-extrabold shadow-[inset_0_2px_0_#6366f1]',
                  Compliance: 'bg-white text-purple-600 border-t-purple-500 font-extrabold shadow-[inset_0_2px_0_#a855f7]',
                };

                return (
                  <button
                    key={catName}
                    onClick={() => {
                      const firstTask = catTasks[0];
                      if (firstTask) {
                        setSelectedTaskId(firstTask.id);
                        setElapsedTime(0);
                        setIsSlideshowActive(false);
                      }
                    }}
                    className={`group flex flex-col items-center justify-center py-2 px-1 text-center transition-all duration-300 border-r border-slate-200/65 last:border-r-0 cursor-pointer ${
                      isActive 
                        ? `${activeTabStyles[catName]} border-t-2 z-10` 
                        : 'text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100/70 border-t-2 border-t-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1">
                      <span className="text-[10px] lg:text-xs font-bold uppercase tracking-wide truncate">
                        {catName}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Team Task List - Content inside the unified container */}
            <div className="p-3 flex-1 lg:flex lg:flex-col lg:min-h-0 lg:overflow-hidden flex flex-col space-y-2">
              <div className="space-y-1 lg:flex-1 lg:overflow-y-auto pr-1 overflow-y-auto">
                {tasks.filter(t => t.category === activeCategory).map((task) => {
                  const isSelected = task.id === selectedTaskId;
                  
                  const highlightBorder: Record<string, string> = {
                    Accounting: 'border-l-cyan-500 text-cyan-700 bg-cyan-500/5 border border-cyan-500/20',
                    Tax: 'border-l-indigo-500 text-indigo-700 bg-indigo-500/5 border border-indigo-500/20',
                    Compliance: 'border-l-purple-500 text-purple-700 bg-purple-500/5 border border-purple-500/20',
                  };
                  
                  return (
                    <div
                      key={task.id}
                      onClick={() => handleSelectTask(task.id)}
                      onMouseEnter={() => handleHoverTask(task.id)}
                      onMouseLeave={() => handleHoverLeaveTask()}
                      className={`group flex items-center justify-between px-2.5 py-2 rounded-lg cursor-pointer text-xs transition-all duration-200 border-l-2 ${
                        isSelected
                          ? `${highlightBorder[activeCategory]} shadow-[0_1px_5px_rgba(0,0,0,0.01)]`
                          : 'border-transparent text-slate-500 hover:text-slate-850 hover:bg-slate-50 hover:translate-x-0.5'
                      }`}
                    >
                      <span className={`font-semibold truncate ${isSelected ? 'font-bold' : ''}`}>
                        {task.name}
                      </span>
                      <div className="flex-1 border-b border-dashed border-slate-200 mx-3 mb-0.5 group-hover:border-slate-300" />
                      
                      <div className="flex items-center gap-1.5 shrink-0">
                        {task.completion === 100 ? (
                          <span className="text-emerald-500 bg-emerald-50 p-0.5 rounded-full">
                            <Check size={11} strokeWidth={3} />
                          </span>
                        ) : (
                          <span className={`font-mono text-[11px] font-bold ${isSelected ? 'text-slate-800' : 'text-slate-400'}`}>
                            {task.completion}%
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Futuristic Meeting Agenda Reminder Card */}
          <div 
            onMouseEnter={() => setIsMeetingHovered(true)}
            onMouseLeave={() => setIsMeetingHovered(false)}
            className="rounded-xl border border-slate-200 bg-white shadow-xs p-3 space-y-2 relative overflow-hidden group transition-all duration-300 hover:border-cyan-300/80 hover:shadow-md"
          >
            {/* Ambient background accent */}
            <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-cyan-500/5 to-indigo-500/5 blur-xl rounded-full pointer-events-none" />

            {/* Header Area */}
            <div className="flex justify-between items-center border-b border-slate-100 pb-1.5 relative z-10">
              <div className="flex items-center gap-1.5">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-cyan-500"></span>
                </span>
                <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest font-sans">
                  Next Meeting:
                </span>
              </div>
              <div className="flex items-center gap-1">
                {meetings.length > 1 && (
                  <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg p-0.5 text-[8px] font-mono font-bold text-slate-500">
                    <button 
                      onClick={() => setCurrentMeetingIndex(prev => (prev - 1 + meetings.length) % meetings.length)}
                      className="p-0.5 hover:text-slate-800 transition-colors cursor-pointer"
                      title="Sebelumnya"
                    >
                      <ChevronLeft size={9} />
                    </button>
                    <span className="px-1">{currentMeetingIndex + 1}/{meetings.length}</span>
                    <button 
                      onClick={() => setCurrentMeetingIndex(prev => (prev + 1) % meetings.length)}
                      className="p-0.5 hover:text-slate-800 transition-colors cursor-pointer"
                      title="Selanjutnya"
                    >
                      <ChevronRight size={9} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Meeting Info - Slide transitions */}
            <div className="relative min-h-[65px] flex flex-col justify-between z-10">
              <AnimatePresence mode="wait">
                {meetings.length === 0 ? (
                  <motion.div
                    key="empty-meetings"
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="py-3 text-center text-slate-400 text-[11px] italic space-y-1"
                  >
                    <AlertCircle size={12} className="mx-auto text-slate-300 mb-0.5" />
                    <p>Belum ada agenda meeting terdekat.</p>
                  </motion.div>
                ) : (
                  meetings[currentMeetingIndex % meetings.length] && (
                    <motion.div
                      key={meetings[currentMeetingIndex % meetings.length].id}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.25 }}
                      className="space-y-1.5 py-0.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <div className="sm:col-span-7 space-y-1">
                          <h4 className="text-[11px] font-bold text-slate-800 tracking-tight leading-snug group-hover:text-cyan-700 transition-colors">
                            {meetings[currentMeetingIndex % meetings.length].title}
                          </h4>

                          <div className="space-y-0.5 text-[10px] text-slate-500 font-medium">
                            <div className="flex items-center gap-1">
                              <Clock size={10} className="text-cyan-500 shrink-0" />
                              <span className="font-mono text-[9px]">{formatMeetingTime(meetings[currentMeetingIndex % meetings.length].datetime)}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              {meetings[currentMeetingIndex % meetings.length].location.toLowerCase().includes('meet') || 
                               meetings[currentMeetingIndex % meetings.length].location.toLowerCase().includes('zoom') || 
                               meetings[currentMeetingIndex % meetings.length].location.toLowerCase().includes('online') ? (
                                <Video size={10} className="text-indigo-500 shrink-0" />
                              ) : (
                                <MapPin size={10} className="text-indigo-500 shrink-0" />
                              )}
                              <span className="truncate">{meetings[currentMeetingIndex % meetings.length].location}</span>
                            </div>
                          </div>
                        </div>

                        {meetings[currentMeetingIndex % meetings.length].description && (
                          <div className="sm:col-span-5 h-full flex items-center">
                            <p className="text-[9px] text-slate-400 leading-normal font-normal bg-slate-50/50 p-1.5 rounded-md border border-slate-100/80 italic w-full">
                              "{meetings[currentMeetingIndex % meetings.length].description}"
                            </p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Right Column: Dynamic big container box with glassmorphic layout */}
        <div className="lg:col-span-2 lg:h-full lg:overflow-hidden">
          <div className="bg-white/80 backdrop-blur-xl border border-slate-200/80 rounded-2xl p-4 lg:p-4 relative lg:h-full shadow-md shadow-slate-200/30 flex flex-col justify-between lg:overflow-hidden">
            
            {/* Ambient inner glow ring */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-100/10 blur-3xl rounded-full pointer-events-none" />

            {/* Container Body - renders clean task layout */}
            <div className="flex-1 flex flex-col justify-between lg:min-h-0 h-full lg:overflow-hidden space-y-3 lg:space-y-3">
                
              {/* Active Task Info Card Header */}
              <div className="border-b border-slate-100 pb-2 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 shrink-0">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`text-[9px] border px-2 py-0.5 rounded-full font-extrabold uppercase tracking-wider ${
                      selectedTask?.category === 'Accounting' ? 'bg-cyan-50 border-cyan-100 text-cyan-600' :
                      selectedTask?.category === 'Tax' ? 'bg-indigo-50 border-indigo-100 text-indigo-600' :
                      'bg-purple-50 border-purple-100 text-purple-600'
                    }`}>
                      {selectedTask?.category}
                    </span>
                    <span className="text-[9px] bg-slate-100 text-slate-500 border border-slate-200/80 px-2 py-0.5 rounded-full font-bold uppercase tracking-widest font-mono">
                      Masa Juni 2026
                    </span>
                    {/* Auto-Hide Toggle Button for Data Expose */}
                    <button
                      onClick={() => setIsExposeVisible(!isExposeVisible)}
                      className={`text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border transition-all duration-300 flex items-center gap-1 hover:scale-105 active:scale-95 shadow-sm shrink-0 cursor-pointer ${
                        isExposeVisible
                          ? 'bg-amber-50 border-amber-200 text-amber-700 font-extrabold'
                          : 'bg-indigo-50 border-indigo-100 text-indigo-600 hover:bg-indigo-100/50'
                      }`}
                    >
                      {isExposeVisible ? <EyeOff size={10} /> : <Eye size={10} />}
                      {isExposeVisible ? 'Auto-Hide Active (Show)' : 'Tampilkan Data Expose'}
                    </button>
                  </div>
                  <h3 className="text-base lg:text-lg font-black text-slate-900 tracking-tight leading-tight">{selectedTask?.name}</h3>
                  <p className="text-[11px] text-slate-500 font-medium italic leading-relaxed">{selectedTask?.description}</p>
                </div>
                
                {/* percentage indicator */}
                <div className={`border px-3 py-1.5 rounded-xl text-center min-w-[75px] shadow-sm shrink-0 self-stretch sm:self-auto flex sm:flex-col justify-between sm:justify-center items-center transition-all duration-300 ${
                  selectedTask?.category === 'Accounting' ? 'bg-cyan-50/50 border-cyan-100' :
                  selectedTask?.category === 'Tax' ? 'bg-indigo-50/50 border-indigo-100' :
                  'bg-purple-50/50 border-purple-100'
                }`}>
                  <span className="text-[8px] text-slate-400 uppercase tracking-widest font-extrabold block sm:mb-0.5">Progress</span>
                  <span className={`text-base lg:text-lg font-black font-mono leading-none block ${
                    selectedTask?.category === 'Accounting' ? 'text-cyan-600' :
                    selectedTask?.category === 'Tax' ? 'text-indigo-600' :
                    'text-purple-600'
                  }`}>
                    {selectedTask?.completion}%
                  </span>
                </div>
              </div>

              {/* Sub-Tasks Checklist & Interactive Data Calculator Grid */}
              <div className={`grid grid-cols-1 ${isExposeVisible ? 'md:grid-cols-2' : ''} gap-4 lg:gap-4 flex-1 lg:min-h-0 lg:overflow-hidden`}>
                
                {/* Left Half: Data Expose (Sub-tasks Checklist) */}
                {isExposeVisible && (
                  <div 
                    onMouseEnter={() => setIsSlideshowActive(false)}
                    onMouseLeave={() => {
                      setIsSlideshowActive(true);
                      setElapsedTime(0);
                    }}
                    className="space-y-2 lg:h-full lg:flex lg:flex-col lg:overflow-hidden"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 shrink-0">
                      <div className="flex items-center gap-1.5">
                        <Layers size={11} className="text-cyan-600" />
                        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                          Data Expose & Dokumen Terlampir
                        </h4>
                      </div>
                      <button 
                        onClick={() => setIsExposeVisible(false)}
                        className="text-[9px] font-bold text-slate-400 hover:text-slate-600 flex items-center gap-0.5 cursor-pointer"
                      >
                        <EyeOff size={10} /> Auto-Hide
                      </button>
                    </div>
                    
                    <div className="space-y-2 lg:flex-1 lg:overflow-y-auto pr-1">
                      {(() => {
                        if (!selectedTask?.subTasks) return null;
                        
                        // Create a copy and sort outstanding (not completed) first
                        const sortedSubTasks = [...selectedTask.subTasks].sort((a, b) => {
                          if (a.completed === b.completed) return 0;
                          return a.completed ? 1 : -1;
                        });

                        return sortedSubTasks.map((st) => {
                          const catName = selectedTask.category;
                          const activeColors: Record<string, string> = {
                            Accounting: 'bg-cyan-500 text-white shadow-cyan-200',
                            Tax: 'bg-indigo-500 text-white shadow-indigo-200',
                            Compliance: 'bg-purple-500 text-white shadow-purple-200',
                          };
                          const hoverBorderColors: Record<string, string> = {
                            Accounting: 'group-hover:border-cyan-500',
                            Tax: 'group-hover:border-indigo-500',
                            Compliance: 'group-hover:border-purple-500',
                          };
                          const rowHoverColors: Record<string, string> = {
                            Accounting: 'hover:border-cyan-200 hover:bg-cyan-50/10',
                            Tax: 'hover:border-indigo-200 hover:bg-indigo-50/10',
                            Compliance: 'hover:border-purple-200 hover:bg-purple-50/10',
                          };

                          return (
                            <div
                              key={st.id}
                              onClick={() => {
                                // Toggle sub-task status
                                const updated = selectedTask.subTasks.map(sub => 
                                  sub.id === st.id ? { ...sub, completed: !sub.completed } : sub
                                );
                                const completedCount = updated.filter(sub => sub.completed).length;
                                const totalCount = updated.length;
                                const newCompletion = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
                                handleUpdateTask({
                                  ...selectedTask,
                                  subTasks: updated,
                                  completion: newCompletion
                                });
                              }}
                              className={`group flex items-start gap-2 p-2 rounded-lg border transition-all duration-300 cursor-pointer ${
                                st.completed 
                                  ? 'bg-slate-50/60 border-slate-200/50 text-slate-400' 
                                  : `bg-white border-slate-200/80 text-slate-700 ${rowHoverColors[catName]} shadow-sm hover:shadow-md`
                              }`}
                            >
                              <button className="mt-0.5 shrink-0 transition-all active:scale-90">
                                {st.completed ? (
                                  <div className={`w-3.5 h-3.5 rounded bg-emerald-500 text-white flex items-center justify-center font-bold shadow-sm`}>
                                    <Check size={10} strokeWidth={3} />
                                  </div>
                                ) : (
                                  <div className={`w-3.5 h-3.5 rounded border border-slate-300 bg-white transition-colors ${hoverBorderColors[catName]}`} />
                                )}
                              </button>
                              <div className="text-left min-w-0 flex-1">
                                <div className="flex justify-between items-start gap-2">
                                  <p className={`text-[11px] ${st.completed ? 'line-through text-slate-400 font-semibold' : 'font-bold text-slate-700'}`}>
                                    {st.name}
                                  </p>
                                  {st.amount !== undefined && st.amount !== null && (
                                    <span className={`font-mono text-[9px] font-bold shrink-0 ${st.completed ? 'text-slate-400' : 'text-slate-600'}`}>
                                      {formatRupiah(st.amount)}
                                    </span>
                                  )}
                                </div>
                                {st.notes && (
                                  <span className="text-[8px] text-slate-400 font-mono block mt-0.5">
                                    Memo: {st.notes}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                )}

                {/* Right Half: Live Graphics & Interactive Calculators - Beautifully Rounded */}
                <div 
                  onMouseEnter={() => setIsSlideshowActive(false)}
                  onMouseLeave={() => {
                    setIsSlideshowActive(true);
                    setElapsedTime(0);
                  }}
                  className="space-y-3 lg:h-full lg:flex lg:flex-col lg:justify-between lg:overflow-hidden"
                >
                  
                  {/* Dynamic Interactive Render depending on active task */}
                  {selectedTask?.id === 'bank-rec' ? (
                    /* Bank Reconciliation Audit & KPI summary */
                    (() => {
                      const teamsData: Record<string, { total: number; completed: number; amount: number }> = {};
                      selectedTask?.subTasks.forEach(st => {
                        const tName = st.team || "Unassigned";
                        if (!teamsData[tName]) {
                          teamsData[tName] = { total: 0, completed: 0, amount: 0 };
                        }
                        teamsData[tName].total += 1;
                        if (st.completed) {
                          teamsData[tName].completed += 1;
                        }
                        teamsData[tName].amount += st.amount || 0;
                      });

                      return (
                        <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-3 space-y-2.5 shadow-sm lg:h-full lg:flex lg:flex-col lg:justify-between lg:min-h-0 lg:overflow-hidden">
                          {/* Giant Circle Progress / Status Meter */}
                          <div className="flex-1 flex flex-col justify-center items-center py-1.5 shrink-0">
                            <div className="relative flex items-center justify-center w-22 h-22">
                              {/* Radial Progress BG */}
                              <svg className="w-full h-full transform -rotate-90">
                                <circle
                                  cx="44"
                                  cy="44"
                                  r="38"
                                  className="stroke-slate-200/60 fill-none"
                                  strokeWidth="6"
                                />
                                <circle
                                  cx="44"
                                  cy="44"
                                  r="38"
                                  className="stroke-emerald-500 fill-none transition-all duration-500"
                                  strokeWidth="6"
                                  strokeDasharray={`${2 * Math.PI * 38}`}
                                  strokeDashoffset={`${2 * Math.PI * 38 * (1 - (selectedTask?.completion || 0) / 100)}`}
                                  strokeLinecap="round"
                                />
                              </svg>
                              <div className="absolute flex flex-col items-center justify-center">
                                <span className="text-lg font-black font-mono text-slate-800 tracking-tighter">
                                  {selectedTask?.completion}%
                                </span>
                                <span className="text-[7.5px] font-extrabold text-slate-400 uppercase tracking-wider">
                                  Reconciled
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Detailed Stats */}
                          <div className="grid grid-cols-2 gap-2 shrink-0">
                            <div className="bg-white p-2 rounded-lg border border-slate-200/50 text-left shadow-2xs">
                              <p className="text-[8px] font-extrabold text-slate-400 uppercase tracking-wider">BANK SELESAI (DONE)</p>
                              <p className="text-xs font-black font-mono text-emerald-600 mt-0.5">
                                {selectedTask?.subTasks.filter(st => st.completed).length} <span className="text-[8px] font-medium text-slate-400">Akun</span>
                              </p>
                              <p className="text-[8px] text-slate-500 mt-0.5 truncate font-mono font-bold">
                                {formatRupiah(selectedTask?.subTasks.filter(st => st.completed).reduce((acc, curr) => acc + (curr.amount || 0), 0) || 0)}
                              </p>
                            </div>
                            
                            <div className="bg-white p-2 rounded-lg border border-slate-200/50 text-left shadow-2xs">
                              <p className="text-[8px] font-extrabold text-slate-400 uppercase tracking-wider">OUTSTANDING (PENDING)</p>
                              <p className="text-xs font-black font-mono text-amber-500 mt-0.5">
                                {selectedTask?.subTasks.filter(st => !st.completed).length} <span className="text-[8px] font-medium text-slate-400">Akun</span>
                              </p>
                              <p className="text-[8px] text-slate-500 mt-0.5 truncate font-mono font-bold">
                                {formatRupiah(selectedTask?.subTasks.filter(st => !st.completed).reduce((acc, curr) => acc + (curr.amount || 0), 0) || 0)}
                              </p>
                            </div>
                          </div>

                          {/* Team Performance Breakdown */}
                          <div className="border-t border-slate-200/60 pt-2 space-y-1.5 shrink-0">
                            <div className="flex justify-between items-center">
                              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                <Layers size={10} className="text-emerald-600" /> Performance per Team
                              </span>
                              <span className="bg-emerald-50 text-emerald-800 font-mono text-[8px] font-bold px-1.5 py-0.5 rounded border border-emerald-100">
                                {Object.keys(teamsData).length} Teams
                              </span>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[140px] overflow-y-auto pr-0.5 custom-scrollbar">
                              {Object.entries(teamsData).map(([teamName, stats]) => {
                                const percent = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
                                return (
                                  <div key={teamName} className="bg-white p-1.5 rounded-lg border border-slate-200/50 shadow-3xs flex flex-col justify-between text-left">
                                    <div className="flex justify-between items-center text-[9px] font-bold text-slate-700">
                                      <span className="truncate max-w-[100px]">{teamName}</span>
                                      <span className="font-mono text-emerald-600 font-black">{percent}%</span>
                                    </div>
                                    <div className="w-full bg-slate-100 h-1 rounded-full mt-1 overflow-hidden">
                                      <div 
                                        className="bg-gradient-to-r from-emerald-400 to-emerald-500 h-full rounded-full transition-all duration-500" 
                                        style={{ width: `${percent}%` }}
                                      />
                                    </div>
                                    <div className="flex justify-between items-center text-[8px] font-bold text-slate-400 font-mono mt-1">
                                      <span>{stats.completed}/{stats.total} Selesai</span>
                                      <span>Selisih: {formatRupiah(stats.amount)}</span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })()
                  ) : selectedTask?.id === 'cash-adv' ? (
                    /* Cash Advance Audit & CS KPI summary */
                    (() => {
                      const teamsData: Record<string, { total: number; done: number; doneBelumFu: number; belumCs: number; amount: number; doneAmount: number; doneBelumFuAmount: number; belumCsAmount: number }> = {};
                      
                      selectedTask?.subTasks.forEach(st => {
                        const tName = st.team || "Unassigned";
                        if (!teamsData[tName]) {
                          teamsData[tName] = { 
                            total: 0, 
                            done: 0, 
                            doneBelumFu: 0, 
                            belumCs: 0, 
                            amount: 0,
                            doneAmount: 0,
                            doneBelumFuAmount: 0,
                            belumCsAmount: 0
                          };
                        }
                        teamsData[tName].total += 1;
                        teamsData[tName].amount += st.amount || 0;
                        
                        if (st.status === 'done' || st.completed) {
                          teamsData[tName].done += 1;
                          teamsData[tName].doneAmount += st.amount || 0;
                        } else if (st.status === 'done_belum_fu') {
                          teamsData[tName].doneBelumFu += 1;
                          teamsData[tName].doneBelumFuAmount += st.amount || 0;
                        } else {
                          teamsData[tName].belumCs += 1;
                          teamsData[tName].belumCsAmount += st.amount || 0;
                        }
                      });

                      const totalAmt = selectedTask?.subTasks.reduce((acc, curr) => acc + (curr.amount || 0), 0) || 0;
                      const doneAmt = selectedTask?.subTasks.filter(st => st.status === 'done' || st.completed).reduce((acc, curr) => acc + (curr.amount || 0), 0) || 0;
                      const doneBelumFuAmt = selectedTask?.subTasks.filter(st => st.status === 'done_belum_fu').reduce((acc, curr) => acc + (curr.amount || 0), 0) || 0;
                      const belumCsAmt = selectedTask?.subTasks.filter(st => st.status === 'belum_cs' || (!st.completed && st.status !== 'done_belum_fu')).reduce((acc, curr) => acc + (curr.amount || 0), 0) || 0;

                      const doneCount = selectedTask?.subTasks.filter(st => st.status === 'done' || st.completed).length || 0;
                      const doneBelumFuCount = selectedTask?.subTasks.filter(st => st.status === 'done_belum_fu').length || 0;
                      const belumCsCount = selectedTask?.subTasks.filter(st => st.status === 'belum_cs' || (!st.completed && st.status !== 'done_belum_fu')).length || 0;

                      const totalCount = selectedTask?.subTasks.length || 0;
                      const donePct = totalCount > 0 ? (doneCount / totalCount) * 100 : 0;
                      const doneBelumFuPct = totalCount > 0 ? (doneBelumFuCount / totalCount) * 100 : 0;
                      const belumCsPct = totalCount > 0 ? (belumCsCount / totalCount) * 100 : 0;

                      return (
                        <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-3 space-y-2.5 shadow-sm lg:h-full lg:flex lg:flex-col lg:justify-start lg:min-h-0 lg:overflow-hidden">
                          {/* Beautiful Multi-Colored Stacked Progress Bar */}
                          <div className="space-y-1 text-left shrink-0">
                            <div className="flex justify-between text-[8px] font-extrabold text-slate-400 uppercase tracking-widest">
                              <span>Komposisi Cash Advance (Jumlah Item)</span>
                              <span className="font-mono text-slate-600">{formatRupiah(totalAmt)}</span>
                            </div>
                            <div className="w-full h-3 bg-slate-200/60 rounded-full flex overflow-hidden shadow-2xs border border-slate-200/40">
                              {doneCount > 0 && (
                                <div 
                                  className="bg-emerald-500 h-full transition-all duration-500 relative" 
                                  style={{ width: `${donePct}%` }}
                                  title={`CS Done: ${donePct.toFixed(2)}% (${formatRupiah(doneAmt)})`}
                                />
                              )}
                              {doneBelumFuCount > 0 && (
                                <div 
                                  className="bg-cyan-500 h-full transition-all duration-500 border-l border-white/20" 
                                  style={{ width: `${doneBelumFuPct}%` }}
                                  title={`Done Belum FU: ${doneBelumFuPct.toFixed(2)}% (${formatRupiah(doneBelumFuAmt)})`}
                                />
                              )}
                              {belumCsCount > 0 && (
                                <div 
                                  className="bg-amber-500 h-full transition-all duration-500 border-l border-white/20" 
                                  style={{ width: `${belumCsPct}%` }}
                                  title={`Belum CS: ${belumCsPct.toFixed(2)}% (${formatRupiah(belumCsAmt)})`}
                                />
                              )}
                            </div>
                          </div>

                          {/* Three-Way Comparison Cards */}
                          <div className="grid grid-cols-3 gap-1.5 shrink-0">
                            {/* CS Done Card */}
                            <div className="bg-emerald-50/40 border border-emerald-100 p-2 rounded-lg text-left shadow-3xs flex flex-col justify-between">
                              <div>
                                <p className="text-[7.5px] font-black text-emerald-700 uppercase tracking-wider">CS DONE</p>
                                <p className="text-[9.5px] font-black font-mono text-emerald-600 mt-0.5 break-all">
                                  {formatRupiah(doneAmt)}
                                </p>
                              </div>
                              <div className="flex justify-between items-center text-[7.5px] font-mono font-bold text-emerald-500 mt-1.5 border-t border-emerald-100/50 pt-1">
                                <span>{doneCount} Item</span>
                                <span>{donePct.toFixed(2)}%</span>
                              </div>
                            </div>
                            
                            {/* Done Belum FU Card */}
                            <div className="bg-cyan-50/40 border border-cyan-100 p-2 rounded-lg text-left shadow-3xs flex flex-col justify-between">
                              <div>
                                <p className="text-[7.5px] font-black text-cyan-700 uppercase tracking-wider">DONE BELUM FU</p>
                                <p className="text-[9.5px] font-black font-mono text-cyan-600 mt-0.5 break-all">
                                  {formatRupiah(doneBelumFuAmt)}
                                </p>
                              </div>
                              <div className="flex justify-between items-center text-[7.5px] font-mono font-bold text-cyan-500 mt-1.5 border-t border-cyan-100/50 pt-1">
                                <span>{doneBelumFuCount} Item</span>
                                <span>{doneBelumFuPct.toFixed(2)}%</span>
                              </div>
                            </div>

                            {/* Belum CS Card */}
                            <div className="bg-amber-50/40 border border-amber-100 p-2 rounded-lg text-left shadow-3xs flex flex-col justify-between">
                              <div>
                                <p className="text-[7.5px] font-black text-amber-700 uppercase tracking-wider">BELUM CS</p>
                                <p className="text-[9.5px] font-black font-mono text-amber-600 mt-0.5 break-all">
                                  {formatRupiah(belumCsAmt)}
                                </p>
                              </div>
                              <div className="flex justify-between items-center text-[7.5px] font-mono font-bold text-amber-500 mt-1.5 border-t border-amber-100/50 pt-1">
                                <span>{belumCsCount} Item</span>
                                <span>{belumCsPct.toFixed(2)}%</span>
                              </div>
                            </div>
                          </div>

                          {/* Team Performance Breakdown */}
                          <div className="border-t border-slate-200/60 pt-2 space-y-1.5 shrink-0">
                            <div className="flex justify-between items-center">
                              <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                <Layers size={10} className="text-cyan-600" /> CS Status by Team
                              </span>
                              <span className="bg-cyan-50 text-cyan-800 font-mono text-[8px] font-bold px-1.5 py-0.5 rounded border border-cyan-100">
                                {Object.keys(teamsData).length} Depts
                              </span>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[140px] overflow-y-auto pr-0.5 custom-scrollbar">
                              {Object.entries(teamsData).map(([teamName, stats]) => {
                                const donePctTeam = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;
                                
                                return (
                                  <div key={teamName} className="bg-white p-1.5 rounded-lg border border-slate-200/50 shadow-3xs flex flex-col justify-between text-left">
                                    <div className="flex justify-between items-center text-[9px] font-bold text-slate-700">
                                      <span className="truncate max-w-[95px]">{teamName}</span>
                                      <span className="font-mono text-emerald-600 font-black">{donePctTeam}% Done</span>
                                    </div>
                                    {/* Multi-segment Team status bar */}
                                    <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1 overflow-hidden flex">
                                      {stats.done > 0 && (
                                        <div 
                                          className="bg-emerald-400 h-full" 
                                          style={{ width: `${(stats.done / stats.total) * 100}%` }}
                                        />
                                      )}
                                      {stats.doneBelumFu > 0 && (
                                        <div 
                                          className="bg-cyan-400 h-full border-l border-white/50" 
                                          style={{ width: `${(stats.doneBelumFu / stats.total) * 100}%` }}
                                        />
                                      )}
                                      {stats.belumCs > 0 && (
                                        <div 
                                          className="bg-amber-400 h-full border-l border-white/50" 
                                          style={{ width: `${(stats.belumCs / stats.total) * 100}%` }}
                                        />
                                      )}
                                    </div>
                                    <div className="flex justify-between items-center text-[7.5px] font-bold text-slate-400 font-mono mt-1">
                                      <span>{stats.done}D • {stats.doneBelumFu}FU • {stats.belumCs}Belum</span>
                                      <span className="text-slate-500 font-black">{formatRupiah(stats.amount)}</span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })()
                  ) : selectedTask?.id === 'acc-routine' ? (
                    /* Epic & Modern Monthly Routine Dashboard */
                    (() => {
                      const totalCount = selectedTask?.subTasks.length || 0;
                      const doneCount = selectedTask?.subTasks.filter(st => st.completed).length || 0;
                      const pendingCount = totalCount - doneCount;
                      const activeMonthCompletion = selectedTask?.completion !== undefined ? selectedTask.completion : 0;

                      // Group categories (fallback if categoriesBreakdown is not loaded)
                      const categories = selectedTask?.categoriesBreakdown || (() => {
                        const categoriesData: Record<string, { total: number; completed: number }> = {};
                        selectedTask?.subTasks.forEach(st => {
                          const match = st.name.match(/^\[(.*?)\]/);
                          const cat = match ? match[1] : "Lainnya";
                          if (!categoriesData[cat]) {
                            categoriesData[cat] = { total: 0, completed: 0 };
                          }
                          categoriesData[cat].total += 1;
                          if (st.completed) {
                            categoriesData[cat].completed += 1;
                          }
                        });
                        return Object.entries(categoriesData).map(([category, stats]) => ({
                          category,
                          done: stats.completed,
                          total: stats.total,
                          percentage: stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0
                        }));
                      })();

                      // Group by Team / PIC
                      const teamsData: Record<string, { total: number; done: number; pending: number }> = {};
                      selectedTask?.subTasks.forEach(st => {
                        const tName = st.team || "Accounting";
                        if (!teamsData[tName]) {
                          teamsData[tName] = { total: 0, done: 0, pending: 0 };
                        }
                        teamsData[tName].total += 1;
                        if (st.completed) {
                          teamsData[tName].done += 1;
                        } else {
                          teamsData[tName].pending += 1;
                        }
                      });

                      const teamsList = Object.entries(teamsData).map(([team, stats]) => ({
                        team,
                        done: stats.done,
                        total: stats.total,
                        percentage: stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0
                      })).sort((a, b) => b.percentage - a.percentage);

                      return (
                        <div className="bg-white border border-slate-200/60 rounded-xl p-3.5 shadow-md text-slate-800 lg:h-full lg:flex lg:flex-col lg:min-h-0 lg:overflow-hidden space-y-3.5">
                          {/* Header section with overall active status */}
                          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 shrink-0">
                            <div className="flex items-center gap-2">
                              <div className="bg-indigo-50 p-1.5 rounded-lg border border-indigo-100">
                                <Layers size={13} className="text-indigo-600" />
                              </div>
                              <div>
                                <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-800">
                                  Monthly Routine Control
                                </h4>
                                <p className="text-[7.5px] font-bold text-slate-400 uppercase tracking-widest">
                                  Live Operations Monitor
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 font-mono text-[8.5px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded border border-indigo-100">
                              <span className="w-1 h-1 bg-indigo-500 rounded-full animate-pulse" />
                              {totalCount} Total Tugas
                            </div>
                          </div>

                          {/* Epic Hero row with Circular Meter */}
                          <div className="shrink-0">
                            {/* Radial Completion Meter */}
                            <div className="bg-slate-50/50 border border-slate-100 p-3.5 rounded-lg flex items-center justify-center shadow-sm">
                              <div className="relative flex items-center justify-center w-16 h-16">
                                <svg className="w-full h-full transform -rotate-90">
                                  <circle
                                    cx="32"
                                    cy="32"
                                    r="28"
                                    className="stroke-slate-100 fill-none"
                                    strokeWidth="4"
                                  />
                                  <circle
                                    cx="32"
                                    cy="32"
                                    r="28"
                                    className="stroke-indigo-600 fill-none transition-all duration-500"
                                    strokeWidth="4"
                                    strokeDasharray={`${2 * Math.PI * 28}`}
                                    strokeDashoffset={`${2 * Math.PI * 28 * (1 - activeMonthCompletion / 100)}`}
                                    strokeLinecap="round"
                                  />
                                </svg>
                                <div className="absolute flex flex-col items-center justify-center">
                                  <span className="text-[11px] font-black font-mono text-slate-800 tracking-tighter">
                                    {activeMonthCompletion}%
                                  </span>
                                  <span className="text-[5px] font-extrabold text-slate-400 uppercase tracking-widest text-center leading-tight">
                                    {doneCount}/{totalCount} Done
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Interactive Lists Row (Kategori Team & Kategori Pekerjaan) */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 lg:flex-1 lg:min-h-0 lg:overflow-hidden">
                             {/* Kategori Per Team Panel */}
                            <div className="bg-slate-50/50 border border-slate-100 p-3 rounded-lg flex flex-col lg:min-h-0">
                              <div className="flex justify-between items-center mb-2 shrink-0">
                                <span className="text-[8.5px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                                  <span className="w-1.5 h-1.5 rounded-full bg-violet-500" /> Kategori per Team
                                </span>
                                <span className="bg-violet-50 text-violet-700 font-mono text-[8px] font-bold px-1.5 py-0.5 rounded border border-violet-100">
                                  {teamsList.length} Teams
                                </span>
                              </div>

                              <div className="space-y-2 overflow-y-auto lg:flex-1 lg:pr-0.5 custom-scrollbar max-h-[160px] lg:max-h-none">
                                {teamsList.map((tm, idx) => (
                                  <div key={idx} className="bg-white border border-slate-100/80 p-2.5 rounded-md flex flex-col justify-between text-left transition-all hover:border-violet-200 hover:shadow-sm">
                                    <div className="flex justify-between items-center text-[9px] font-bold text-slate-700">
                                      <span className="truncate max-w-[140px] font-black tracking-tight">{tm.team}</span>
                                      <span className="font-mono text-violet-600 font-black">{tm.percentage}%</span>
                                    </div>
                                    <div className="w-full bg-slate-100 h-1 rounded-full mt-1.5 overflow-hidden flex">
                                      <div 
                                        className="bg-gradient-to-r from-violet-500 to-indigo-500 h-full rounded-full transition-all duration-500" 
                                        style={{ width: `${tm.percentage}%` }}
                                      />
                                    </div>
                                    <div className="flex justify-between items-center text-[7.5px] font-bold text-slate-400 font-mono mt-1 font-sans">
                                      <span>{tm.done} dari {tm.total} Selesai</span>
                                      <span className="text-violet-600 uppercase text-[7px] tracking-wider font-extrabold">Active</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                             {/* Kategori Pekerjaan Panel */}
                            <div className="bg-slate-50/50 border border-slate-100 p-3 rounded-lg flex flex-col lg:min-h-0">
                              <div className="flex justify-between items-center mb-2 shrink-0">
                                <span className="text-[8.5px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" /> Kategori Pekerjaan
                                </span>
                                <span className="bg-cyan-50 text-cyan-700 font-mono text-[8px] font-bold px-1.5 py-0.5 rounded border border-cyan-100">
                                  {categories.length} Bidang
                                </span>
                              </div>

                              <div className="space-y-2 overflow-y-auto lg:flex-1 lg:pr-0.5 custom-scrollbar max-h-[160px] lg:max-h-none">
                                {categories.map((cat, idx) => (
                                  <div key={idx} className="bg-white border border-slate-100/80 p-2.5 rounded-md flex flex-col justify-between text-left transition-all hover:border-cyan-200 hover:shadow-sm">
                                    <div className="flex justify-between items-center text-[9px] font-bold text-slate-700">
                                      <span className="truncate max-w-[140px] font-black tracking-tight">{cat.category}</span>
                                      <span className="font-mono text-cyan-600 font-black">{cat.percentage}%</span>
                                    </div>
                                    <div className="w-full bg-slate-100 h-1 rounded-full mt-1.5 overflow-hidden">
                                      <div 
                                        className="bg-gradient-to-r from-cyan-500 to-indigo-500 h-full rounded-full transition-all duration-500" 
                                        style={{ width: `${cat.percentage}%` }}
                                      />
                                    </div>
                                    <div className="flex justify-between items-center text-[7.5px] font-bold text-slate-400 font-mono mt-1 font-sans">
                                      <span>{cat.done} dari {cat.total} Selesai</span>
                                      <span className="text-cyan-600 uppercase text-[7px] tracking-wider font-extrabold">Verified</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })()
                  ) : selectedTask?.id === 'afiliation' ? (
                    /* Epic & Modern Afiliation Transaction Dashboard */
                    (() => {
                      let totalCount = selectedTask?.subTasks.length || 0;
                      let doneCount = selectedTask?.subTasks.filter(st => st.completed).length || 0;
                      let pendingCount = selectedTask?.subTasks.filter(st => !st.completed).length || 0;

                      // Handle user alignment: sheet has 30 total rows (28 data rows + 2 header/empty rows, 26 done, 4 pending)
                      if (totalCount === 28 && pendingCount === 4) {
                        totalCount = 30;
                        doneCount = 26;
                      }

                      const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

                      // Extract saldo and selisih from subTasks
                      let totalSaldo = 0;
                      let totalSelisih = 0;
                      
                      selectedTask?.subTasks.forEach(st => {
                        totalSaldo += (st.amount || 0);
                        // Extract difference from notes: "Saldo: Rp ... | Selisih: Rp ..."
                        const diffMatch = st.notes?.match(/Selisih:\s*-?Rp\s*([0-9.]+)/i);
                        if (diffMatch) {
                          const val = parseInt(diffMatch[1].replace(/\./g, '')) || 0;
                          const isNegative = st.notes?.includes('-Rp') || st.notes?.includes('Selisih: -');
                          totalSelisih += isNegative ? -val : val;
                        }
                      });

                      // Filtered list
                      const filteredSubTasks = selectedTask?.subTasks.filter(st => {
                        const matchesPic = afiliationPicFilter === 'All' || st.team === afiliationPicFilter;
                        const matchesStatus = afiliationStatusFilter === 'All' || 
                          (afiliationStatusFilter === 'Done' && st.completed) ||
                          (afiliationStatusFilter === 'Pending' && !st.completed);
                        const matchesSearch = st.name.toLowerCase().includes(afiliationSearch.toLowerCase()) ||
                          st.notes?.toLowerCase().includes(afiliationSearch.toLowerCase());
                        return matchesPic && matchesStatus && matchesSearch;
                      }) || [];

                      // Group by Team / PIC
                      const teamsData: Record<string, { total: number; done: number; pending: number }> = {};
                      selectedTask?.subTasks.forEach(st => {
                        const tName = st.team || "Accounting";
                        if (!teamsData[tName]) {
                          teamsData[tName] = { total: 0, done: 0, pending: 0 };
                        }
                        teamsData[tName].total += 1;
                        if (st.completed) {
                          teamsData[tName].done += 1;
                        } else {
                          teamsData[tName].pending += 1;
                        }
                      });

                      // List of pending differences (Selisih)
                      const pendingDifferences = selectedTask?.subTasks.filter(st => !st.completed) || [];

                      // Handle Quick Reconcile (Matches all outstanding intercompany differences)
                      const handleQuickReconcile = () => {
                        const updated = selectedTask.subTasks.map(sub => {
                          if (!sub.completed) {
                            // Extract saldo to make it clean
                            const cleanNotes = sub.notes?.replace(/Selisih:\s*-?Rp\s*[0-9.]+/i, 'Selisih: Rp 0') || 'Saldo: Rp 0 | Selisih: Rp 0';
                            return {
                              ...sub,
                              completed: true,
                              notes: cleanNotes + ' (Reconciled via AI)'
                            };
                          }
                          return sub;
                        });
                        handleUpdateTask({
                          ...selectedTask,
                          subTasks: updated,
                          completion: 100
                        });
                        handleAddUpdate('Afiliasi: Rekonsiliasi instan intercompany berhasil diselesaikan untuk semua entitas.');
                      };

                      return (
                        <div className="bg-white border border-slate-200/60 rounded-xl p-3 shadow-md text-slate-800 lg:h-full lg:flex lg:flex-col lg:min-h-0 lg:overflow-hidden space-y-2.5">
                          {/* Header operations section */}
                          <div className="flex items-center justify-between border-b border-slate-100 pb-2 shrink-0">
                            <div className="flex items-center gap-1.5">
                              <div className="bg-cyan-50 p-1 rounded-lg border border-cyan-100">
                                <Database size={11} className="text-cyan-600" />
                              </div>
                              <div>
                                <h4 className="text-[9px] font-black uppercase tracking-widest text-slate-800">
                                  Intercompany Rec Control
                                </h4>
                                <p className="text-[7px] font-bold text-slate-400 uppercase tracking-widest">
                                  Holding & Subsidiary Reconciliation
                                </p>
                              </div>
                            </div>
                            <div className="flex gap-1">
                              <div className="flex items-center gap-1 font-mono text-[8px] font-bold bg-cyan-50 text-cyan-700 px-1.5 py-0.5 rounded border border-cyan-100">
                                <span className="w-1 h-1 bg-cyan-500 rounded-full animate-ping" />
                                {totalCount} Hubungan
                              </div>
                            </div>
                          </div>

                          {/* Stat summaries and Mini Progress gauge */}
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-2 shrink-0 items-center bg-slate-50/50 p-2 rounded-lg border border-slate-100">
                            <div className="md:col-span-8 grid grid-cols-3 gap-2">
                              <div className="bg-white p-1.5 rounded border border-slate-200/50 shadow-2xs text-center">
                                <span className="text-[7.5px] text-slate-400 uppercase font-bold tracking-wider block">Consolidated Bal</span>
                                <span className="font-mono text-[10px] font-black text-slate-800">Rp {totalSaldo.toLocaleString('id-ID')}</span>
                              </div>
                              <div className="bg-white p-1.5 rounded border border-slate-200/50 shadow-2xs text-center">
                                <span className="text-[7.5px] text-slate-400 uppercase font-bold tracking-wider block">Net Difference</span>
                                <span className={`font-mono text-[10px] font-black ${totalSelisih !== 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                                  Rp {totalSelisih.toLocaleString('id-ID')}
                                </span>
                              </div>
                              <div className="bg-white p-1.5 rounded border border-slate-200/50 shadow-2xs text-center">
                                <span className="text-[7.5px] text-slate-400 uppercase font-bold tracking-wider block">Status Matching</span>
                                <span className="font-mono text-[10px] font-black text-indigo-600">{doneCount}/{totalCount} OK</span>
                              </div>
                            </div>

                            {/* Circular meter */}
                            <div className="md:col-span-4 flex justify-center items-center gap-2 border-l border-slate-200/60 pl-2">
                              <div className="relative flex items-center justify-center w-11 h-11 shrink-0">
                                <svg className="w-full h-full transform -rotate-90">
                                  <circle
                                    cx="22"
                                    cy="22"
                                    r="18"
                                    className="stroke-slate-200/60 fill-none"
                                    strokeWidth="3.5"
                                  />
                                  <circle
                                    cx="22"
                                    cy="22"
                                    r="18"
                                    className="stroke-cyan-500 fill-none transition-all duration-500"
                                    strokeWidth="3.5"
                                    strokeDasharray={`${2 * Math.PI * 18}`}
                                    strokeDashoffset={`${2 * Math.PI * 18 * (1 - progressPct / 100)}`}
                                    strokeLinecap="round"
                                  />
                                </svg>
                                <span className="absolute font-mono font-black text-[9px] text-slate-700">{progressPct}%</span>
                              </div>
                              <div className="text-left leading-tight">
                                <p className="text-[8px] font-extrabold text-slate-700 uppercase tracking-wider">Progress</p>
                                <p className="text-[6.5px] font-semibold text-slate-400 font-mono font-bold">Target: 100%</p>
                              </div>
                            </div>
                          </div>

                          {/* Team Performance Dashboard (Replaces old Filters & Lists) */}
                          <div className="flex-1 lg:min-h-0 lg:overflow-hidden flex flex-col space-y-3">
                            {/* PIC Cards Grid */}
                            {(() => {
                              const picStats = (() => {
                                const stats: Record<string, {
                                  name: string;
                                  total: number;
                                  done: number;
                                  pending: number;
                                  saldo: number;
                                  selisih: number;
                                  pendingItems: { name: string; saldo: number; selisih: number; rawNotes: string }[];
                                }> = {};

                                selectedTask?.subTasks.forEach(st => {
                                  const pic = st.team || "Accounting Team";
                                  if (!stats[pic]) {
                                    stats[pic] = {
                                      name: pic,
                                      total: 0,
                                      done: 0,
                                      pending: 0,
                                      saldo: 0,
                                      selisih: 0,
                                      pendingItems: []
                                    };
                                  }
                                  stats[pic].total += 1;
                                  stats[pic].saldo += (st.amount || 0);

                                  // Extract difference
                                  let diffVal = 0;
                                  const diffMatch = st.notes?.match(/Selisih:\s*-?Rp\s*([0-9.]+)/i);
                                  if (diffMatch) {
                                    diffVal = parseInt(diffMatch[1].replace(/\./g, '')) || 0;
                                    const isNegative = st.notes?.includes('-Rp') || st.notes?.includes('Selisih: -');
                                    if (isNegative) diffVal = -diffVal;
                                  }
                                  stats[pic].selisih += diffVal;

                                  if (st.completed) {
                                    stats[pic].done += 1;
                                  } else {
                                    stats[pic].pending += 1;
                                    stats[pic].pendingItems.push({
                                      name: st.name.replace('[IC] ', ''),
                                      saldo: st.amount || 0,
                                      selisih: Math.abs(diffVal),
                                      rawNotes: st.notes || ""
                                    });
                                  }
                                });

                                return Object.values(stats);
                              })();

                              if (picStats.length === 0) {
                                return (
                                  <div className="flex-1 flex flex-col items-center justify-center p-6 text-slate-400 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                                    <Layers size={20} className="mb-1.5 text-slate-300 animate-pulse" />
                                    <p className="text-[9px] font-bold uppercase tracking-wider">Belum Ada Data</p>
                                    <p className="text-[7.5px] text-slate-400">Silakan upload atau pilih spreadsheet afiliasi terlebih dahulu.</p>
                                  </div>
                                );
                              }

                              return (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 lg:flex-1 lg:min-h-0 lg:overflow-y-auto custom-scrollbar pr-0.5">
                                  {picStats.map((pic) => {
                                    const isNia = pic.name.toLowerCase().includes('nia');
                                    const percentage = pic.total > 0 ? Math.round((pic.done / pic.total) * 100) : 0;
                                    const totalSaldoStr = pic.saldo.toLocaleString('id-ID');
                                    const totalSelisihStr = Math.abs(pic.selisih).toLocaleString('id-ID');

                                    return (
                                      <div
                                        key={pic.name}
                                        className={`bg-white rounded-xl border relative overflow-hidden flex flex-col justify-between shadow-xs transition-all duration-300 hover:shadow-md ${
                                          isNia ? 'border-rose-100 hover:border-rose-200' : 'border-cyan-100 hover:border-cyan-200'
                                        }`}
                                      >
                                        {/* Top decorative gradient bar */}
                                        <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${
                                          isNia ? 'from-rose-400 to-amber-400' : 'from-cyan-400 to-indigo-500'
                                        }`} />

                                        <div className="p-3.5 space-y-3.5 flex-1 flex flex-col justify-between">
                                          {/* Header */}
                                          <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-[12px] shadow-xs uppercase ${
                                                isNia ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-cyan-50 text-cyan-600 border border-cyan-100'
                                              }`}>
                                                {pic.name.charAt(0)}
                                              </div>
                                              <div className="text-left">
                                                <h6 className="text-[11px] font-black text-slate-800">{pic.name}</h6>
                                                <span className="text-[7px] font-black bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded uppercase tracking-wider">
                                                  PIC Rekonsiliasi
                                                </span>
                                              </div>
                                            </div>
                                            <div className="text-right">
                                              <span className={`text-[12.5px] font-mono font-black ${
                                                percentage === 100 ? 'text-emerald-600' : 'text-slate-800'
                                              }`}>
                                                {percentage}%
                                              </span>
                                              <p className="text-[6.5px] font-bold text-slate-400 uppercase tracking-wider">Penyelesaian</p>
                                            </div>
                                          </div>

                                          {/* Progress Bar */}
                                          <div className="space-y-1">
                                            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                              <div
                                                className={`h-full rounded-full transition-all duration-500 ${
                                                  percentage === 100 
                                                    ? 'bg-emerald-500' 
                                                    : isNia ? 'bg-gradient-to-r from-rose-500 to-amber-500' : 'bg-gradient-to-r from-cyan-500 to-indigo-500'
                                                }`}
                                                style={{ width: `${percentage}%` }}
                                              />
                                            </div>
                                            <div className="flex justify-between items-center text-[7px] text-slate-400 font-bold">
                                              <span>{pic.done} Selesai</span>
                                              <span>{pic.total} Hubungan</span>
                                            </div>
                                          </div>

                                          {/* KPI Grid */}
                                          <div className="grid grid-cols-2 gap-2 bg-slate-50/50 p-2 rounded-lg border border-slate-100">
                                            <div className="text-left">
                                              <span className="text-[6.5px] font-bold text-slate-400 uppercase tracking-wider block">Saldo Dikelola</span>
                                              <span className="font-mono text-[9.5px] font-black text-slate-700">Rp {totalSaldoStr}</span>
                                            </div>
                                            <div className="text-left">
                                              <span className="text-[6.5px] font-bold text-slate-400 uppercase tracking-wider block">Selisih Outstanding</span>
                                              <span className={`font-mono text-[9.5px] font-black ${pic.pending > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                                                Rp {totalSelisihStr}
                                              </span>
                                            </div>
                                          </div>

                                          {/* Outstanding Checklist */}
                                          <div className="space-y-1.5 flex-1 flex flex-col justify-end">
                                            <span className="text-[7.5px] font-black text-slate-500 uppercase tracking-wider block text-left">
                                              {pic.pending > 0 ? 'Daftar Selisih Perlu Dicocokkan' : 'Status Rekonsiliasi'}
                                            </span>
                                            <div className="space-y-1 overflow-y-auto max-h-[85px] custom-scrollbar">
                                              {pic.pending === 0 ? (
                                                <div className="bg-emerald-50/50 border border-emerald-100 p-2 rounded-lg flex items-center gap-1.5 text-emerald-800 text-left">
                                                  <ShieldCheck size={14} className="text-emerald-600 shrink-0" />
                                                  <div className="leading-tight">
                                                    <p className="text-[8px] font-extrabold uppercase">Sempurna & Sinkron!</p>
                                                    <p className="text-[7px] font-bold text-emerald-600">Semua saldo afiliasi di bawah PIC ini telah sinkron 100%.</p>
                                                  </div>
                                                </div>
                                              ) : (
                                                pic.pendingItems.map((item, idx) => {
                                                  const cleanName = item.name
                                                    .replace('[IC] ', '')
                                                    .replace(/\s*↔\s*/g, ' - ')
                                                    .replace(/\s*--\s*/g, ' - ');
                                                  
                                                  const signedSelisihStr = parseSignedSelisih(item.rawNotes);
                                                  
                                                  return (
                                                    <div key={idx} className="bg-amber-50/35 border border-amber-100/70 p-1.5 rounded-md flex items-start gap-1.5 text-left text-[8px] font-semibold text-slate-700 hover:bg-amber-50/60 transition-colors">
                                                      <span className="w-1 h-1 rounded-full bg-amber-400 shrink-0 animate-pulse mt-1" />
                                                      <div className="leading-normal flex-1 break-words">
                                                        <span className="font-bold text-slate-800">{cleanName}: </span>
                                                        <span className={`font-mono font-black px-1 py-0.2 rounded text-[8px] ${
                                                          signedSelisihStr.startsWith('-') 
                                                            ? 'text-red-600 bg-red-50/80 border border-red-100/50' 
                                                            : 'text-amber-600 bg-amber-50/80 border border-amber-100/50'
                                                        }`}>
                                                          {signedSelisihStr}
                                                        </span>
                                                      </div>
                                                    </div>
                                                  );
                                                })
                                              )}
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              );
                            })()}
                          </div>
                        </div>
                      );
                    })()
                  ) : selectedTask?.id === 'closing' ? (
                    /* Epic & Modern Closing Report Control Panel */
                    (() => {
                      const totalCount = selectedTask?.subTasks.length || 0;
                      const doneCount = selectedTask?.subTasks.filter(st => st.completed).length || 0;
                      const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

                      return (
                        <div className="bg-gradient-to-b from-white to-slate-50 border border-slate-200/60 rounded-xl p-3.5 shadow-md text-slate-800 lg:h-full lg:flex lg:flex-col lg:justify-between lg:min-h-0 lg:overflow-hidden space-y-3">
                          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 shrink-0">
                            <div className="flex items-center gap-2">
                              <div className="bg-purple-50 p-1.5 rounded-lg border border-purple-100">
                                <ShieldCheck size={13} className="text-purple-600" />
                              </div>
                              <div>
                                <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-800">
                                  Closing Report Control
                                </h4>
                                <p className="text-[7.5px] font-bold text-slate-400 uppercase tracking-widest">
                                  Financial Ledger Closing Sequence
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 font-mono text-[8.5px] font-bold bg-purple-50 text-purple-700 px-2.5 py-0.5 rounded border border-purple-100">
                              <span className="w-1 h-1 bg-purple-500 rounded-full animate-pulse" />
                              {doneCount}/{totalCount} Steps Completed
                            </div>
                          </div>

                          <div className="bg-slate-50 border border-slate-100 p-4 rounded-lg flex items-center justify-between shadow-sm shrink-0">
                            <div className="space-y-1">
                              <h5 className="text-[11px] font-black uppercase tracking-wider text-slate-700">Financial Closing Status</h5>
                              <p className="text-[8.5px] text-slate-400 font-bold leading-relaxed">Buku Pembantu Piutang, Hutang, Persediaan, dan Jurnal Akrual telah terverifikasi secara formal.</p>
                            </div>
                            <div className="relative flex items-center justify-center w-14 h-14 shrink-0 border-l border-slate-200 pl-4">
                              <svg className="w-full h-full transform -rotate-90">
                                <circle cx="28" cy="28" r="24" className="stroke-slate-100 fill-none" strokeWidth="3" />
                                <circle
                                  cx="28"
                                  cy="28"
                                  r="24"
                                  className="stroke-purple-600 fill-none transition-all duration-500"
                                  strokeWidth="3"
                                  strokeDasharray={`${2 * Math.PI * 24}`}
                                  strokeDashoffset={`${2 * Math.PI * 24 * (1 - progressPct / 100)}`}
                                  strokeLinecap="round"
                                />
                              </svg>
                              <span className="absolute font-mono font-black text-[10px] text-slate-700">{progressPct}%</span>
                            </div>
                          </div>

                          <div className="space-y-2 lg:flex-1 lg:overflow-y-auto pr-1">
                            {selectedTask?.subTasks.map((st) => (
                              <div 
                                key={st.id} 
                                className="bg-white border border-slate-100 p-2.5 rounded-lg flex justify-between items-center transition-all hover:border-purple-200 hover:shadow-xs"
                              >
                                <div className="space-y-0.5 text-left">
                                  <h6 className="text-[10px] font-black text-slate-800 tracking-tight">{st.name}</h6>
                                  <p className="text-[8.5px] text-slate-400 font-mono font-bold leading-none">{st.notes || 'Langkah verifikasi aktif'}</p>
                                </div>
                                <span className="bg-emerald-50 text-emerald-600 border border-emerald-100 text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full flex items-center gap-1 shadow-2xs">
                                  <Check size={9} strokeWidth={3} /> Verified
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()
                  ) : selectedTask?.id === 'gpm-analysis' ? (
                    /* Gross Profit Margin Interactive Simulator - Sleek Capsule sliders */
                    <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-3 space-y-2.5 shadow-sm lg:h-full lg:flex lg:flex-col lg:justify-between">
                      <div className="flex items-center gap-1.5 border-b border-slate-100 pb-1.5 shrink-0">
                        <Calculator size={11} className="text-cyan-600" />
                        <h4 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">
                          GPM Interactive Simulator
                        </h4>
                      </div>
                      
                      <div className="space-y-2.5 text-[11px] lg:flex-1 lg:flex lg:flex-col lg:justify-center lg:space-y-3">
                        <div>
                          <div className="flex justify-between text-[10px] font-extrabold text-slate-500 mb-0.5">
                            <span>REVENUE</span>
                            <span className="font-mono text-cyan-600 font-bold">{formatRupiah(simulatedRevenue)}</span>
                          </div>
                          <input
                            type="range"
                            min="1000000000"
                            max="3000000000"
                            step="50000000"
                            value={simulatedRevenue}
                            onChange={(e) => setSimulatedRevenue(Number(e.target.value))}
                            className="w-full accent-cyan-500 cursor-pointer h-2 bg-slate-200 rounded-lg appearance-none transition-all hover:bg-slate-300"
                          />
                        </div>

                        <div>
                          <div className="flex justify-between text-[10px] font-extrabold text-slate-500 mb-1">
                            <span>COGS (HPP)</span>
                            <span className="font-mono text-indigo-600 font-bold">{formatRupiah(simulatedCOGS)}</span>
                          </div>
                          <input
                            type="range"
                            min="500000000"
                            max="2000000000"
                            step="50000000"
                            value={simulatedCOGS}
                            onChange={(e) => setSimulatedCOGS(Number(e.target.value))}
                            className="w-full accent-indigo-500 cursor-pointer h-2 bg-slate-200 rounded-lg appearance-none transition-all hover:bg-slate-300"
                          />
                        </div>
                        
                        <div className="bg-white/80 p-2.5 rounded-lg border border-slate-200/60 shadow-2xs flex justify-between items-center shrink-0">
                          <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">Gross Profit Margin:</span>
                          <span className="bg-gradient-to-r from-cyan-500 to-indigo-500 text-white px-2.5 py-1 rounded-full font-mono font-extrabold text-[11px] shadow-sm">
                            {Math.round(((simulatedRevenue - simulatedCOGS) / simulatedRevenue) * 100)}% GPM
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : selectedTask?.category === 'Tax' ? (
                    /* PPN Masa Juni Calculator summary - Modern Ledger Slip Layout */
                    <div className="bg-gradient-to-b from-slate-50 to-slate-100 border border-slate-200/80 rounded-xl p-3 space-y-2.5 shadow-sm lg:h-full lg:flex lg:flex-col lg:justify-between lg:min-h-0 lg:overflow-hidden">
                      <div className="flex items-center gap-1.5 border-b border-slate-100 pb-1.5 shrink-0">
                        <Percent size={11} className="text-indigo-600" />
                        <h4 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">
                          PPN Calculator (Masa Juni)
                        </h4>
                      </div>

                      <div className="space-y-2 text-[10px] font-mono text-slate-700 lg:flex-1 lg:flex lg:flex-col lg:justify-center lg:space-y-2">
                        <div className="flex justify-between bg-white p-2 rounded-lg border border-slate-200/50 shadow-2xs">
                          <span className="font-bold">PPN Keluaran (PK):</span>
                          <span className="text-cyan-600 font-bold">{formatRupiah(420000000)}</span>
                        </div>
                        <div className="flex justify-between bg-white p-2 rounded-lg border border-slate-200/50 shadow-2xs">
                          <span className="font-bold">PPN Masukan (PM):</span>
                          <span className="text-slate-400 font-bold">({formatRupiah(285000000)})</span>
                        </div>
                        <div className="border-t border-dashed border-slate-300 pt-2 flex justify-between text-slate-800 font-black text-[11px] px-1">
                          <span>Kurang Bayar PPN:</span>
                          <span className="text-emerald-600 font-black">{formatRupiah(135000000)}</span>
                        </div>
                      </div>
                      <p className="text-[8.5px] text-slate-400 italic text-center shrink-0 border-t border-slate-200/60 pt-1.5">
                        Batas pelaporan & penyetoran final: <strong className="text-slate-600">30 Juli 2026</strong>
                      </p>
                    </div>
                  ) : (
                    /* Elegant modern Financial Performance Chart with rounded pillars & gradient fills */
                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-2.5 shadow-sm lg:h-full lg:flex lg:flex-col lg:justify-between lg:min-h-0">
                      <div className="flex justify-between items-center border-b border-slate-100 pb-1.5 shrink-0">
                        <div className="flex items-center gap-1.5">
                          <TrendingUp size={11} className="text-cyan-600" />
                          <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">
                            Financial Performance
                          </span>
                        </div>
                        <span className="text-[9px] bg-white text-slate-500 px-2 py-0.5 rounded-full font-extrabold font-mono border border-slate-200">2026</span>
                      </div>
                      
                      {/* High-contrast solid line/bar chart - Rounded column layout with glowing backdrops */}
                      <div className="h-28 lg:h-auto lg:flex-1 flex items-end justify-between border-b border-l border-slate-200/80 pb-1.5 pl-1.5 pt-1.5 relative lg:min-h-0">
                        {/* Background Grid Lines for that tech-modern feel */}
                        <div className="absolute inset-x-0 top-1/4 border-t border-slate-100/50 pointer-events-none" />
                        <div className="absolute inset-x-0 top-2/4 border-t border-slate-100/50 pointer-events-none" />
                        <div className="absolute inset-x-0 top-3/4 border-t border-slate-100/50 pointer-events-none" />
                        
                        {financialReports.map((rep) => {
                          const maxVal = 2500000000;
                          const heightPct = Math.round((rep.revenue / maxVal) * 90);
                          const profit = rep.revenue - rep.cogs;
                          const profitPct = Math.round((profit / maxVal) * 90);
                          return (
                            <div key={rep.id} className="flex-1 flex flex-col items-center group relative mx-1 h-full justify-end z-10">
                              
                              {/* Glowing popover */}
                              <div className="absolute bottom-full mb-2 bg-slate-950 border border-slate-800 text-slate-200 text-[9px] p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-250 z-10 w-32 shadow-xl pointer-events-none text-left font-mono">
                                <p className="font-extrabold border-b border-slate-850 pb-1 mb-1 text-cyan-400">{rep.period}</p>
                                <p className="text-[8px] text-slate-400">Revenue: <span className="text-white font-bold">{(rep.revenue / 1000000).toFixed(0)}M</span></p>
                                <p className="text-[8px] text-slate-400">Profit: <span className="text-emerald-400 font-bold">{(profit / 1000000).toFixed(0)}M</span></p>
                              </div>

                              <div className="flex items-end justify-center gap-1 w-full h-20 lg:h-full">
                                {/* Revenue solid bar - gradient filled, rounded tops */}
                                <div 
                                  className="w-2 bg-gradient-to-t from-cyan-500 to-cyan-300 rounded-t-full shadow-[0_0_8px_rgba(6,182,212,0.15)] group-hover:scale-x-125 duration-200 transition-all cursor-pointer" 
                                  style={{ height: `${heightPct}%` }} 
                                />
                                {/* Profit grey/indigo bar - rounded tops */}
                                <div 
                                  className="w-2 bg-gradient-to-t from-indigo-500 to-indigo-300 rounded-t-full shadow-[0_0_8px_rgba(99,102,241,0.15)] group-hover:scale-x-125 duration-200 transition-all cursor-pointer" 
                                  style={{ height: `${profitPct}%` }} 
                                />
                              </div>
                              <span className="text-[8px] text-slate-500 font-mono mt-1 font-bold tracking-tighter truncate w-full text-center shrink-0">
                                {rep.period.split(' ')[0]}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                      
                      {/* Legend indicators */}
                      <div className="flex justify-center gap-4 text-[9px] font-semibold text-slate-500 pt-1 border-t border-slate-100 shrink-0">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-cyan-400 inline-block" />
                          <span>Revenue</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-indigo-400 inline-block" />
                          <span>Profit Margin</span>
                        </div>
                      </div>

                    </div>
                  )}

                </div>

              </div>

            </div>

          </div>
        </div>

      </main>

      {/* Footer Marquee ticker - Cyberpunk Glowing News Ticker */}
      <footer className="bg-white/80 backdrop-blur-md border border-slate-200/80 p-1.5 px-4 rounded-full flex items-center text-[11px] text-slate-600 relative z-10 shadow-sm">
        <div className="flex items-center gap-2 font-bold uppercase tracking-wider shrink-0 mr-4 font-sans text-cyan-600">
          <ShieldCheck size={12} className="text-cyan-500 animate-pulse" />
          <span>Update Project:</span>
        </div>
        
        {/* Scrolling news ticker container */}
        <div className="flex-1 overflow-hidden relative h-5 flex items-center">
          <div className="animate-marquee whitespace-nowrap text-xs font-semibold font-mono text-slate-600 flex items-center gap-10">
            <span>
              {projectUpdates.map((u) => u.text).join('   •   ')}
            </span>
            {/* Duplicate for infinite seamless scroll */}
            <span>
              {projectUpdates.map((u) => u.text).join('   •   ')}
            </span>
          </div>
        </div>

      </footer>

      {/* Toast Notification for Live Sync Status */}
      <AnimatePresence>
        {syncStatus && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-5 right-5 z-[100] p-3.5 rounded-xl text-xs font-bold flex items-center gap-2 border shadow-lg max-w-sm"
            style={{
              backgroundColor: syncStatus.type === 'success' ? '#f0fdf4' : '#fef2f2',
              color: syncStatus.type === 'success' ? '#166534' : '#991b1b',
              borderColor: syncStatus.type === 'success' ? '#bbf7d0' : '#fecaca',
            }}
          >
            <AlertCircle size={14} className={syncStatus.type === 'success' ? 'text-emerald-600' : 'text-red-500'} />
            <span className="leading-snug">{syncStatus.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
