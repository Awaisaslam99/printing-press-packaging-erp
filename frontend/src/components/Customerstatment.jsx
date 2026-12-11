import { useEffect, useMemo, useRef, useState } from 'react';
import reportHeaderImage from '../images/report_header.jpg';
import statementCss from './customerstatment.css?raw';
import { invoiceService } from '../services/invoiceService';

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

const formatPKR = (amount) => {
  return `PKR ${Number(amount || 0).toLocaleString()}`;
};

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

const renderInvoiceItemsText = (items) => {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) return '-';

  return list
    .map((item) => {
      const desc = escapeHtml(item?.description || '');
      const qty = Number(item?.quantity || 0);
      const price = Number(item?.unit_price || 0);
      if (!desc) return '';
      if (qty && price) return `${desc} (${qty} x ${price})`;
      if (qty) return `${desc} (x${qty})`;
      return desc;
    })
    .filter(Boolean)
    .join(', ');
};

const Customerstatment = ({ customer, invoices, payments, ledgerEntries, dateRange, isOpen, onClose }) => {
  const iframeRef = useRef(null);
  const didPrintRef = useRef(false);
  const [invoiceItemsById, setInvoiceItemsById] = useState({});

  const startDate = dateRange?.startDate || '';
  const endDate = dateRange?.endDate || '';

  const filteredInvoices = useMemo(() => {
    const list = Array.isArray(invoices) ? invoices : [];
    if (!startDate && !endDate) return list;
    return list.filter((inv) => isInRange(inv?.invoice_date, startDate, endDate));
  }, [endDate, invoices, startDate]);

  const filteredPayments = useMemo(() => {
    const list = Array.isArray(payments) ? payments : [];
    if (!startDate && !endDate) return list;
    return list.filter((p) => isInRange(p?.paymentDate || p?.payment_date, startDate, endDate));
  }, [endDate, payments, startDate]);

  const filteredLedgerEntries = useMemo(() => {
    const list = Array.isArray(ledgerEntries) ? ledgerEntries : [];
    if (!startDate && !endDate) return list;
    return list.filter((e) => isInRange(e?.entry_date, startDate, endDate));
  }, [endDate, ledgerEntries, startDate]);

  // Opening balance: net of every invoice/payment/manual entry dated BEFORE
  // the statement's start date, so a date-ranged statement doesn't silently
  // drop whatever the customer owed coming into the range.
  const openingBalance = useMemo(() => {
    if (!startDate) return 0;

    const invoiceList = Array.isArray(invoices) ? invoices : [];
    const paymentList = Array.isArray(payments) ? payments : [];
    const entryList = Array.isArray(ledgerEntries) ? ledgerEntries : [];

    const priorInvoiced = invoiceList
      .filter((inv) => toDateKey(inv?.invoice_date) && toDateKey(inv?.invoice_date) < startDate)
      .reduce((sum, inv) => sum + Number(inv?.grand_total || inv?.total_amount || 0), 0);

    const priorPaid = paymentList
      .filter((p) => toDateKey(p?.paymentDate || p?.payment_date) && toDateKey(p?.paymentDate || p?.payment_date) < startDate)
      .reduce((sum, p) => sum + Number(p?.amount || 0), 0);

    const priorDebits = entryList
      .filter((e) => e?.entry_type === 'debit' && toDateKey(e?.entry_date) && toDateKey(e?.entry_date) < startDate)
      .reduce((sum, e) => sum + Number(e?.amount || 0), 0);

    const priorCredits = entryList
      .filter((e) => e?.entry_type === 'credit' && toDateKey(e?.entry_date) && toDateKey(e?.entry_date) < startDate)
      .reduce((sum, e) => sum + Number(e?.amount || 0), 0);

    return priorInvoiced - priorPaid + priorDebits - priorCredits;
  }, [invoices, ledgerEntries, payments, startDate]);

  const totals = useMemo(() => {
    const invTotal = filteredInvoices.reduce((sum, inv) => sum + Number(inv?.grand_total || inv?.total_amount || 0), 0);
    const invPaid = filteredInvoices.reduce((sum, inv) => sum + Number(inv?.amount_paid || 0), 0);
    const invDue = filteredInvoices.reduce((sum, inv) => {
      const total = Number(inv?.grand_total || inv?.total_amount || 0);
      const paid = Number(inv?.amount_paid || 0);
      return sum + Math.max(total - paid, 0);
    }, 0);

    const payTotal = filteredPayments.reduce((sum, p) => sum + Number(p?.amount || 0), 0);
    const ledgerDebitTotal = filteredLedgerEntries.filter((e) => e?.entry_type === 'debit').reduce((sum, e) => sum + Number(e?.amount || 0), 0);
    const ledgerCreditTotal = filteredLedgerEntries.filter((e) => e?.entry_type === 'credit').reduce((sum, e) => sum + Number(e?.amount || 0), 0);

    return {
      invCount: filteredInvoices.length,
      payCount: filteredPayments.length,
      invTotal,
      invPaid,
      invDue,
      payTotal,
      ledgerDebitTotal,
      ledgerCreditTotal
    };
  }, [filteredInvoices, filteredLedgerEntries, filteredPayments]);

  const customerName = customer?.customer_type === 'business'
    ? customer?.business_name || customer?.name || 'Customer'
    : customer?.name || 'Customer';

  const dateText = startDate || endDate ? `${startDate || '...'} to ${endDate || '...'}` : 'All dates';

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;

    const invoicesToFetch = filteredInvoices
      .filter((inv) => inv && typeof inv.id === 'number')
      .filter((inv) => {
        if (Array.isArray(inv?.items) && inv.items.length > 0) return false;
        if (invoiceItemsById[inv.id]) return false;
        return true;
      });

    if (invoicesToFetch.length === 0) return;

    (async () => {
      try {
        const results = await Promise.all(
          invoicesToFetch.map(async (inv) => {
            try {
              const res = await invoiceService.getById(inv.id);
              const items = res?.data?.items;
              return [inv.id, Array.isArray(items) ? items : []];
            } catch {
              return [inv.id, []];
            }
          })
        );

        if (cancelled) return;

        setInvoiceItemsById((prev) => {
          const next = { ...prev };
          for (const [id, items] of results) {
            next[id] = items;
          }
          return next;
        });
      } catch {
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [filteredInvoices, invoiceItemsById, isOpen]);

  const html = useMemo(() => {
    const transactions = [];

    for (const inv of filteredInvoices) {
      const key = toDateKey(inv?.invoice_date);
      if (!key) continue;

      const invoiceDate = inv?.invoice_date;
      const invoiceTime = new Date(invoiceDate || 0).getTime() || 0;
      const items = inv?.items || invoiceItemsById[inv?.id];
      const itemList = Array.isArray(items) ? items : [];

      if (itemList.length === 0) {
        const total = Number(inv?.grand_total || inv?.total_amount || 0);
        transactions.push({
          type: 'invoice',
          dateKey: key,
          time: invoiceTime,
          label: 'Invoice',
          debit: total,
          credit: 0,
        });
        continue;
      }

      for (const item of itemList) {
        const desc = (item?.description || '').trim();
        const qty = Number(item?.quantity || 0);
        const price = Number(item?.unit_price || 0);
        const lineTotal = Number(item?.line_total || 0) || (qty * price);

        transactions.push({
          type: 'invoice',
          dateKey: key,
          time: invoiceTime,
          label: desc || 'Item',
          debit: lineTotal,
          credit: 0,
        });
      }
    }

    for (const p of filteredPayments) {
      const dt = p?.paymentDate || p?.payment_date;
      const key = toDateKey(dt);
      if (!key) continue;

      let paymentDetails = [];
      const paymentMethod = p?.paymentMethod || p?.payment_method;
      const refNumber = p?.referenceNumber || p?.reference_number;
      
      if (paymentMethod) {
        // Capitalize first letter of method
        const method = String(paymentMethod).replace(/_/g, ' ');
        paymentDetails.push(method.charAt(0).toUpperCase() + method.slice(1));
      }
      if (refNumber) paymentDetails.push(`${refNumber}`);
      if (p?.notes) paymentDetails.push(`${p.notes}`);

      const labelStr = paymentDetails.length > 0 
        ? `Credit : ${paymentDetails.join(' , ')}` 
        : 'Credit :';

      transactions.push({
        type: 'payment',
        dateKey: key,
        time: new Date(dt || 0).getTime() || 0,
        label: labelStr,
        debit: 0,
        credit: Number(p?.amount || 0),
      });
    }

    for (const e of filteredLedgerEntries) {
      const key = toDateKey(e?.entry_date);
      if (!key) continue;

      const isDebit = e?.entry_type === 'debit';
      transactions.push({
        type: 'ledger',
        dateKey: key,
        time: new Date(e?.entry_date || 0).getTime() || 0,
        label: e?.description || (isDebit ? 'Manual debit' : 'Manual credit'),
        debit: isDebit ? Number(e?.amount || 0) : 0,
        credit: isDebit ? 0 : Number(e?.amount || 0),
      });
    }

    transactions.sort((a, b) => {
      if (a.time !== b.time) return a.time - b.time;
      if (a.type !== b.type) return a.type === 'invoice' ? -1 : 1;
      return 0;
    });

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
        const label = escapeHtml(t.label || '-');

        return `
          <tr class="${idx % 2 === 1 ? 'row-alt' : ''}">
            <td>${formatDate(t.dateKey)}</td>
            <td>${label}</td>
            <td class="num">${t.debit ? formatPKR(t.debit) : '-'}</td>
            <td class="num">${t.credit ? formatPKR(t.credit) : '-'}</td>
            <td class="num">${formatPKR(runningBalance)}</td>
          </tr>
        `;
      })
      .join('');

    const customerTypeLabel = customer?.customer_type === 'business' ? 'Business' : 'Walk-through';

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Customer Statement - ${customerName}</title>
          <style>${statementCss}</style>
        </head>
        <body>
          <img class="header-img" src="${reportHeaderImage}" alt="Report Header" />
          <div class="customer-statement">
            <div class="title">Customer Statement</div>
            <div class="meta">Customer: ${customerName} | Date Range: ${dateText} | Generated: ${new Date().toLocaleString()}</div>

            <div class="section">
              <div class="section-header">Customer Details</div>
              <div class="section-body">
                <div class="grid">
                  <div class="kv"><div class="k">Business Name</div><div class="v">${customer?.business_name || '-'}</div></div>
                  <div class="kv"><div class="k">Customer Name</div><div class="v">${customer?.name || 'N/A'}</div></div>
                  <div class="kv"><div class="k">Mobile</div><div class="v">${customer?.mobile || 'N/A'}</div></div>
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
                        <th>Invoice Item</th>
                        <th class="num">Debit</th>
                        <th class="num">Credit</th>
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
                  <div class="kv"><div class="k">Total Invoiced</div><div class="v">${formatPKR(totals.invTotal)}</div></div>
                  <div class="kv"><div class="k">Total Payments</div><div class="v">${formatPKR(totals.payTotal)}</div></div>
                  ${totals.ledgerDebitTotal || totals.ledgerCreditTotal ? `<div class="kv"><div class="k">Manual Adjustments (Dr / Cr)</div><div class="v">${formatPKR(totals.ledgerDebitTotal)} / ${formatPKR(totals.ledgerCreditTotal)}</div></div>` : ''}
                  <div class="kv"><div class="k">Closing Balance</div><div class="v">${formatPKR(runningBalance)}</div></div>
                </div>
              </div>
            </div>

            <div class="footer">Zain Khusnood Printers | Customer Statement</div>
          </div>
        </body>
      </html>
    `;
  }, [customer, customerName, dateText, filteredInvoices, filteredLedgerEntries, filteredPayments, invoiceItemsById, openingBalance, startDate, totals]);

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
            title="Customer Statement"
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

export default Customerstatment;
