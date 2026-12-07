import { useState, useEffect } from 'react';
import { X, Printer, Download } from 'lucide-react';
import Button from './ui/Button';
import invoiceHeader1Image from '../images/invoice_header1.jpg';
import invoiceHeader2Image from '../images/invoice_header2.jpg';
import invoiceHeader3Image from '../images/invoice_header3.jpg';
import invoiceHeader1Css from '../styles/InvoiceHeader1.css?raw';
import invoiceHeader2Css from '../styles/InvoiceHeader2.css?raw';
import invoiceHeader3Css from '../styles/InvoiceHeader3.css?raw';

const InvoiceWebView = ({ invoice, isOpen, onClose, style = 'header1' }) => {
  const [invoiceHTML, setInvoiceHTML] = useState('');
  const [loading, setLoading] = useState(true);

  // Format currency
  const formatPKR = (amount) => {
    return `PKR ${amount.toLocaleString()}`;
  };

  // Get status badge class
  const getStatusBadgeClass = (status) => {
    const statusLower = status?.toLowerCase() || 'unpaid';
    if (statusLower === 'paid') return 'status-paid';
    if (statusLower === 'partial' || statusLower === 'partially_paid') return 'status-partial';
    return 'status-unpaid';
  };

  // Get status label
  const getStatusLabel = (status) => {
    const statusLower = status?.toLowerCase() || 'unpaid';
    if (statusLower === 'paid') return 'Paid';
    if (statusLower === 'partial' || statusLower === 'partially_paid') return 'Partial';
    return 'Unpaid';
  };

  // Get header image based on style
  const getHeaderImage = () => {
    switch (style) {
      case 'header2':
        return invoiceHeader2Image;
      case 'header3':
        return invoiceHeader3Image;
      default:
        return invoiceHeader1Image;
    }
  };

  const getHeaderCss = () => {
    switch (style) {
      case 'header2':
        return invoiceHeader2Css;
      case 'header3':
        return invoiceHeader3Css;
      default:
        return invoiceHeader1Css;
    }
  };

  // Generate invoice HTML
  const generateInvoiceHTML = () => {
    if (!invoice) return '';

    const customerName = invoice.customer?.name || invoice.customer_name || invoice.name || 'N/A';
    const customerMobile = invoice.customer?.mobile || invoice.customer_mobile || 'N/A';
    const customerAddress = invoice.customer?.address || '';
    const customerCity = invoice.customer?.city || '';
    const items = invoice.items || [];
    const subTotal = Number(invoice.sub_total || 0);
    const discountAmount = Number(invoice.discount_amount || 0);
    const taxAmount = Number(invoice.tax_amount || 0);
    const grandTotal = Number(invoice.grand_total || 0);
    const amountPaid = Number(invoice.amount_paid || 0);
    const dueAmount = Math.max(grandTotal - amountPaid, 0);

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invoice ${invoice.invoice_number || 'N/A'}</title>
          <style>${getHeaderCss()}</style>
          <style>
            body {
              margin: 0;
              padding: 20px;
              background: white;
            }
            @media print {
              body {
                margin: 0;
                padding: 0;
              }
            }
          </style>
        </head>
        <body>
          <div class="invoice-container-header${style.slice(-1)}">
            <!-- Header Section -->
            <div class="header-section-header${style.slice(-1)}">
              <img src="${getHeaderImage()}" alt="Invoice Header" class="header-image-header${style.slice(-1)}" />
              <h1 class="invoice-title-header${style.slice(-1)}">INVOICE</h1>
              <div class="invoice-number-header${style.slice(-1)}">Invoice #: ${invoice.invoice_number || 'N/A'}</div>
              <div class="invoice-date-header${style.slice(-1)}">Date: ${invoice.invoice_date ? new Date(invoice.invoice_date).toLocaleDateString() : 'N/A'}</div>
            </div>

            <!-- Customer and Business Info Section -->
            <div class="info-section-header${style.slice(-1)}">
              <div class="info-box-header${style.slice(-1)}">
                <div class="info-title-header${style.slice(-1)}">Customer Information</div>
                <div class="info-content-header${style.slice(-1)}">
                  <div class="customer-name-header${style.slice(-1)}">${customerName}</div>
                  <div>Mobile: ${customerMobile}</div>
                  ${customerAddress ? `<div>Address: ${customerAddress}</div>` : ''}
                  ${customerCity ? `<div>City: ${customerCity}</div>` : ''}
                </div>
              </div>
              
              <div class="info-box-header${style.slice(-1)}">
                <div class="info-title-header${style.slice(-1)}">Business Information</div>
                <div class="info-content-header${style.slice(-1)}">
                  <div class="business-name-header${style.slice(-1)}">Zain Khusnood Printers</div>
                  <div>Phone: +92 300 1234567</div>
                  <div>Email: info@zainkhusnood.com</div>
                  <div>Address: Main Market, Lahore</div>
                </div>
              </div>
            </div>

            <!-- Items Table -->
            <table class="items-table-header${style.slice(-1)}">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Quantity</th>
                  <th>Unit Price</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                ${items.map(item => `
                  <tr>
                    <td class="item-description-header${style.slice(-1)}">${item.description || 'N/A'}</td>
                    <td class="item-quantity-header${style.slice(-1)}">${item.quantity || 0}</td>
                    <td class="item-price-header${style.slice(-1)}">${formatPKR(item.unit_price || 0)}</td>
                    <td class="item-total-header${style.slice(-1)}">${formatPKR((item.quantity || 0) * (item.unit_price || 0))}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>

            <!-- Total Section -->
            <div class="total-section-header${style.slice(-1)}">
              <div class="payment-title-header${style.slice(-1)}">Payment Summary</div>
              <div class="payment-container-header${style.slice(-1)}">
                <div class="financial-section-header${style.slice(-1)}">
                  <div class="section-title-header${style.slice(-1)}">Financial Details</div>
                  <div class="financial-details-header${style.slice(-1)}">
                    <div class="detail-row-header${style.slice(-1)}">
                      <span class="detail-label-header${style.slice(-1)}">Sub Total:</span>
                      <span class="detail-value-header${style.slice(-1)}">${formatPKR(subTotal)}</span>
                    </div>
                    ${discountAmount > 0 ? `
                      <div class="detail-row-header${style.slice(-1)}">
                        <span class="detail-label-header${style.slice(-1)}">Discount:</span>
                        <span class="detail-value-header${style.slice(-1)}">-${formatPKR(discountAmount)}</span>
                      </div>
                    ` : ''}
                    ${taxAmount > 0 ? `
                      <div class="detail-row-header${style.slice(-1)}">
                        <span class="detail-label-header${style.slice(-1)}">Tax:</span>
                        <span class="detail-value-header${style.slice(-1)}">${formatPKR(taxAmount)}</span>
                      </div>
                    ` : ''}
                    <div class="detail-row-header${style.slice(-1)}">
                      <span class="detail-label-header${style.slice(-1)}">Grand Total:</span>
                      <span class="detail-value-header${style.slice(-1)}">${formatPKR(grandTotal)}</span>
                    </div>
                  </div>
                </div>
                
                <div class="payment-status-section-header${style.slice(-1)}">
                  <div class="section-title-header${style.slice(-1)}">Payment Status</div>
                  <div class="payment-status-details-header${style.slice(-1)}">
                    <div class="detail-row-header${style.slice(-1)}">
                      <span class="detail-label-header${style.slice(-1)}">Status:</span>
                      <span class="status-badge-header${style.slice(-1)} ${getStatusBadgeClass(invoice.status)}">${getStatusLabel(invoice.status)}</span>
                    </div>
                    <div class="detail-row-header${style.slice(-1)}">
                      <span class="detail-label-header${style.slice(-1)}">Amount Paid:</span>
                      <span class="detail-value-header${style.slice(-1)}">${formatPKR(amountPaid)}</span>
                    </div>
                    <div class="detail-row-header${style.slice(-1)}">
                      <span class="detail-label-header${style.slice(-1)}">Due Amount:</span>
                      <span class="detail-value-header${style.slice(-1)}">${formatPKR(dueAmount)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            ${invoice.notes ? `
              <!-- Notes Section -->
              <div class="notes-section-header${style.slice(-1)}">
                <div class="notes-title-header${style.slice(-1)}">Notes</div>
                <div class="notes-content-header${style.slice(-1)}">${invoice.notes}</div>
              </div>
            ` : ''}

            <!-- Footer -->
            <div class="footer-section-header${style.slice(-1)}">
              <div class="footer-text-header${style.slice(-1)}">Thank you for your business!</div>
              <div class="footer-text-header${style.slice(-1)}">Zain Khusnood Printers | Quality Printing Services</div>
              <div class="footer-text-header${style.slice(-1)}">Generated on ${new Date().toLocaleDateString()}</div>
            </div>
          </div>
        </body>
      </html>
    `;
  };

  useEffect(() => {
    if (isOpen && invoice) {
      setLoading(true);
      const html = generateInvoiceHTML();
      setInvoiceHTML(html);
      setLoading(false);
    }
  }, [invoice, isOpen, style]);

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(invoiceHTML);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 500);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([invoiceHTML], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Invoice_${invoice?.invoice_number || 'N/A'}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800">
            Invoice Preview - Style {style.slice(-1).toUpperCase()}
          </h2>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              Print
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownload}
              className="flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="p-2"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-gray-500">Loading invoice...</div>
            </div>
          ) : (
            <iframe
              srcDoc={invoiceHTML}
              className="w-full h-full border-0"
              title="Invoice Preview"
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default InvoiceWebView;
