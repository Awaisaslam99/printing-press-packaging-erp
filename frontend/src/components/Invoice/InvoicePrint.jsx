import { useRef } from 'react';
import { Printer, Download } from 'lucide-react';
import Button from '../ui/Button';
import './InvoicePrint.css';

const InvoicePrint = ({ invoice, customer }) => {
  const printRef = useRef();

  const handlePrint = () => {
    const printWindow = window.open('', '', 'height=600,width=800');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invoice ${invoice.invoiceNumber}</title>
          <style>
            ${getInvoicePrintStyles()}
          </style>
        </head>
        <body>
          ${printRef.current.innerHTML}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const handlePDF = async () => {
    try {
      const { jsPDF } = await import('jspdf');
      const html2canvas = (await import('html2canvas')).default;

      const element = printRef.current;
      const canvas = await html2canvas(element, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');

      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
      pdf.save(`Invoice-${invoice.invoiceNumber}.pdf`);
    } catch (error) {
      console.error('PDF export failed:', error);
    }
  };

  return (
    <div className="invoice-print-container">
      <div className="invoice-actions">
        <Button variant="primary" size="md" onClick={handlePrint} className="flex items-center gap-2">
          <Printer size={18} />
          Print
        </Button>
        <Button variant="secondary" size="md" onClick={handlePDF} className="flex items-center gap-2">
          <Download size={18} />
          Export PDF
        </Button>
      </div>

      <div ref={printRef} className="invoice-document">
        <div className="invoice-header">
          <div className="company-info">
            <h1>INVOICE</h1>
            <p className="invoice-number">{invoice.invoiceNumber}</p>
          </div>
          <div className="company-details">
            <p className="company-name">Printing Press Solutions</p>
            <p>123 Business Street</p>
            <p>New York, NY 10001</p>
            <p>Phone: +1-555-0000</p>
            <p>Email: info@printingpress.com</p>
          </div>
        </div>

        <div className="invoice-meta">
          <div className="meta-item">
            <label>Invoice Date:</label>
            <span>{invoice.invoiceDate}</span>
          </div>
          <div className="meta-item">
            <label>Due Date:</label>
            <span>{invoice.dueDate}</span>
          </div>
          <div className="meta-item">
            <label>Invoice Number:</label>
            <span>{invoice.invoiceNumber}</span>
          </div>
        </div>

        <div className="invoice-parties">
          <div className="bill-to">
            <h3>BILL TO:</h3>
            <p className="customer-name">{customer?.business_name || customer?.name}</p>
            <p>{customer?.address}</p>
            <p>Mobile: {customer?.mobile}</p>
            <p>CNIC: {customer?.cnic}</p>
          </div>
        </div>

        <table className="invoice-items">
          <thead>
            <tr>
              <th>Description</th>
              <th>Quantity</th>
              <th>Unit Price</th>
              <th>Tax Rate</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items?.map((item, idx) => (
              <tr key={idx}>
                <td>{item.description}</td>
                <td className="text-center">{item.quantity}</td>
                <td className="text-right">${item.unitPrice.toFixed(2)}</td>
                <td className="text-center">{item.taxRate}%</td>
                <td className="text-right">${(item.quantity * item.unitPrice).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="invoice-summary">
          <div className="summary-row">
            <span>Subtotal:</span>
            <span>${invoice.subtotal?.toFixed(2)}</span>
          </div>
          <div className="summary-row">
            <span>Tax:</span>
            <span>${invoice.taxAmount?.toFixed(2)}</span>
          </div>
          {invoice.discountAmount > 0 && (
            <div className="summary-row">
              <span>Discount:</span>
              <span>-${invoice.discountAmount?.toFixed(2)}</span>
            </div>
          )}
          {invoice.shippingCost > 0 && (
            <div className="summary-row">
              <span>Shipping:</span>
              <span>${invoice.shippingCost?.toFixed(2)}</span>
            </div>
          )}
          <div className="summary-row total">
            <span>TOTAL:</span>
            <span>${invoice.totalAmount?.toFixed(2)}</span>
          </div>
        </div>

        <div className="invoice-footer">
          <p>Thank you for your business!</p>
          <p className="payment-terms">Payment Terms: {invoice.paymentTerms || 'Net 30'}</p>
          <p className="notes">{invoice.notes}</p>
        </div>
      </div>
    </div>
  );
};

function getInvoicePrintStyles() {
  return `
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: 'Arial', sans-serif;
      color: #000;
      background: white;
      padding: 20px;
    }

    .invoice-document {
      max-width: 210mm;
      height: 297mm;
      margin: 0 auto;
      padding: 40px;
      background: white;
      box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
      page-break-after: always;
    }

    .invoice-header {
      display: flex;
      justify-content: space-between;
      margin-bottom: 40px;
      border-bottom: 2px solid #333;
      padding-bottom: 20px;
    }

    .company-info h1 {
      font-size: 32px;
      font-weight: bold;
      margin-bottom: 10px;
    }

    .invoice-number {
      font-size: 14px;
      color: #666;
    }

    .company-details {
      text-align: right;
      font-size: 12px;
      line-height: 1.6;
    }

    .company-details p {
      margin: 2px 0;
    }

    .invoice-meta {
      display: flex;
      justify-content: space-between;
      margin-bottom: 30px;
      font-size: 12px;
    }

    .meta-item {
      display: flex;
      flex-direction: column;
    }

    .meta-item label {
      font-weight: bold;
      margin-bottom: 5px;
    }

    .invoice-parties {
      margin-bottom: 30px;
    }

    .bill-to h3 {
      font-size: 12px;
      font-weight: bold;
      margin-bottom: 10px;
      text-transform: uppercase;
    }

    .customer-name {
      font-weight: bold;
      margin-bottom: 5px;
    }

    .bill-to p {
      font-size: 11px;
      line-height: 1.5;
      margin: 2px 0;
    }

    .invoice-items {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 30px;
      font-size: 11px;
    }

    .invoice-items thead {
      background-color: #f0f0f0;
      border-top: 1px solid #333;
      border-bottom: 1px solid #333;
    }

    .invoice-items th {
      padding: 10px;
      text-align: left;
      font-weight: bold;
    }

    .invoice-items td {
      padding: 8px 10px;
      border-bottom: 1px solid #ddd;
    }

    .text-center {
      text-align: center;
    }

    .text-right {
      text-align: right;
    }

    .invoice-summary {
      margin-left: auto;
      width: 300px;
      margin-bottom: 30px;
      font-size: 12px;
    }

    .summary-row {
      display: flex;
      justify-content: space-between;
      padding: 5px 0;
      border-bottom: 1px solid #ddd;
    }

    .summary-row.total {
      font-weight: bold;
      font-size: 14px;
      border-top: 2px solid #333;
      border-bottom: 2px solid #333;
      padding: 10px 0;
      margin-top: 10px;
    }

    .invoice-footer {
      text-align: center;
      font-size: 10px;
      color: #666;
      border-top: 1px solid #ddd;
      padding-top: 20px;
    }

    .payment-terms {
      margin-top: 10px;
      font-weight: bold;
    }

    .notes {
      margin-top: 10px;
      font-style: italic;
    }

    @media print {
      body {
        padding: 0;
      }

      .invoice-document {
        box-shadow: none;
        max-width: 100%;
        height: auto;
        margin: 0;
        padding: 0;
      }
    }
  `;
}

export default InvoicePrint;
