import { useEffect, useMemo, useRef } from 'react';
import reportHeaderImage from '../images/report_header.jpg';

const formatNumber = (value) => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return value.toLocaleString();
  const num = Number(value);
  if (!Number.isNaN(num) && String(value).trim() !== '') return num.toLocaleString();
  return String(value);
};

const getReportTitle = (reportId) => {
  switch (reportId) {
    case 'customer-ledger':
      return 'Customer Ledger Report';
    case 'vendor-ledger':
      return 'Vendor Ledger Report';
    case 'invoice-summary':
      return 'Invoice Summary Report';
    case 'payments':
      return 'Payments Report';
    case 'expenses':
      return 'Expenses Report';
    case 'profit-loss':
      return 'Profit & Loss Report';
    case 'summary':
      return 'Summary Report';
    default:
      return 'Report';
  }
};

const ReportWebView = ({ reportId, data, dateRange, isOpen, onClose }) => {
  const iframeRef = useRef(null);
  const didPrintRef = useRef(false);

  const reportTitle = useMemo(() => getReportTitle(reportId), [reportId]);

  const normalizedData = useMemo(() => {
    if (reportId === 'profit-loss') {
      if (!data) return [];
      const row = Array.isArray(data) ? data[0] : data;
      if (!row) return [];
      return [row];
    }
    return Array.isArray(data) ? data : [];
  }, [data, reportId]);

  const html = useMemo(() => {
    const startDate = dateRange?.startDate || '';
    const endDate = dateRange?.endDate || '';
    const dateText = startDate || endDate ? `${startDate || '...'} to ${endDate || '...'}` : 'All dates';

    const baseStyles = `
      @page { size: A4; margin: 10mm; }
      body { margin: 0; padding: 0; font-family: Arial, sans-serif; color: #111; }
      .page { padding: 10mm; }
      .header-img { width: 100%; height: auto; display: block; }
      .title { margin: 10px 0 4px 0; font-size: 18px; font-weight: 700; text-align: center; }
      .meta { margin: 0 0 12px 0; font-size: 11px; text-align: center; color: #444; }
      table { width: 100%; border-collapse: collapse; }
      th, td { border: 1px solid #ddd; padding: 6px 8px; font-size: 11px; }
      th { background: #f3f4f6; text-transform: uppercase; letter-spacing: 0.04em; font-size: 10px; text-align: left; }
      td.num { text-align: right; }
      .empty { padding: 20px; text-align: center; color: #666; }
      @media print { .page { padding: 0; } }
    `;

    const buildTable = () => {
      if (reportId === 'profit-loss') {
        const row = normalizedData[0] || {};
        return `
          <table>
            <thead>
              <tr><th>Item</th><th class="num">Amount</th></tr>
            </thead>
            <tbody>
              <tr><td>Total Sales</td><td class="num">${formatNumber(row.total_sales || 0)}</td></tr>
              <tr><td>Total Payments Received</td><td class="num">${formatNumber(row.total_payments_received || 0)}</td></tr>
              <tr><td>Total Expenses</td><td class="num">${formatNumber(row.total_expenses || 0)}</td></tr>
              <tr><td>Net Profit</td><td class="num">${formatNumber(row.net_profit || 0)}</td></tr>
            </tbody>
          </table>
        `;
      }

      if (!normalizedData || normalizedData.length === 0) {
        return `<div class="empty">No data available</div>`;
      }

      const keys = Object.keys(normalizedData[0] || {});
      const header = keys.map((k) => `<th>${k.replace(/_/g, ' ')}</th>`).join('');
      const rows = normalizedData
        .map((row) => {
          const tds = keys
            .map((k) => {
              const val = row?.[k];
              const isNum = typeof val === 'number' || (!Number.isNaN(Number(val)) && String(val).trim() !== '');
              return `<td class="${isNum ? 'num' : ''}">${formatNumber(val)}</td>`;
            })
            .join('');
          return `<tr>${tds}</tr>`;
        })
        .join('');

      return `
        <table>
          <thead><tr>${header}</tr></thead>
          <tbody>${rows}</tbody>
        </table>
      `;
    };

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${reportTitle}</title>
          <style>${baseStyles}</style>
        </head>
        <body>
          <img class="header-img" src="${reportHeaderImage}" alt="Report Header" />
          <div class="page">
            <div class="title">${reportTitle}</div>
            <div class="meta">Date Range: ${dateText} | Generated: ${new Date().toLocaleString()}</div>
            ${buildTable()}
          </div>
        </body>
      </html>
    `;
  }, [dateRange?.endDate, dateRange?.startDate, normalizedData, reportId, reportTitle]);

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
            title="Report Preview"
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

export default ReportWebView;
