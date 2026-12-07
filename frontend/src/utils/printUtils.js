// Professional printing and export utilities for Reports

// Company information for print headers
const COMPANY_INFO = {
  name: 'Zain Khusnood Printers',
  address: '123 Business Street, Commercial Area, City 12345',
  phone: '+92 300 1234567',
  email: 'info@zainkhusnood.com',
  logo: '/logo.png' // Path to company logo
};

// Generate professional print layout with A4 sizing
export const generatePrintLayout = (reportTitle, reportData, reportTotals, filters = {}) => {
  const currentDate = new Date().toLocaleString();
  const dateRange = filters.startDate && filters.endDate 
    ? `${filters.startDate} to ${filters.endDate}` 
    : 'All dates';
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>${reportTitle}</title>
      <style>
        @page {
          size: A4;
          margin: 1cm;
        }
        
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: 'Arial', sans-serif;
          font-size: 12px;
          line-height: 1.4;
          color: #333;
        }
        
        .header {
          border-bottom: 2px solid #333;
          padding-bottom: 15px;
          margin-bottom: 20px;
        }
        
        .company-info {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }
        
        .company-details h1 {
          font-size: 18px;
          font-weight: bold;
          margin-bottom: 5px;
        }
        
        .company-details p {
          font-size: 10px;
          margin-bottom: 2px;
        }
        
        .logo {
          width: 80px;
          height: 40px;
          background: #f0f0f0;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 10px;
          color: #666;
        }
        
        .report-title {
          text-align: center;
          font-size: 20px;
          font-weight: bold;
          margin: 20px 0 10px 0;
          text-transform: uppercase;
        }
        
        .report-meta {
          text-align: center;
          margin-bottom: 20px;
          font-size: 11px;
        }
        
        .date-range {
          background: #f5f5f5;
          padding: 8px;
          text-align: center;
          margin-bottom: 20px;
          border: 1px solid #ddd;
        }
        
        .data-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
        }
        
        .data-table th {
          background: #333;
          color: white;
          padding: 8px 6px;
          text-align: left;
          font-weight: bold;
          font-size: 11px;
          border: 1px solid #333;
        }
        
        .data-table td {
          padding: 6px;
          border: 1px solid #ddd;
          font-size: 11px;
        }
        
        .data-table tr:nth-child(even) {
          background: #f9f9f9;
        }
        
        .totals-row {
          background: #e8e8e8 !important;
          font-weight: bold;
        }
        
        .totals-row td {
          border-top: 2px solid #333;
          font-weight: bold;
        }
        
        .amount {
          text-align: right !important;
        }
        
        .positive {
          color: #2e7d32;
        }
        
        .negative {
          color: #c62828;
        }
        
        .status-badge {
          display: inline-block;
          padding: 2px 6px;
          border-radius: 3px;
          font-size: 9px;
          font-weight: bold;
          text-transform: uppercase;
        }
        
        .status-paid {
          background: #e8f5e8;
          color: #2e7d32;
        }
        
        .status-partial {
          background: #fff3e0;
          color: #f57c00;
        }
        
        .status-unpaid {
          background: #ffebee;
          color: #c62828;
        }
        
        .footer {
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          border-top: 1px solid #ddd;
          padding: 10px;
          font-size: 10px;
          color: #666;
        }
        
        .footer-content {
          display: flex;
          justify-content: space-between;
        }
        
        .page-break {
          page-break-before: always;
        }
        
        @media print {
          .no-print {
            display: none;
          }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="company-info">
          <div class="company-details">
            <h1>${COMPANY_INFO.name}</h1>
            <p>${COMPANY_INFO.address}</p>
            <p>Phone: ${COMPANY_INFO.phone} | Email: ${COMPANY_INFO.email}</p>
          </div>
          <div class="logo">
            COMPANY LOGO
          </div>
        </div>
      </div>
      
      <div class="report-title">${reportTitle}</div>
      
      <div class="report-meta">
        Generated on: ${currentDate}
      </div>
      
      <div class="date-range">
        <strong>Date Range:</strong> ${dateRange}
        ${filters.customer !== 'all' ? `<br><strong>Customer:</strong> ${filters.customer}` : ''}
      </div>
      
      <div class="content">
        ${generateReportTable(reportTitle, reportData, reportTotals)}
      </div>
      
      <div class="footer">
        <div class="footer-content">
          <span>Generated: ${currentDate}</span>
          <span>Page <span class="page-number"></span> of <span class="total-pages"></span></span>
        </div>
      </div>
      
      <script>
        // Add page numbers
        window.onload = function() {
          const totalPages = Math.ceil(document.body.scrollHeight / 1123); // A4 height in pixels
          document.querySelector('.page-number').textContent = '1';
          document.querySelector('.total-pages').textContent = totalPages;
        };
      </script>
    </body>
    </html>
  `;
  
  return html;
};

// Generate table HTML based on report type
const generateReportTable = (reportTitle, data, totals) => {
  if (!data || data.length === 0) {
    return '<p style="text-align: center; padding: 40px;">No data available for this report.</p>';
  }

  switch (reportTitle.toLowerCase()) {
    case 'customer ledger report':
      return generateCustomerLedgerTable(data, totals);
    case 'invoice summary report':
      return generateInvoiceSummaryTable(data, totals);
    case 'payments report':
      return generatePaymentsTable(data, totals);
    case 'expenses report':
      return generateExpensesTable(data, totals);
    case 'profit & loss report':
      return generateProfitLossTable(data, totals);
    case 'summary report':
      return generateSummaryTable(data, totals);
    default:
      return generateGenericTable(data, totals);
  }
};

// Customer Ledger Table
const generateCustomerLedgerTable = (data, totals) => {
  const rows = data.map(customer => `
    <tr>
      <td>${customer.name || ''}</td>
      <td class="amount">${(customer.total_invoiced || 0).toLocaleString()}</td>
      <td class="amount positive">${(customer.payments_received || 0).toLocaleString()}</td>
      <td class="amount">${(customer.pending_payments || 0).toLocaleString()}</td>
      <td class="amount ${(customer.balance || 0) > 0 ? 'negative' : 'positive'}">
        ${(customer.balance || 0).toLocaleString()}
      </td>
    </tr>
  `).join('');

  return `
    <table class="data-table">
      <thead>
        <tr>
          <th>Customer Name</th>
          <th class="amount">Total Invoiced</th>
          <th class="amount">Payments Received</th>
          <th class="amount">Pending Payments</th>
          <th class="amount">Balance</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
      <tfoot>
        <tr class="totals-row">
          <td>Total</td>
          <td class="amount">${(totals?.total_invoiced || 0).toLocaleString()}</td>
          <td class="amount">${(totals?.total_payments_received || 0).toLocaleString()}</td>
          <td class="amount">${((totals?.total_invoiced || 0) - (totals?.total_payments_received || 0)).toLocaleString()}</td>
          <td class="amount">${(totals?.total_balance || 0).toLocaleString()}</td>
        </tr>
      </tfoot>
    </table>
  `;
};

// Invoice Summary Table
const generateInvoiceSummaryTable = (data, totals) => {
  const rows = data.map(invoice => `
    <tr>
      <td>${invoice.invoice_number || ''}</td>
      <td>${invoice.customer_name || ''}</td>
      <td>${invoice.invoice_date || ''}</td>
      <td class="amount">${(invoice.total_amount || 0).toLocaleString()}</td>
      <td class="amount positive">${(invoice.paid_amount || 0).toLocaleString()}</td>
      <td class="amount">${(invoice.remaining_balance || 0).toLocaleString()}</td>
      <td>
        <span class="status-badge status-${(invoice.calculated_status || 'unpaid')}">
          ${(invoice.calculated_status || 'unpaid')}
        </span>
      </td>
    </tr>
  `).join('');

  return `
    <table class="data-table">
      <thead>
        <tr>
          <th>Invoice #</th>
          <th>Customer</th>
          <th>Date</th>
          <th class="amount">Total Amount</th>
          <th class="amount">Paid Amount</th>
          <th class="amount">Remaining</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
      <tfoot>
        <tr class="totals-row">
          <td colspan="3">Total</td>
          <td class="amount">${(totals?.total_amount || 0).toLocaleString()}</td>
          <td class="amount">${(totals?.total_paid || 0).toLocaleString()}</td>
          <td class="amount">${(totals?.total_remaining || 0).toLocaleString()}</td>
          <td>${totals?.total_invoices || 0} invoices</td>
        </tr>
      </tfoot>
    </table>
  `;
};

// Payments Table
const generatePaymentsTable = (data, totals) => {
  const rows = data.map(payment => `
    <tr>
      <td>${payment.payment_date || ''}</td>
      <td>${payment.customer || ''}</td>
      <td>${payment.invoice_reference || ''}</td>
      <td>${payment.payment_method || ''}</td>
      <td class="amount positive">${(payment.amount_received || 0).toLocaleString()}</td>
    </tr>
  `).join('');

  return `
    <table class="data-table">
      <thead>
        <tr>
          <th>Payment Date</th>
          <th>Customer</th>
          <th>Invoice Ref</th>
          <th>Payment Method</th>
          <th class="amount">Amount Received</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
      <tfoot>
        <tr class="totals-row">
          <td colspan="4">Total</td>
          <td class="amount">${(totals?.total_amount || 0).toLocaleString()}</td>
        </tr>
      </tfoot>
    </table>
  `;
};

// Expenses Table
const generateExpensesTable = (data, totals) => {
  const rows = data.map(expense => `
    <tr>
      <td>${expense.category || ''}</td>
      <td>${expense.description || ''}</td>
      <td>${expense.date || ''}</td>
      <td>${expense.payment_mode || ''}</td>
      <td class="amount negative">${(expense.amount || 0).toLocaleString()}</td>
    </tr>
  `).join('');

  return `
    <table class="data-table">
      <thead>
        <tr>
          <th>Category</th>
          <th>Description</th>
          <th>Date</th>
          <th>Payment Mode</th>
          <th class="amount">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
      <tfoot>
        <tr class="totals-row">
          <td colspan="4">Total Expenses</td>
          <td class="amount negative">${(totals?.total_amount || 0).toLocaleString()}</td>
        </tr>
      </tfoot>
    </table>
  `;
};

// Profit & Loss Table
const generateProfitLossTable = (data, totals) => {
  return `
    <table class="data-table">
      <thead>
        <tr>
          <th>Item</th>
          <th class="amount">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Total Sales Revenue</td>
          <td class="amount positive">${(data?.total_sales || 0).toLocaleString()}</td>
        </tr>
        <tr>
          <td>Total Payments Received</td>
          <td class="amount positive">${(data?.total_payments_received || 0).toLocaleString()}</td>
        </tr>
        <tr>
          <td>Total Expenses</td>
          <td class="amount negative">${(data?.total_expenses || 0).toLocaleString()}</td>
        </tr>
      </tbody>
      <tfoot>
        <tr class="totals-row">
          <td>Net ${(data?.net_profit || 0) >= 0 ? 'Profit' : 'Loss'}</td>
          <td class="amount ${(data?.net_profit || 0) >= 0 ? 'positive' : 'negative'}">
            ${(data?.net_profit || 0).toLocaleString()}
          </td>
        </tr>
      </tfoot>
    </table>
  `;
};

// Summary Table
const generateSummaryTable = (data, totals) => {
  const rows = data.map(item => {
    const net = (item.sales || 0) - (item.expenses || 0);
    return `
      <tr>
        <td>${item.period || ''}</td>
        <td class="amount positive">${(item.sales || 0).toLocaleString()}</td>
        <td class="amount positive">${(item.payments || 0).toLocaleString()}</td>
        <td class="amount negative">${(item.expenses || 0).toLocaleString()}</td>
        <td class="amount ${net >= 0 ? 'positive' : 'negative'}">${net.toLocaleString()}</td>
      </tr>
    `;
  }).join('');

  return `
    <table class="data-table">
      <thead>
        <tr>
          <th>Period</th>
          <th class="amount">Sales</th>
          <th class="amount">Payments</th>
          <th class="amount">Expenses</th>
          <th class="amount">Net</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
      <tfoot>
        <tr class="totals-row">
          <td>Total</td>
          <td class="amount">${(totals?.total_sales || 0).toLocaleString()}</td>
          <td class="amount">${(totals?.total_payments || 0).toLocaleString()}</td>
          <td class="amount">${(totals?.total_expenses || 0).toLocaleString()}</td>
          <td class="amount">${(totals?.total_net || 0).toLocaleString()}</td>
        </tr>
      </tfoot>
    </table>
  `;
};

// Generic Table (fallback)
const generateGenericTable = (data, totals) => {
  if (!data || data.length === 0) return '';
  
  const headers = Object.keys(data[0]);
  const headerRow = headers.map(header => `<th>${header.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</th>`).join('');
  
  const dataRows = data.map(row => 
    `<tr>${headers.map(header => `<td>${row[header] || ''}</td>`).join('')}</tr>`
  ).join('');

  return `
    <table class="data-table">
      <thead>
        <tr>${headerRow}</tr>
      </thead>
      <tbody>
        ${dataRows}
      </tbody>
    </table>
  `;
};

// Print report function
export const printReport = (reportTitle, reportData, reportTotals, filters) => {
  const printWindow = window.open('', '_blank');
  const html = generatePrintLayout(reportTitle, reportData, reportTotals, filters);
  
  printWindow.document.write(html);
  printWindow.document.close();
  
  // Wait for content to load, then print
  printWindow.onload = () => {
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  };
};

// Export to CSV with proper formatting
export const exportToCSV = (data, filename, reportTitle) => {
  if (!data || data.length === 0) return '';

  const headers = Object.keys(data[0]);
  const csvContent = [
    `${reportTitle}`,
    `Generated: ${new Date().toLocaleString()}`,
    '',
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        // Handle values that contain commas or quotes
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value || '';
      }).join(',')
    )
  ].join('\n');

  // Create download link
  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
};

// Export to Excel using CSV format (can be enhanced with proper Excel library)
export const exportToExcel = (data, filename, reportTitle) => {
  // For now, use CSV format which Excel can open
  exportToCSV(data, filename, reportTitle);
};

// Export to PDF (requires PDF library like jsPDF)
export const exportToPDF = (reportTitle, reportData, reportTotals, filters) => {
  // For now, use print to PDF functionality
  printReport(reportTitle, reportData, reportTotals, filters);
  
  // Note: For true PDF generation, you would need to integrate a library like:
  // - jsPDF
  // - Puppeteer (server-side)
  // - html2pdf.js
  // This is a placeholder for future enhancement
};

export default {
  generatePrintLayout,
  printReport,
  exportToCSV,
  exportToExcel,
  exportToPDF,
  COMPANY_INFO
};
