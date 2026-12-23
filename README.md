# Cloud-Based Dryfruit Trading & Billing Software (KishmishFlow ERP)

Multi-branch dryfruit & raisin trading, billing, inventory, and dual-ledger ERP built with **React + TypeScript + Tailwind CSS + Supabase + Dexie.js (Offline PWA)**.

## Features
- **Multi-Location Management:** Head Office + Kanpur, Gorakhpur, Delhi & Banaras branches
- **Inter-Branch Stock Transfers:** Dispatch from HO and update receiving branch stock upon receipt
- **Live Stock Management:** Real-time box inventory across all branches
- **Small Slips / Delivery Challans:** Cash & Credit slips, 80mm thermal print, offline IndexedDB queue & auto-sync
- **Final Billing:** Convert pending slips to Cash Bills or 5% GST Tax Invoices + E-Way Bill support
- **Dual Ledger System:** Separate Pending Slip Ledger and Final Main Ledger
- **Credit & Payment Management:** Customer credit days, overdue interest calculation, Cash vs. Bank/UPI registers
- **Centralized HO Reports:** Consolidated & branch-wise CSV + GSTR-1 JSON exports
- **RBAC & Immutable Audit Trail:** Branch-scoped roles and permanent cancellation/conversion logs

## Local Development
```powershell
npm install
npm run dev
```

## Build & Test
```powershell
npm test
npm run build
```
