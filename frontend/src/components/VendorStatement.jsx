import { useMemo, useRef, useEffect } from 'react';
import reportHeaderImage from '../images/report_header.jpg';
import statementCss from './customerstatment.css?raw';

const toDateKey = (value) => {
  if (!value) return '';
  const d = typeof value === 'number' ? new Date(value) : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const isInRange = (value, startDate, endDate) => {
  const key = toDateKey(value);
  if (!key) return false;
  if (startDate && key < startDate) return false;
  if (endDate && key > endDate) return false;
  return true;
};

const formatPKR = (amount) => `PKR ${Number(amount || 0).toLocaleString()}`;

const formatDate = (value) => {
  if (!value) return '-';
  const date = typeof value === 'number' ? new Date(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString();
};

const escapeHtml = (value) => {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

// Mirrors Customerstatment.jsx: a vendor is owed (debit) by purchases and
// outsourced processing charges, and paid down (credit) by vendor payments -
// opposite sign convention from the customer side, where a debit is what the
// customer owes us.
const VendorStatement = ({ partner, purchases, outsourcedTransactions, vendorPayments, dateRange, isOpen, onClose }) => {
  const iframeRef = useRef(null);
  const didPrintRef = useRef(false);

  const startDate = dateRange?.startDate || '';
  const endDate = dateRange?.endDate || '';

  const filteredPurchases = useMemo(() => {
    const list = Array.isArray(purchases) ? purchases : [];
    if (!startDate && !endDate) return list;
    return list.filter((p) => isInRange(p?.purchase_date, startDate, endDate));
  }, [endDate, purchases, startDate]);

  const filteredOutsourced = useMemo(() => {
    const list = Array.isArray(outsourcedTransactions) ? outsourcedTransactions : [];
    if (!startDate && !endDate) return list;
    return list.filter((o) => isInRange(o?.date_sent, startDate, endDate));
  }, [endDate, outsourcedTransactions, startDate]);

  const filteredPayments = useMemo(() => {
    const list = Array.isArray(vendorPayments) ? vendorPayments : [];
    if (!startDate && !endDate) return list;
    return list.filter((p) => isInRange(p?.payment_date, startDate, endDate));
  }, [endDate, vendorPayments, startDate]);

  const openingBalance = useMemo(() => {
    const opening = Number(partner?.opening_balance || 0);
    if (!startDate) return opening;

    const purchaseList = Array.isArray(purchases) ? purchases : [];
    const outsourcedList = Array.isArray(outsourcedTransactions) ? outsourcedTransactions : [];
    const paymentList = Array.isArray(vendorPayments) ? vendorPayments : [];

    const priorPurchases = purchaseList
      .filter((p) => toDateKey(p?.purchase_date) && toDateKey(p?.purchase_date) < startDate)
      .reduce((sum, p) => sum + Number(p?.total_amount || 0), 0);

    const priorOutsourced = outsourcedList
      .filter((o) => toDateKey(o?.date_sent) && toDateKey(o?.date_sent) < startDate)
      .reduce((sum, o) => sum + Number(o?.processing_charges || 0), 0);

    const priorPayments = paymentList
      .filter((p) => toDateKey(p?.payment_date) && toDateKey(p?.payment_date) < startDate)
      .reduce((sum, p) => sum + Number(p?.amount || 0), 0);

    return opening + priorPurchases + priorOutsourced - priorPayments;
  }, [outsourcedTransactions, partner, purchases, startDate, vendorPayments]);

  const totals = useMemo(() => {
    const purchaseTotal = filteredPurchases.reduce((sum, p) => sum + Number(p?.total_amount || 0), 0);
    const outsourcedTotal = filteredOutsourced.reduce((sum, o) => sum + Number(o?.processing_charges || 0), 0);
    const paymentTotal = filteredPayments.reduce((sum, p) => sum + Number(p?.amount || 0), 0);
    return { purchaseTotal, outsourcedTotal, paymentTotal };
  }, [filteredOutsourced, filteredPayments, filteredPurchases]);

  const dateText = startDate || endDate ? `${startDate || '...'} to ${endDate || '...'}` : 'All dates';

  const html = useMemo(() => {
    const transactions = [];

    for (const p of filteredPurchases) {
      const key = toDateKey(p?.purchase_date);
      if (!key) continue;
      transactions.push({
        dateKey: key,
        time: new Date(p?.purchase_date || 0).getTime() || 0,
        label: `Purchase ${p?.purchase_number || ''} - ${p?.material_name || ''}`.trim(),
        debit: Number(p?.total_amount || 0),
        credit: 0
      });
    }

    for (const o of filteredOutsourced) {
      const key = toDateKey(o?.date_sent);
      if (!key) continue;
      transactions.push({
        dateKey: key,
        time: new Date(o?.date_sent || 0).getTime() || 0,
        label: `Outsourced ${o?.transaction_number || ''} - ${o?.work_type || 'Processing'}`.trim(),
        debit: Number(o?.processing_charges || 0),
        credit: 0
      });
    }

    for (const p of filteredPayments) {
      const key = toDateKey(p?.payment_date);
      if (!key) continue;
      const method = p?.payment_method ? String(p.payment_method).replace(/_/g, ' ') : '';
      const label = `Payment ${p?.payment_number || ''}${method ? ` (${method})` : ''}`.trim();
      transactions.push({
        dateKey: key,
        time: new Date(p?.payment_date || 0).getTime() || 0,
        label,
        debit: 0,
        credit: Number(p?.amount || 0)
      });
    }

    transactions.sort((a, b) => a.time - b.time);

    let runningBalance = openingBalance;
    const openingRow = startDate ? `
      <tr class="opening-balance-row">
        <td>${formatDate(startDate)}</td>
        <td><em>Opening Balance</em></td>
        <td class="num">-</td>
        <td class="num">-</td>
        <td class="num">${formatPKR(openingBalance)}</td>
      </tr>
    ` : '';

    const txRows = transactions
      .map((t, idx) => {
        runningBalance = runningBalance + Number(t.debit || 0) - Number(t.credit || 0);
        return `
          <tr class="${idx % 2 === 1 ? 'row-alt' : ''}">
            <td>${formatDate(t.dateKey)}</td>
            <td>${escapeHtml(t.label || '-')}</td>
            <td class="num">${t.debit ? formatPKR(t.debit) : '-'}</td>
            <td class="num">${t.credit ? formatPKR(t.credit) : '-'}</td>
            <td class="num">${formatPKR(runningBalance)}</td>
          </tr>
        `;
      })
      .join('');

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Vendor Statement - ${escapeHtml(partner?.name || '')}</title>
          <style>${statementCss}</style>
        </head>
        <body>
          <img class="header-img" src="${reportHeaderImage}" alt="Report Header" />
          <div class="customer-statement">
            <div class="title">Vendor Statement</div>
            <div class="meta">Vendor: ${escapeHtml(partner?.name || '')} | Date Range: ${dateText} | Generated: ${new Date().toLocaleString()}</div>

            <div class="section">
              <div class="section-header">Vendor Details</div>
              <div class="section-body">
                <div class="grid">
                  <div class="kv"><div class="k">Name</div><div class="v">${escapeHtml(partner?.name || 'N/A')}</div></div>
                  <div class="kv"><div class="k">Type</div><div class="v">${escapeHtml(partner?.partner_type || 'N/A')}</div></div>
                  <div class="kv"><div class="k">Phone</div><div class="v">${escapeHtml(partner?.phone || 'N/A')}</div></div>
                </div>
              </div>
            </div>

            <div class="section">
              <div class="section-header">Transactions</div>
              <div class="section-body">
                ${transactions.length === 0 && !openingRow ? '<div class="empty">No transactions found for this date range</div>' : `
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Description</th>
                        <th class="num">Debit (Owed)</th>
                        <th class="num">Credit (Paid)</th>
                        <th class="num">Balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${openingRow}
                      ${txRows}
                    </tbody>
                  </table>
                `}
              </div>
            </div>

            <div class="section">
              <div class="section-header">Summary</div>
              <div class="section-body">
                <div class="grid">
                  ${startDate ? `<div class="kv"><div class="k">Opening Balance</div><div class="v">${formatPKR(openingBalance)}</div></div>` : ''}
                  <div class="kv"><div class="k">Total Purchases</div><div class="v">${formatPKR(totals.purchaseTotal)}</div></div>
                  <div class="kv"><div class="k">Total Outsourced Charges</div><div class="v">${formatPKR(totals.outsourcedTotal)}</div></div>
                  <div class="kv"><div class="k">Total Payments</div><div class="v">${formatPKR(totals.paymentTotal)}</div></div>
                  <div class="kv"><div class="k">Closing Balance</div><div class="v">${formatPKR(runningBalance)}</div></div>
                </div>
              </div>
            </div>

            <div class="footer">Zain Khusnood Printers | Vendor Statement</div>
          </div>
        </body>
      </html>
    `;
  }, [dateText, filteredOutsourced, filteredPayments, filteredPurchases, openingBalance, partner, startDate, totals]);

  useEffect(() => {
    if (!isOpen) return;

    didPrintRef.current = false;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="bg-white rounded-lg shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
        role="presentation"
      >
        <div className="flex-1 overflow-auto p-4">
          <iframe
            ref={iframeRef}
            srcDoc={html}
            className="w-full h-[80vh] border-0"
            title="Vendor Statement"
            onLoad={() => {
              const win = iframeRef.current?.contentWindow;
              if (!win) return;
              if (didPrintRef.current) return;
              didPrintRef.current = true;
              setTimeout(() => {
                try {
                  win.focus();
                  win.print();
                } catch (e) {
                }
              }, 200);
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default VendorStatement;
