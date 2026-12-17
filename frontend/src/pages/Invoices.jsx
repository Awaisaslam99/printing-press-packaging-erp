import { useState, useEffect, useRef } from 'react';
// Invoices component - JSX syntax verified
import { motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { Plus, Search, MoreVertical, Eye, X, Edit, Trash2, FileText, Package, Calculator, Printer, Building2, Users, ShoppingCart, CreditCard, DollarSign, CheckCircle, Calendar, Filter, TrendingUp, AlertCircle, BarChart2 } from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import PaymentModal from '../components/PaymentModal';
import { invoiceService } from '../services/invoiceService';
import { customerService } from '../services/customerService';
import { paymentService } from '../services/paymentService';
import { jobService } from '../services/jobService';
import invoiceHeader1Image from '../images/invoice_header1.jpg';
import invoiceHeader2Image from '../images/invoice_header2.jpg';
import invoiceHeader3Image from '../images/invoice_header3.jpg';
import invoiceViewHeaderImage from '../images/invoice_view_header.jpg';
import invoiceBrandHeaderImage from '../images/invoice_header.jpg';
import invoiceHeader1Css from '../styles/InvoiceHeader1.css?raw';
import invoiceHeader2Css from '../styles/InvoiceHeader2.css?raw';
import invoiceHeader3Css from '../styles/InvoiceHeader3.css?raw';

const Invoices = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [invoices, setInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateRangeStart, setDateRangeStart] = useState('');
  const [dateRangeEnd, setDateRangeEnd] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'paid', 'unpaid'
  const [showAddModal, setShowAddModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [showDropdown, setShowDropdown] = useState(null);
  const [invoicePayments, setInvoicePayments] = useState([]);
  const [showPrintPreviewModal, setShowPrintPreviewModal] = useState(false);
  const [printPreviewUrl, setPrintPreviewUrl] = useState('');
  const printPreviewFrameRef = useRef(null);
  const lastPrintPreviewUrlRef = useRef(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState('');
  const [paymentMessageType, setPaymentMessageType] = useState('info');
  const [paymentFormData, setPaymentFormData] = useState({
    invoice_id: '',
    customer_id: '',
    amount: '',
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'cash',
    reference_number: '',
    notes: ''
  });
  const [formData, setFormData] = useState({
    invoice_type: 'business', // 'business', 'walk-through', or 'temporary'
    customer_id: '',
    customer_name: '',
    customer_mobile: '',
    job_id: null,
    invoice_date: new Date().toISOString().split('T')[0],
    due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    discount_percent: 0,
    tax_percent: 0,
    status: 'Unpaid',
    notes: '',
    // BRD §4: advance balance use against an invoice must be an explicit
    // allocation, never automatic - unchecked by default.
    applyAdvanceBalance: false,
    items: [{ description: '', quantity: 1, unit_price: 0 }]
  });
  // Completed, not-yet-invoiced jobs for the currently selected business
  // customer - lets "Select Completed Job" (item 30) load a job's
  // description/quantity straight into the invoice instead of typing it manually.
  const [completedJobs, setCompletedJobs] = useState([]);

  // Fetch invoices and customers from API
  useEffect(() => {
    fetchInvoices();
    fetchCustomers();
  }, []);

  // Item 30: whenever a business customer is picked on the invoice form,
  // load that customer's completed-but-not-yet-invoiced jobs so one can be
  // selected into the invoice instead of describing it manually.
  useEffect(() => {
    const loadCompletedJobs = async () => {
      if (formData.invoice_type !== 'business' || !formData.customer_id) {
        setCompletedJobs([]);
        return;
      }
      try {
        const res = await jobService.getAll({ status: 'done', customerId: formData.customer_id, unbilled: true, limit: 100 });
        setCompletedJobs(res.data || []);
      } catch (err) {
        console.error('Failed to load completed jobs for customer:', err);
        setCompletedJobs([]);
      }
    };
    loadCompletedJobs();
  }, [formData.invoice_type, formData.customer_id]);

  const handleSelectCompletedJob = (jobId) => {
    const job = completedJobs.find((j) => String(j.id) === String(jobId));
    setFormData((prev) => ({
      ...prev,
      job_id: job ? job.id : null,
      items: job
        ? [{ description: job.title || job.job_number, quantity: job.quantity || 1, unit_price: prev.items[0]?.unit_price || 0 }, ...prev.items.slice(1)]
        : prev.items
    }));
  };

  useEffect(() => {
    const payload = location?.state?.createInvoiceForCustomer;
    if (!payload?.id) return;

    setSelectedInvoice(null);

    if (payload.customer_type === 'walk-through') {
      setFormData((prev) => ({
        ...prev,
        invoice_type: 'walk-through',
        customer_id: String(payload.id), // Pass the existing customer ID
        customer_name: payload.name || '',
        customer_mobile: payload.mobile || '',
        invoice_date: new Date().toISOString().split('T')[0],
        due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        status: 'Unpaid'
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        invoice_type: 'business',
        customer_id: String(payload.id),
        customer_name: '',
        customer_mobile: '',
        invoice_date: new Date().toISOString().split('T')[0],
        due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        status: 'Unpaid'
      }));
    }

    setShowAddModal(true);
    navigate(location.pathname, { replace: true, state: {} });
  }, [location?.state, location?.pathname, navigate]);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const data = await invoiceService.getAll({ limit: 10000 });
      const dbInvoices = data.data || [];
      
      // Get temporary invoices from session storage
      const tempInvoices = JSON.parse(sessionStorage.getItem('temporaryInvoices') || '[]');
      
      // Combine database invoices with temporary invoices
      const allInvoices = [...dbInvoices, ...tempInvoices];
      allInvoices.sort((a, b) => {
        const aDate = new Date(a?.invoice_date || 0).getTime();
        const bDate = new Date(b?.invoice_date || 0).getTime();
        if (bDate !== aDate) return bDate - aDate;

        const aId = typeof a?.id === 'number' ? a.id : 0;
        const bId = typeof b?.id === 'number' ? b.id : 0;
        return bId - aId;
      });
      setInvoices(allInvoices);
    } catch (error) {
      console.error('Failed to fetch invoices:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      const data = await customerService.getAll();
      console.log('Customers data loaded:', data.data);
      console.log('Business customers:', data.data?.filter(c => c.customer_type === 'business'));
      setCustomers(data.data || []);
    } catch (error) {
      console.error('Failed to fetch customers:', error);
    }
  };

  const filteredInvoices = invoices.filter(inv => {
    // Text search
    const matchesSearch = !searchTerm ||
      inv.invoice_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.customer?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.customer?.business_name?.toLowerCase().includes(searchTerm.toLowerCase());

    // Date range filter (based on invoice_date)
    let matchesDate = true;
    if (dateRangeStart || dateRangeEnd) {
      const invDate = inv.invoice_date ? inv.invoice_date.toString().slice(0, 10) : '';
      if (dateRangeStart && invDate < dateRangeStart) matchesDate = false;
      if (dateRangeEnd && invDate > dateRangeEnd) matchesDate = false;
    }

    // Status filter
    let matchesStatus = true;
    if (statusFilter === 'paid') {
      matchesStatus = inv.payment_status === 'paid' || inv.status === 'paid';
    } else if (statusFilter === 'unpaid') {
      matchesStatus = inv.payment_status !== 'paid' && inv.status !== 'paid';
    }

    return matchesSearch && matchesDate && matchesStatus;
  });

  // Stats computed over ALL invoices (not filtered) for accurate totals when date range applied
  const statsInvoices = invoices.filter(inv => {
    if (!dateRangeStart && !dateRangeEnd) return true;
    const invDate = inv.invoice_date ? inv.invoice_date.toString().slice(0, 10) : '';
    if (dateRangeStart && invDate < dateRangeStart) return false;
    if (dateRangeEnd && invDate > dateRangeEnd) return false;
    return true;
  });

  const statsTotal = statsInvoices.length;
  const statsTotalAmount = statsInvoices.reduce((s, inv) => s + Number(inv.grand_total || inv.total_amount || 0), 0);
  const statsPaidCount = statsInvoices.filter(inv => inv.payment_status === 'paid' || inv.status === 'paid').length;
  const statsPaidAmount = statsInvoices.filter(inv => inv.payment_status === 'paid' || inv.status === 'paid').reduce((s, inv) => s + Number(inv.grand_total || inv.total_amount || 0), 0);
  const statsUnpaidCount = statsInvoices.filter(inv => inv.payment_status !== 'paid' && inv.status !== 'paid').length;
  const statsUnpaidAmount = statsInvoices.filter(inv => inv.payment_status !== 'paid' && inv.status !== 'paid').reduce((s, inv) => s + Number(inv.amount_due || Math.max((inv.grand_total || inv.total_amount || 0) - (inv.amount_paid || 0), 0)), 0);

  const totalPages = Math.ceil(filteredInvoices.length / itemsPerPage) || 1;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredInvoices.slice(indexOfFirstItem, indexOfLastItem);

  // Format currency for PKR
  const formatPKR = (amount) => {
    return `PKR ${amount.toLocaleString()}`;
  };

  // Format invoice number to display format
  const formatInvoiceNumber = (invoiceNumber) => {
    return invoiceNumber || 'N/A';
  };

  const getInvoiceDueAmount = (invoice) => {
    const total = Number(invoice?.grand_total || 0);
    const paid = Number(invoice?.amount_paid || 0);
    return Math.max(total - paid, 0);
  };

  const openPaymentForInvoice = (invoice) => {
    if (!invoice || invoice.invoice_type === 'temporary') return;

    const invoiceId = invoice?.id;
    const customerId = invoice?.customer_id || invoice?.customer?.id;
    const due = getInvoiceDueAmount(invoice);

    setPaymentMessage('');
    setPaymentMessageType('info');
    setPaymentFormData({
      invoice_id: invoiceId ? String(invoiceId) : '',
      customer_id: customerId ? String(customerId) : '',
      amount: due ? String(due) : '',
      payment_date: new Date().toISOString().split('T')[0],
      payment_method: 'cash',
      reference_number: '',
      notes: ''
    });
    
    // CRITICAL: Set selectedInvoice so PaymentModal can access it
    setSelectedInvoice(invoice);
    
    setShowPaymentModal(true);
  };

  const submitInvoicePayment = async () => {
    try {
      // Enhanced validation
      if (!paymentFormData.invoice_id) {
        setPaymentMessageType('error');
        setPaymentMessage('Invoice not selected');
        return;
      }
      if (!paymentFormData.customer_id) {
        setPaymentMessageType('error');
        setPaymentMessage('Customer not found for selected invoice');
        return;
      }
      if (!paymentFormData.amount || Number(paymentFormData.amount) <= 0) {
        setPaymentMessageType('error');
        setPaymentMessage('Enter a valid amount');
        return;
      }
      if (!paymentFormData.payment_date) {
        setPaymentMessageType('error');
        setPaymentMessage('Payment date is required');
        return;
      }
      if (!paymentFormData.payment_method) {
        setPaymentMessageType('error');
        setPaymentMessage('Payment method is required');
        return;
      }

      setPaymentSubmitting(true);
      setPaymentMessageType('info');
      setPaymentMessage('Recording payment...');

      // Enhanced payload validation
      const payload = {
        invoice_id: parseInt(paymentFormData.invoice_id, 10),
        customer_id: parseInt(paymentFormData.customer_id, 10),
        amount: Number(paymentFormData.amount),
        payment_date: paymentFormData.payment_date,
        payment_method: paymentFormData.payment_method,
        reference_number: paymentFormData.reference_number?.trim() || '',
        notes: paymentFormData.notes?.trim() || ''
      };

      // Log payload for debugging
      console.log('Submitting payment payload:', payload);

      const result = await paymentService.create(payload);
      
      // Validate response
      if (!result || !result.data) {
        throw new Error('Invalid response from server');
      }

      setPaymentMessageType('success');
      setPaymentMessage(`Payment recorded: ${result.data.paymentNumber || 'Success'}`);

      // Close modal and refresh data
      setTimeout(() => {
        setShowPaymentModal(false);
        fetchInvoices();
      }, 1500);
    } catch (error) {
      console.error('Payment submission error:', error);
      
      // Enhanced error handling
      let errorMessage = 'Failed to record payment';
      
      if (error.response) {
        // Server responded with error status
        errorMessage = error.response.data?.message || error.response.statusText || 'Server error occurred';
      } else if (error.request) {
        // Network error
        errorMessage = 'Network error. Please check your connection and try again.';
      } else if (error.message) {
        // Other error
        errorMessage = error.message;
      }
      
      setPaymentMessageType('error');
      setPaymentMessage(errorMessage);
    } finally {
      setPaymentSubmitting(false);
    }
  };

  // Calculate total amount for an item
  const calculateItemTotal = (item) => {
    return (item.quantity || 0) * (item.unit_price || 0);
  };

  // Calculate sub total from all items
  const calculateSubTotal = () => {
    return formData.items.reduce((sum, item) => {
      return sum + calculateItemTotal(item);
    }, 0);
  };

  // Calculate discount/tax amounts from their percentage of the sub total
  const calculateDiscountAmount = () => {
    const subTotal = calculateSubTotal();
    return subTotal * (Number(formData.discount_percent) || 0) / 100;
  };

  const calculateTaxAmount = () => {
    const subTotal = calculateSubTotal();
    return subTotal * (Number(formData.tax_percent) || 0) / 100;
  };

  // Derive the discount/tax percentage an already-saved invoice was using,
  // since the backend only stores the resulting PKR amount.
  const invoiceDiscountPercent = (invoice) => {
    const subTotal = Number(invoice?.sub_total || 0);
    return subTotal > 0 ? (Number(invoice?.discount_amount || 0) / subTotal) * 100 : 0;
  };

  const invoiceTaxPercent = (invoice) => {
    const subTotal = Number(invoice?.sub_total || 0);
    return subTotal > 0 ? (Number(invoice?.tax_amount || 0) / subTotal) * 100 : 0;
  };

  // Calculate grand total
  const calculateGrandTotal = () => {
    const subTotal = calculateSubTotal();
    return subTotal - calculateDiscountAmount() + calculateTaxAmount();
  };

  const getStatusBadgeColor = (status) => {
    const colors = {
      'Paid': 'badge-success',
      'Unpaid': 'badge-danger',
      'Partial': 'badge-warning'
    };
    return colors[status] || 'badge-primary';
  };

  const getStatusLabel = (status) => {
    return status || 'Unknown';
  };

  // Action handlers
  const handleAddInvoice = async () => {
    try {
      console.log('Sending invoice data:', formData);
      console.log('Invoice type:', formData.invoice_type);
      console.log('Customer ID:', formData.customer_id);
      console.log('Customer Name:', formData.customer_name);
      console.log('Customer Mobile:', formData.customer_mobile);
      console.log('Available customers:', customers);
      console.log('Business customers:', customers.filter(c => c.customer_type === 'business'));
      
      let response;
      
      // Validate form based on invoice type
      if (formData.invoice_type === 'business' && !formData.customer_id) {
        alert('Please select a business customer');
        return;
      }
      if (formData.invoice_type === 'walk-through' && (!formData.customer_name || !formData.customer_mobile)) {
        alert('Please enter customer name and mobile number for walk-in customer');
        return;
      }
      if (formData.invoice_type === 'temporary' && (!formData.customer_name || !formData.customer_mobile)) {
        alert('Please enter customer name and mobile number for temporary invoice');
        return;
      }
      
      // Additional validation for empty strings
      if (formData.invoice_type === 'walk-through' && (formData.customer_name.trim() === '' || formData.customer_mobile.trim() === '')) {
        alert('Customer name and mobile number cannot be empty');
        return;
      }
      if (formData.invoice_type === 'temporary' && (formData.customer_name.trim() === '' || formData.customer_mobile.trim() === '')) {
        alert('Customer name and mobile number cannot be empty');
        return;
      }
      
      // Drop any fully blank item rows (e.g. an accidental extra "Add Another
      // Item" click that was never filled in) instead of saving them.
      const validItems = formData.items.filter(
        (item) => (item.description || '').trim() !== '' && Number(item.quantity) > 0
      );
      if (validItems.length === 0) {
        alert('Please add at least one item with a description and quantity');
        return;
      }

      // Calculate totals from the valid items only
      const calculatedSubTotal = validItems.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unit_price) || 0), 0);
      const calculatedDiscountAmount = calculatedSubTotal * (Number(formData.discount_percent) || 0) / 100;
      const calculatedTaxAmount = calculatedSubTotal * (Number(formData.tax_percent) || 0) / 100;
      const calculatedGrandTotal = calculatedSubTotal - calculatedDiscountAmount + calculatedTaxAmount;
      
      if (formData.invoice_type === 'temporary') {
        // Handle temporary invoice - store in session only
        const tempInvoiceNumber = generateTempInvoiceNumber();
        const tempInvoice = {
          id: `temp_${Date.now()}`,
          invoice_number: tempInvoiceNumber,
          invoice_type: 'temporary',
          name: formData.customer_name,
          customer_mobile: formData.customer_mobile,
          invoice_date: formData.invoice_date,
          due_date: formData.due_date,
          items: validItems,
          sub_total: calculatedSubTotal,
          discount_amount: calculatedDiscountAmount,
          tax_amount: calculatedTaxAmount,
          grand_total: calculatedGrandTotal,
          status: formData.status,
          notes: formData.notes,
          created_at: new Date().toISOString()
        };
        
        // Store in session storage
        const existingTempInvoices = JSON.parse(sessionStorage.getItem('temporaryInvoices') || '[]');
        existingTempInvoices.push(tempInvoice);
        sessionStorage.setItem('temporaryInvoices', JSON.stringify(existingTempInvoices));
        
        console.log('Temporary invoice created:', tempInvoice);
        alert(`Temporary Invoice created successfully!\nInvoice Number: ${tempInvoiceNumber}\nNote: This invoice is stored in session only.`);
        
        setShowAddModal(false);
        setSelectedInvoice(null);
        resetFormData();
        fetchInvoices(); // Refresh the invoice list to show the new temporary invoice
        return;
      }
      
      if (selectedInvoice && selectedInvoice.id) {
        // Update existing invoice
        console.log('Updating invoice with ID:', selectedInvoice.id);
        
        // Check if this is a temporary invoice
        if (selectedInvoice.invoice_type === 'temporary' || selectedInvoice.id.toString().startsWith('temp_')) {
          // Update temporary invoice in session storage
          const tempInvoices = JSON.parse(sessionStorage.getItem('temporaryInvoices') || '[]');
          const invoiceIndex = tempInvoices.findIndex(inv => inv.id === selectedInvoice.id);
          
          if (invoiceIndex === -1) {
            alert('Temporary invoice not found');
            return;
          }
          
          // Update the temporary invoice
          const updatedTempInvoice = {
            ...tempInvoices[invoiceIndex],
            name: formData.customer_name,
            customer_mobile: formData.customer_mobile,
            invoice_date: formData.invoice_date,
            due_date: formData.due_date,
            items: validItems,
            sub_total: calculatedSubTotal,
            discount_amount: calculatedDiscountAmount,
            tax_amount: calculatedTaxAmount,
            grand_total: calculatedGrandTotal,
            status: formData.status,
            notes: formData.notes,
            updated_at: new Date().toISOString()
          };
          
          tempInvoices[invoiceIndex] = updatedTempInvoice;
          sessionStorage.setItem('temporaryInvoices', JSON.stringify(tempInvoices));
          
          console.log('Temporary invoice updated in session:', updatedTempInvoice);
          alert('Temporary invoice updated successfully!');
          fetchInvoices(); // Refresh the invoice list to show the updated temporary invoice
        } else {
          // Update regular invoice in database
          const updateData = {
            ...formData,
            // Only include customer_id for business invoices, and ensure it's a number
            customer_id: (formData.invoice_type === 'business' || formData.invoice_type === 'walk-through') && formData.customer_id ? parseInt(formData.customer_id, 10) : undefined,
            ...(formData.invoice_type === 'walk-through' && { name: formData.customer_name, customer_name: undefined }),
            // Remove customer_name and customer_mobile for business invoices
            ...(formData.invoice_type === 'business' && { customer_name: undefined, customer_mobile: undefined, name: undefined }),
            items: validItems,
            sub_total: calculatedSubTotal,
            discount_amount: calculatedDiscountAmount,
            tax_amount: calculatedTaxAmount,
            grand_total: calculatedGrandTotal
          };

          console.log('Form data being sent:', updateData);
          console.log('Calculated sub_total:', calculatedSubTotal);
          console.log('Calculated grand_total:', calculatedGrandTotal);
          
          response = await invoiceService.update(selectedInvoice.id, updateData);
          console.log('Invoice updated:', response);
          console.log('Updated invoice data:', response.data);
          alert('Invoice updated successfully!');
        }
      } else {
        // Create new invoice
        console.log('Original formData.customer_id:', formData.customer_id, 'type:', typeof formData.customer_id);
        console.log('Invoice type:', formData.invoice_type);
        console.log('Customer name:', formData.customer_name);
        console.log('Customer mobile:', formData.customer_mobile);
        
        const createData = {
          ...formData,
          items: validItems,
          discount_amount: calculatedDiscountAmount,
          tax_amount: calculatedTaxAmount,
          // Include customer_id for business invoices and walk-through invoices when available
          customer_id: (formData.invoice_type === 'business' && formData.customer_id) ||
                      (formData.invoice_type === 'walk-through' && formData.customer_id) ?
                      parseInt(formData.customer_id, 10) : undefined,
          // Backend validation expects `name` for walk-through/temporary invoices
          ...(formData.invoice_type === 'walk-through' && { name: formData.customer_name }),
          ...(formData.invoice_type === 'temporary' && { name: formData.customer_name }),
          // Remove customer_name and customer_mobile for business invoices only
          ...(formData.invoice_type === 'business' && { customer_name: undefined, customer_mobile: undefined, name: undefined })
        };

        if (formData.invoice_type === 'walk-through') {
          createData.customer_name = undefined;
        }

        console.log('Processed createData.customer_id:', createData.customer_id, 'type:', typeof createData.customer_id);
        console.log('Final createData being sent to backend:', JSON.stringify(createData, null, 2));
        response = await invoiceService.create(createData);
        console.log('Invoice created:', response);
        
        // Show success message with invoice number
        const invoiceNumber = response.data?.invoice_number || 'Unknown';
        alert(`Invoice created successfully!\nInvoice Number: ${invoiceNumber}`);
      }
      
      setShowAddModal(false);
      setSelectedInvoice(null);
      resetFormData();
      fetchInvoices();
    } catch (error) {
      console.error('Failed to save invoice:', error);
      
      // Show detailed validation errors if available
      if (error.response?.data?.errors) {
        const errorMessages = error.response.data.errors.map(err => err.message || err).join('\n');
        alert(`Validation failed:\n${errorMessages}`);
      } else {
        const action = selectedInvoice && selectedInvoice.id ? 'update' : 'create';
        alert(`Failed to ${action} invoice: ${error.response?.data?.message || error.message}`);
      }
    }
  };

  // Generate temporary invoice number
  const generateTempInvoiceNumber = () => {
    const existingTempInvoices = JSON.parse(sessionStorage.getItem('temporaryInvoices') || '[]');
    let maxNum = 0;
    
    existingTempInvoices.forEach(inv => {
      if (inv.invoice_number && inv.invoice_number.startsWith('Temp-')) {
        const parts = inv.invoice_number.split('-');
        if (parts.length === 2 && parts[0] === 'Temp') {
          const num = parseInt(parts[1], 10);
          if (!isNaN(num) && num > maxNum) {
            maxNum = num;
          }
        }
      }
    });
    
    const nextNumber = (maxNum + 1).toString().padStart(4, '0');
    return `Temp-${nextNumber}`;
  };

  // Reset form data
  const resetFormData = () => {
    setFormData({
      invoice_type: 'business',
      customer_id: '',
      customer_name: '',
      customer_mobile: '',
      job_id: null,
      invoice_date: new Date().toISOString().split('T')[0],
      due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      discount_percent: 0,
      tax_percent: 0,
      status: 'Unpaid',
      notes: '',
      applyAdvanceBalance: false,
      items: [
        { description: '', quantity: 1, unit_price: 0 }
      ]
    });
  };

  const handleViewInvoice = async (invoice) => {
    console.log('View invoice:', invoice.invoice_number, 'ID:', invoice.id);
    
    try {
      let fullInvoice;
      
      // Check if this is a temporary invoice (stored in session)
      if (invoice.invoice_type === 'temporary' || invoice.id.toString().startsWith('temp_')) {
        console.log('Viewing temporary invoice from session storage');
        
        // Get temporary invoice from session storage
        const tempInvoices = JSON.parse(sessionStorage.getItem('temporaryInvoices') || '[]');
        fullInvoice = tempInvoices.find(inv => inv.id === invoice.id);
        
        if (!fullInvoice) {
          alert('Temporary invoice not found');
          return;
        }
        
        console.log('Temporary invoice data for viewing:', fullInvoice);
      } else {
        // Fetch regular invoice from database
        console.log('Fetching invoice details for view with ID:', invoice.id);
        const fullInvoiceResponse = await invoiceService.getById(invoice.id);
        fullInvoice = fullInvoiceResponse.data;
        
        console.log('Full invoice data for viewing:', fullInvoice);
        console.log('Invoice customer data:', fullInvoice.customer);
        console.log('Invoice items data:', fullInvoice.items);
      }
      
      // Ensure we have valid data before showing modal
      if (fullInvoice) {
        setSelectedInvoice(fullInvoice);
        setShowViewModal(true);

        if (invoice.invoice_type === 'temporary' || invoice.id.toString().startsWith('temp_')) {
          setInvoicePayments([]);
        } else {
          try {
            const paymentsResponse = await paymentService.getByInvoice(invoice.id, { limit: 100 });
            setInvoicePayments(paymentsResponse.data || []);
          } catch (paymentError) {
            console.error('Failed to fetch payment history:', paymentError);
            setInvoicePayments([]);
          }
        }
      } else {
        console.error('No invoice data received');
        alert('No invoice data available');
      }
    } catch (error) {
      console.error('Failed to fetch invoice details for viewing:', error);
      alert('Failed to load invoice details for viewing');
    }
  };

  
  const handleMoreOptions = (invoice, event) => {
    event.preventDefault();
    event.stopPropagation();
    setShowDropdown(showDropdown === invoice.id ? null : invoice.id);
  };

  const handleEditInvoice = async (invoice) => {
    console.log('Edit invoice:', invoice.invoice_number, 'ID:', invoice.id);
    setShowDropdown(null);
    
    try {
      let fullInvoice;
      
      // Check if this is a temporary invoice (stored in session)
      if (invoice.invoice_type === 'temporary' || invoice.id.toString().startsWith('temp_')) {
        console.log('Editing temporary invoice from session storage');
        
        // Get temporary invoice from session storage
        const tempInvoices = JSON.parse(sessionStorage.getItem('temporaryInvoices') || '[]');
        fullInvoice = tempInvoices.find(inv => inv.id === invoice.id);
        
        if (!fullInvoice) {
          alert('Temporary invoice not found');
          return;
        }
        
        console.log('Temporary invoice data:', fullInvoice);
      } else {
        // Fetch regular invoice from database
        console.log('Fetching invoice with ID:', invoice.id);
        const fullInvoiceResponse = await invoiceService.getById(invoice.id);
        console.log('Raw API response:', fullInvoiceResponse);
        
        fullInvoice = fullInvoiceResponse.data;
        console.log('Full invoice data for editing:', fullInvoice);
        console.log('Invoice items:', fullInvoice.items);
        console.log('Customer data:', fullInvoice.customer);
      }
      
      // Determine invoice type and set appropriate form data
      let formDataToSet;

      const normalizedInvoiceType = (() => {
        const rawType = String(fullInvoice?.invoice_type || '').toLowerCase();
        if (rawType === 'temporary') return 'temporary';
        if (rawType === 'business') return 'business';
        if (rawType === 'walk-through' || rawType === 'walkthrough' || rawType === 'walk_through' || rawType === 'walk-in' || rawType === 'walkin') return 'walk-through';

        const customerType = String(fullInvoice?.customer?.customer_type || '').toLowerCase();
        if (customerType === 'walk-through' || customerType === 'walkthrough' || customerType === 'walk_through' || customerType === 'walk-in' || customerType === 'walkin') return 'walk-through';
        if (customerType === 'business') return 'business';

        const resolvedCustomerId = fullInvoice?.customer_id ?? fullInvoice?.customer?.id;
        const lookedUpCustomerType = resolvedCustomerId
          ? String(customers?.find(c => String(c?.id) === String(resolvedCustomerId))?.customer_type || '').toLowerCase()
          : '';
        if (lookedUpCustomerType === 'walk-through' || lookedUpCustomerType === 'walkthrough' || lookedUpCustomerType === 'walk_through' || lookedUpCustomerType === 'walk-in' || lookedUpCustomerType === 'walkin') return 'walk-through';
        if (lookedUpCustomerType === 'business') return 'business';

        if (fullInvoice?.customer_name || fullInvoice?.customer_mobile || fullInvoice?.name) return 'walk-through';
        return 'business';
      })();

      if (normalizedInvoiceType === 'temporary') {
        // Temporary invoice data
        formDataToSet = {
          invoice_type: 'temporary',
          customer_id: '',
	          customer_name: fullInvoice.name || fullInvoice.customer_name || '',
	          customer_mobile: fullInvoice.customer_mobile || '',
          invoice_date: fullInvoice.invoice_date ? new Date(fullInvoice.invoice_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          due_date: fullInvoice.due_date ? new Date(fullInvoice.due_date).toISOString().split('T')[0] : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          discount_percent: invoiceDiscountPercent(fullInvoice),
          tax_percent: invoiceTaxPercent(fullInvoice),
          status: fullInvoice.status || 'Unpaid',
          notes: fullInvoice.notes || '',
          items: (fullInvoice.items && Array.isArray(fullInvoice.items) && fullInvoice.items.length > 0) 
            ? fullInvoice.items 
            : [{ description: '', quantity: 1, unit_price: 0 }]
        };
	      } else if (normalizedInvoiceType === 'business') {
        // Business invoice data
        formDataToSet = {
          invoice_type: 'business',
	          customer_id: (fullInvoice.customer_id ?? fullInvoice.customer?.id) ? String(fullInvoice.customer_id ?? fullInvoice.customer?.id) : '',
          customer_name: '',
          customer_mobile: '',
          invoice_date: fullInvoice.invoice_date ? new Date(fullInvoice.invoice_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          due_date: fullInvoice.due_date ? new Date(fullInvoice.due_date).toISOString().split('T')[0] : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          discount_percent: invoiceDiscountPercent(fullInvoice),
          tax_percent: invoiceTaxPercent(fullInvoice),
          status: fullInvoice.status === 'paid' ? 'Paid' : fullInvoice.status === 'partially_paid' ? 'Partial' : 'Unpaid',
          notes: fullInvoice.notes || '',
          items: (fullInvoice.items && Array.isArray(fullInvoice.items) && fullInvoice.items.length > 0) 
            ? fullInvoice.items 
            : [{ description: '', quantity: 1, unit_price: 0 }]
        };
      } else {
        // Walk-through/Customer invoice data
        formDataToSet = {
          invoice_type: 'walk-through',
	          customer_id: (fullInvoice.customer_id ?? fullInvoice.customer?.id) ? String(fullInvoice.customer_id ?? fullInvoice.customer?.id) : '',
	          customer_name: fullInvoice.customer?.name || fullInvoice.customer_name || fullInvoice.name || '',
          customer_mobile: fullInvoice.customer?.mobile || fullInvoice.customer_mobile || '',
          invoice_date: fullInvoice.invoice_date ? new Date(fullInvoice.invoice_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          due_date: fullInvoice.due_date ? new Date(fullInvoice.due_date).toISOString().split('T')[0] : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          discount_percent: invoiceDiscountPercent(fullInvoice),
          tax_percent: invoiceTaxPercent(fullInvoice),
          status: fullInvoice.status === 'paid' ? 'Paid' : fullInvoice.status === 'partially_paid' ? 'Partial' : 'Unpaid',
          notes: fullInvoice.notes || '',
          items: (fullInvoice.items && Array.isArray(fullInvoice.items) && fullInvoice.items.length > 0) 
            ? fullInvoice.items 
            : [{ description: '', quantity: 1, unit_price: 0 }]
        };
      }
      
      console.log('Form data being set:', formDataToSet);
      setFormData(formDataToSet);
      
      // Store the invoice ID for updating
      setSelectedInvoice(fullInvoice);
      setShowAddModal(true);
    } catch (error) {
      console.error('Failed to fetch invoice details for editing:', error);
      console.error('Error response:', error.response?.data);
      alert('Failed to load invoice details. Please try again.');
    }
  };

  const handleDeleteInvoice = async (invoice) => {
    console.log('Delete invoice:', invoice.invoice_number);
    setShowDropdown(null);
    
    if (window.confirm(`Are you sure you want to delete invoice ${invoice.invoice_number}? This action cannot be undone.`)) {
      try {
        await invoiceService.delete(invoice.id);
        alert('Invoice deleted successfully');
        fetchInvoices(); // Refresh the invoice list
      } catch (error) {
        console.error('Failed to delete invoice:', error);
        alert(`Failed to delete invoice: ${error.response?.data?.message || error.message}`);
      }
    }
  };

  const handlePrintInvoice = (invoice) => {
    console.log('Print invoice:', invoice.invoice_number);
    setShowDropdown(null);
    // Show simple dropdown for style selection
    showStyleDropdown(invoice);
  };

  const showStyleDropdown = (invoice) => {
    // Create and show style selection dropdown
    const dropdown = document.createElement('div');
    dropdown.className = 'absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 min-w-[200px]';
    dropdown.innerHTML = `
      <div class="py-2">
        <div class="px-4 py-2 text-sm font-medium text-gray-700 border-b border-gray-100">Select Invoice Style</div>
        <button class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors" data-style="header1">
          Zain Khushnood Printers
        </button>
        <button class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors" data-style="header2">
          Zain Packages
        </button>
        <button class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors" data-style="header3">
          Printify & Advertisment
        </button>
      </div>
    `;

    // Add event listeners
    dropdown.querySelectorAll('button[data-style]').forEach(button => {
      button.addEventListener('click', (e) => {
        const style = e.target.getAttribute('data-style');
        openInvoiceInNewTab(invoice, style);
        dropdown.remove();
      });
    });

    // Close dropdown when clicking outside
    setTimeout(() => {
      document.addEventListener('click', function closeDropdown(e) {
        if (!dropdown.contains(e.target)) {
          dropdown.remove();
          document.removeEventListener('click', closeDropdown);
        }
      });
    }, 100);

    // Position dropdown relative to the print button
    const printButton = document.querySelector(`[data-invoice-id="${invoice.id}"] .print-button`);
    if (printButton) {
      printButton.parentElement.appendChild(dropdown);
    }
  };

  const showStyleDropdownInView = (invoice, event) => {
    event.preventDefault();
    event.stopPropagation();
    
    // Create and show style selection dropdown for invoice view modal
    const dropdown = document.createElement('div');
    dropdown.className = 'absolute bottom-full left-0 mb-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 min-w-[200px]';
    dropdown.innerHTML = `
      <div class="py-2">
        <div class="px-4 py-2 text-sm font-medium text-gray-700 border-b border-gray-100">Select Invoice Style</div>
        <button class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors" data-style="header1">
          Zain Khushnood Printers
        </button>
        <button class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors" data-style="header2">
          Zain Packages
        </button>
        <button class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors" data-style="header3">
          Printify & Advertisment
        </button>
      </div>
    `;

    // Add event listeners
    dropdown.querySelectorAll('button[data-style]').forEach(button => {
      button.addEventListener('click', (e) => {
        const style = e.target.getAttribute('data-style');
        setShowViewModal(false);
        setTimeout(() => {
          openInvoiceInNewTab(invoice, style);
        }, 250);
        dropdown.remove();
      });
    });

    // Close dropdown when clicking outside
    setTimeout(() => {
      document.addEventListener('click', function closeDropdown(e) {
        if (!dropdown.contains(e.target)) {
          dropdown.remove();
          document.removeEventListener('click', closeDropdown);
        }
      });
    }, 100);

    // Position dropdown relative to the clicked button
    const printButton = event.currentTarget;
    if (printButton) {
      printButton.parentElement.appendChild(dropdown);
    }
  };

  const closePrintPreviewModal = () => {
    setShowPrintPreviewModal(false);
    setPrintPreviewUrl('');
    if (lastPrintPreviewUrlRef.current) {
      try {
        URL.revokeObjectURL(lastPrintPreviewUrlRef.current);
      } catch (e) {
        // Ignore
      }
      lastPrintPreviewUrlRef.current = null;
    }
  };

  const openInvoiceInNewTab = (invoice, style) => {
    // Generate invoice HTML
    const origin = window.location?.origin || '';
    const invoiceHTML = generateInvoiceHTML(invoice, style, origin);

    try {
      const blob = new Blob([invoiceHTML], { type: 'text/html' });
      const url = URL.createObjectURL(blob);

      if (lastPrintPreviewUrlRef.current) {
        try {
          URL.revokeObjectURL(lastPrintPreviewUrlRef.current);
        } catch (e) {
          // Ignore
        }
      }

      lastPrintPreviewUrlRef.current = url;
      setPrintPreviewUrl(url);
    } catch (error) {
      console.error('Failed to create print preview URL:', error);
      setPrintPreviewUrl('');
    }

    setShowPrintPreviewModal(true);
  };

  const generateInvoiceHTML = (invoice, style, origin = '') => {
    // Format currency
    const formatPKR = (amount) => {
      return `PKR ${amount.toLocaleString()}`;
    };

    const toAbsoluteUrl = (url) => {
      if (!url) return url;
      const s = String(url);
      if (!origin) return s;
      if (s.startsWith('http://') || s.startsWith('https://')) return s;
      if (s.startsWith('/')) return `${origin}${s}`;
      return s;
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
          return toAbsoluteUrl(invoiceHeader2Image);
        case 'header3':
          return toAbsoluteUrl(invoiceHeader3Image);
        default:
          return toAbsoluteUrl(invoiceHeader1Image);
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

    const styleNumber = style.slice(-1);
    const customerName = invoice.customer?.name || invoice.customer_name || invoice.name || 'N/A';
    const customerMobile = invoice.customer?.mobile || 
                          invoice.customer?.phone || 
                          invoice.customer_mobile || 
                          invoice.mobile || 
                          invoice.customer?.contact || 
                          invoice.contact || 
                          'N/A';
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
              margin: 20px;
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
          <div class="invoice-container-header${styleNumber}">
            <!-- Header Section -->
            <div class="header-section-header${styleNumber}">
              <img src="${getHeaderImage()}" alt="Invoice Header" class="header-image-header${styleNumber}" />
              <h1 class="invoice-title-header${styleNumber}">INVOICE</h1>
              
              <!-- Invoice Details - Left/Right Layout -->
              <div class="invoice-details-header${styleNumber}">
                <div class="invoice-number-header${styleNumber}">Invoice #: ${invoice.invoice_number || 'N/A'}</div>
                <div class="invoice-date-header${styleNumber}">Date: ${invoice.invoice_date ? new Date(invoice.invoice_date).toLocaleDateString() : 'N/A'}</div>
              </div>
            </div>

            <!-- Customer Info Section - Single Line -->
            <div class="info-section-header${styleNumber}">
              <div class="customer-info-header${styleNumber}">
                <div class="customer-name-header${styleNumber}">Name: ${customerName}</div>
                <div class="customer-mobile-header${styleNumber}">Mobile: ${customerMobile}</div>
              </div>
            </div>

            <!-- Items Table -->
            <table class="items-table-header${styleNumber}">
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
                    <td class="item-description-header${styleNumber}">${item.description || 'N/A'}</td>
                    <td class="item-quantity-header${styleNumber}">${item.quantity || 0}</td>
                    <td class="item-price-header${styleNumber}">${formatPKR(item.unit_price || 0)}</td>
                    <td class="item-total-header${styleNumber}">${formatPKR((item.quantity || 0) * (item.unit_price || 0))}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>

            <!-- Total Section -->
            <div class="total-section-header${styleNumber}">
              <div class="payment-title-header${styleNumber}">Payment Summary</div>
              <div class="payment-container-header${styleNumber}">
                <div class="financial-details-header${styleNumber}">
                  <div class="section-label-header${styleNumber}">Financial Details</div>
                  <div class="detail-row-header${styleNumber}">
                    <span class="detail-label-header${styleNumber}">Sub Total:</span>
                    <span class="detail-value-header${styleNumber}">${formatPKR(subTotal)}</span>
                  </div>
                  ${discountAmount > 0 ? `
                    <div class="detail-row-header${styleNumber}">
                      <span class="detail-label-header${styleNumber}">Discount:</span>
                      <span class="detail-value-header${styleNumber}">-${formatPKR(discountAmount)}</span>
                    </div>
                  ` : ''}
                  ${taxAmount > 0 ? `
                    <div class="detail-row-header${styleNumber}">
                      <span class="detail-label-header${styleNumber}">Tax:</span>
                      <span class="detail-value-header${styleNumber}">${formatPKR(taxAmount)}</span>
                    </div>
                  ` : ''}
                  <div class="detail-row-header${styleNumber}">
                    <span class="detail-label-header${styleNumber}">Grand Total:</span>
                    <span class="detail-value-header${styleNumber}">${formatPKR(grandTotal)}</span>
                  </div>
                </div>
                
                <div class="payment-status-details-header${styleNumber}">
                  <div class="section-label-header${styleNumber}">Payment Status</div>
                  <div class="detail-row-header${styleNumber}">
                    <span class="detail-label-header${styleNumber}">Amount Paid:</span>
                    <span class="detail-value-header${styleNumber}">${formatPKR(amountPaid)}</span>
                  </div>
                  <div class="detail-row-header${styleNumber}">
                    <span class="detail-label-header${styleNumber}">Due Amount:</span>
                    <span class="detail-value-header${styleNumber}">${formatPKR(dueAmount)}</span>
                  </div>
                  <div class="detail-row-header${styleNumber}">
                    <span class="detail-label-header${styleNumber}">Status:</span>
                    <span class="status-badge-header${styleNumber} ${getStatusBadgeClass(invoice.status)}">${getStatusLabel(invoice.status)}</span>
                  </div>
                </div>
              </div>
            </div>

            ${invoice.notes ? `
              <!-- Notes Section -->
              <div class="notes-section-header${styleNumber}">
                <div class="notes-title-header${styleNumber}">Notes</div>
                <div class="notes-content-header${styleNumber}">${invoice.notes}</div>
              </div>
            ` : ''}

            <!-- Footer -->
            <div class="footer-section-header${styleNumber}">
              <div class="footer-text-header${styleNumber}">Thank you for your business!</div>
              <div class="footer-text-header${styleNumber}">Zain Khusnood Printers | Quality Printing Services</div>
              <div class="footer-text-header${styleNumber}">Develop By : Krombook.com</div>
            </div>
          </div>
        </body>
      </html>
    `;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Invoices</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-2">Create and manage customer invoices</p>
        </div>
        <Button 
          variant="primary" 
          size="lg" 
          className="flex items-center gap-2"
          onClick={() => setShowAddModal(true)}
        >
          <Plus size={20} />
          Create Invoice
        </Button>
      </motion.div>

      {/* Stats Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        {/* Total Invoices */}
        <div
          onClick={() => { setStatusFilter('all'); setCurrentPage(1); }}
          className={`relative overflow-hidden rounded-2xl p-5 cursor-pointer border-2 transition-all duration-200 ${
            statusFilter === 'all'
              ? 'border-primary-500 shadow-lg shadow-primary-100 dark:shadow-primary-900/30'
              : 'border-transparent hover:border-primary-200 dark:hover:border-primary-800'
          } bg-gradient-to-br from-indigo-500 via-purple-600 to-primary-700`}
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -mt-6 -mr-6" />
          <div className="absolute bottom-0 left-0 w-16 h-16 bg-white/10 rounded-full -mb-4 -ml-4" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <div className="bg-white/20 rounded-xl p-2.5">
                <BarChart2 size={22} className="text-white" />
              </div>
              {statusFilter === 'all' && (
                <span className="text-xs font-semibold bg-white/30 text-white px-2.5 py-1 rounded-full">Active</span>
              )}
            </div>
            <p className="text-white/75 text-sm font-medium mb-1">Total Invoices</p>
            <p className="text-white text-3xl font-extrabold tracking-tight">{statsTotal}</p>
            <p className="text-white/80 text-sm font-semibold mt-1">{formatPKR(statsTotalAmount)}</p>
          </div>
        </div>

        {/* Paid Invoices */}
        <div
          onClick={() => { setStatusFilter('paid'); setCurrentPage(1); }}
          className={`relative overflow-hidden rounded-2xl p-5 cursor-pointer border-2 transition-all duration-200 ${
            statusFilter === 'paid'
              ? 'border-emerald-400 shadow-lg shadow-emerald-100 dark:shadow-emerald-900/30'
              : 'border-transparent hover:border-emerald-200 dark:hover:border-emerald-800'
          } bg-gradient-to-br from-emerald-500 via-teal-500 to-green-600`}
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -mt-6 -mr-6" />
          <div className="absolute bottom-0 left-0 w-16 h-16 bg-white/10 rounded-full -mb-4 -ml-4" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <div className="bg-white/20 rounded-xl p-2.5">
                <CheckCircle size={22} className="text-white" />
              </div>
              {statusFilter === 'paid' && (
                <span className="text-xs font-semibold bg-white/30 text-white px-2.5 py-1 rounded-full">Active</span>
              )}
            </div>
            <p className="text-white/75 text-sm font-medium mb-1">Paid Invoices</p>
            <p className="text-white text-3xl font-extrabold tracking-tight">{statsPaidCount}</p>
            <p className="text-white/80 text-sm font-semibold mt-1">{formatPKR(statsPaidAmount)}</p>
          </div>
        </div>

        {/* Unpaid Invoices */}
        <div
          onClick={() => { setStatusFilter('unpaid'); setCurrentPage(1); }}
          className={`relative overflow-hidden rounded-2xl p-5 cursor-pointer border-2 transition-all duration-200 ${
            statusFilter === 'unpaid'
              ? 'border-rose-400 shadow-lg shadow-rose-100 dark:shadow-rose-900/30'
              : 'border-transparent hover:border-rose-200 dark:hover:border-rose-800'
          } bg-gradient-to-br from-rose-500 via-pink-600 to-red-600`}
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -mt-6 -mr-6" />
          <div className="absolute bottom-0 left-0 w-16 h-16 bg-white/10 rounded-full -mb-4 -ml-4" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <div className="bg-white/20 rounded-xl p-2.5">
                <AlertCircle size={22} className="text-white" />
              </div>
              {statusFilter === 'unpaid' && (
                <span className="text-xs font-semibold bg-white/30 text-white px-2.5 py-1 rounded-full">Active</span>
              )}
            </div>
            <p className="text-white/75 text-sm font-medium mb-1">Unpaid Invoices</p>
            <p className="text-white text-3xl font-extrabold tracking-tight">{statsUnpaidCount}</p>
            <p className="text-white/80 text-sm font-semibold mt-1">{formatPKR(statsUnpaidAmount)}</p>
          </div>
        </div>
      </motion.div>

      {/* Search and Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-wrap gap-3 items-center"
      >
        <div className="flex-1 min-w-[200px]">
          <Input
            placeholder="Search invoices by number or customer..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        {/* Date Range */}
        <div className="flex items-center gap-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 shadow-sm">
          <Calendar size={16} className="text-slate-400 flex-shrink-0" />
          <input
            type="date"
            value={dateRangeStart}
            onChange={e => { setDateRangeStart(e.target.value); setCurrentPage(1); }}
            className="text-sm bg-transparent text-slate-700 dark:text-slate-300 outline-none w-[130px]"
            placeholder="Start Date"
          />
          <span className="text-slate-400 text-sm">—</span>
          <input
            type="date"
            value={dateRangeEnd}
            onChange={e => { setDateRangeEnd(e.target.value); setCurrentPage(1); }}
            className="text-sm bg-transparent text-slate-700 dark:text-slate-300 outline-none w-[130px]"
            placeholder="End Date"
          />
          {(dateRangeStart || dateRangeEnd) && (
            <button
              onClick={() => { setDateRangeStart(''); setDateRangeEnd(''); setCurrentPage(1); }}
              className="text-slate-400 hover:text-rose-500 transition-colors"
              title="Clear dates"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </motion.div>

      {/* Invoices Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="card overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="table-header text-left">Invoice</th>
                <th className="table-header text-left">Customer</th>
                <th className="table-header text-right">Grand Total</th>
                <th className="table-header text-right">Balance Amount</th>
                <th className="table-header text-left">Due Date</th>
                <th className="table-header text-left">Status</th>
                <th className="table-header text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="table-cell text-center py-8">
                    <div className="flex items-center justify-center">
                      <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
                      <span className="ml-2 text-slate-600 dark:text-slate-400">Loading invoices...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan="7" className="table-cell text-center py-8">
                    <p className="text-slate-600 dark:text-slate-400">No invoices found</p>
                  </td>
                </tr>
              ) : (
                currentItems.map((invoice, idx) => (
                  <motion.tr
                    key={invoice.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: idx * 0.05 }}
                    className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors duration-200"
                  >
                    <td className="table-cell">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">{formatInvoiceNumber(invoice.invoice_number)}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{new Date(invoice.invoice_date).toLocaleDateString()}</p>
                      </div>
                    </td>
                    <td className="table-cell text-slate-600 dark:text-slate-400">
                      <div>
                        {invoice.invoice_type === 'temporary' ? (
                          <>
                            <p className="font-bold text-slate-900 dark:text-white">{invoice.customer_name || 'Unknown Customer'}</p>
                            <p className="text-sm text-slate-500 dark:text-slate-400">{invoice.customer_mobile || ''}</p>
                            <p className="text-xs text-orange-600 dark:text-orange-400 mt-1">Temporary Invoice</p>
                          </>
                        ) : invoice.customer?.business_name ? (
                          <>
                            <p className="font-bold text-slate-900 dark:text-white">{invoice.customer.business_name}</p>
                            <p className="text-sm text-slate-500 dark:text-slate-400">{invoice.customer.name}</p>
                          </>
                        ) : (
                          <p className="font-bold text-slate-900 dark:text-white">{invoice.customer?.name || invoice.customer_name || 'Unknown Customer'}</p>
                        )}
                      </div>
                    </td>
                    <td className="table-cell text-right font-medium text-slate-900 dark:text-white">
                      {formatPKR(invoice.grand_total || 0)}
                    </td>
                    <td className="table-cell text-right font-bold text-slate-900 dark:text-white">
                      {formatPKR((invoice.grand_total || 0) - (invoice.amount_paid || 0))}
                    </td>
                    <td className="table-cell text-slate-600 dark:text-slate-400">
                      {new Date(invoice.due_date).toLocaleDateString()}
                    </td>
                    <td className="table-cell">
                      <span className={`badge ${getStatusBadgeColor(invoice.status)}`}>
                        {invoice.status || 'Unknown'}
                      </span>
                    </td>
                    <td className="table-cell text-center relative">
                      <div className="flex items-center justify-center gap-2">
                        {invoice.invoice_type !== 'temporary' && (
                          <button
                            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors duration-200"
                            onClick={() => openPaymentForInvoice(invoice)}
                            title="Record Payment"
                          >
                            <CreditCard size={18} className="text-emerald-600 dark:text-emerald-400" />
                          </button>
                        )}
                        <button 
                          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors duration-200"
                          onClick={() => handleViewInvoice(invoice)}
                        >
                          <Eye size={18} className="text-slate-600 dark:text-slate-400" />
                        </button>
                                                <div className="relative">
                          <button 
                            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors duration-200"
                            onClick={(e) => handleMoreOptions(invoice, e)}
                          >
                            <MoreVertical size={18} className="text-slate-600 dark:text-slate-400" />
                          </button>
                          {/* Dropdown Menu */}
                          {showDropdown === invoice.id && (
                            <div data-invoice-id={invoice.id} className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 z-50">
                              <button
                                className="w-full text-left px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300"
                                onClick={() => handleViewInvoice(invoice)}
                              >
                                <Eye size={16} />
                                View Invoice
                              </button>
                              <button
                                className="w-full text-left px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300"
                                onClick={() => handleEditInvoice(invoice)}
                              >
                                <Edit size={16} />
                                Edit Invoice
                              </button>
                              <button
                                className="w-full text-left px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-sm text-red-600 dark:text-red-400"
                                onClick={() => handleDeleteInvoice(invoice)}
                              >
                                <Trash2 size={16} />
                                Delete Invoice
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {filteredInvoices.length > 0 && (
          <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-4">
            <div className="text-sm text-slate-600 dark:text-slate-400">
              Showing <span className="font-medium">{indexOfFirstItem + 1}</span> to <span className="font-medium">{Math.min(indexOfLastItem, filteredInvoices.length)}</span> of <span className="font-medium">{filteredInvoices.length}</span> results
            </div>
            <div className="flex items-center gap-4">
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="border border-slate-300 dark:border-slate-600 rounded-lg px-2 py-1 bg-white dark:bg-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value={10}>10 per page</option>
                <option value={20}>20 per page</option>
                <option value={50}>50 per page</option>
                <option value={100}>100 per page</option>
              </select>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  className="px-3 py-1"
                >
                  Previous
                </Button>
                <div className="px-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  Page {currentPage} of {totalPages}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  className="px-3 py-1"
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        )}
      </motion.div>

      {/* Add Invoice Modal */}
      {showAddModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={() => setShowAddModal(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-800 dark:to-slate-900 border-b border-slate-200 dark:border-slate-700 rounded-t-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900 rounded-lg flex items-center justify-center">
                    <FileText size={24} className="text-primary-600 dark:text-primary-400" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                      {selectedInvoice && selectedInvoice.id ? 'Edit Invoice' : 'Create New Invoice'}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Fill in the details below to {selectedInvoice && selectedInvoice.id ? 'update' : 'create'} your invoice
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
                >
                  <X size={20} className="text-slate-600 dark:text-slate-400" />
                </button>
              </div>
            </div>
            
            <div className="p-6 space-y-8">
              {/* Header Image */}
              <img 
                src={invoiceViewHeaderImage} 
                alt="Create Invoice Header"
                className="w-full h-auto object-cover rounded-lg"
              />
              
              {/* Invoice Type Selection */}
              <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="bg-gradient-to-r from-primary-500 to-primary-600 px-4 py-3">
                  <label className="block text-sm font-semibold text-white mb-2">
                    Invoice Type
                  </label>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-3 gap-3">
                    <label className="relative flex items-center p-3 border-2 border-slate-200 dark:border-slate-600 rounded-lg cursor-pointer hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all duration-200 peer-checked:border-primary-500 peer-checked:bg-primary-50 dark:peer-checked:bg-primary-900/20">
                      <input
                        type="radio"
                        name="invoice_type"
                        value="business"
                        checked={formData.invoice_type === 'business'}
                        onChange={(e) => {
                          console.log('Business invoice selected:', e.target.value);
                          setFormData({ ...formData, invoice_type: e.target.value, customer_id: '', customer_name: undefined, customer_mobile: undefined, job_id: null, applyAdvanceBalance: false });
                        }}
                        className="w-4 h-4 text-primary-600 border-gray-300 focus:ring-primary-500 focus:ring-2"
                      />
                      <div className="ml-2 flex items-center">
                        <div>
                          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Business Invoice</span>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">For registered business customers</p>
                        </div>
                      </div>
                    </label>
                    <label className="relative flex items-center p-3 border-2 border-slate-200 dark:border-slate-600 rounded-lg cursor-pointer hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all duration-200 peer-checked:border-primary-500 peer-checked:bg-primary-50 dark:peer-checked:bg-primary-900/20">
                      <input
                        type="radio"
                        name="invoice_type"
                        value="walk-through"
                        checked={formData.invoice_type === 'walk-through'}
                        onChange={(e) => {
                          console.log('Customer invoice selected:', e.target.value);
                          setFormData({ ...formData, invoice_type: e.target.value, customer_id: '', customer_name: '', customer_mobile: '', job_id: null, applyAdvanceBalance: false });
                        }}
                        className="w-4 h-4 text-primary-600 border-gray-300 focus:ring-primary-500 focus:ring-2"
                      />
                      <div className="ml-2 flex items-center">
                        <div>
                          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Customer Invoice</span>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">For walk-in customers</p>
                        </div>
                      </div>
                    </label>
                    <label className="relative flex items-center p-3 border-2 border-slate-200 dark:border-slate-600 rounded-lg cursor-pointer hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all duration-200 peer-checked:border-primary-500 peer-checked:bg-primary-50 dark:peer-checked:bg-primary-900/20">
                      <input
                        type="radio"
                        name="invoice_type"
                        value="temporary"
                        checked={formData.invoice_type === 'temporary'}
                        onChange={(e) => {
                          console.log('Temporary invoice selected:', e.target.value);
                          setFormData({ ...formData, invoice_type: e.target.value, customer_id: '', customer_name: '', customer_mobile: '', job_id: null, applyAdvanceBalance: false });
                        }}
                        className="w-4 h-4 text-primary-600 border-gray-300 focus:ring-primary-500 focus:ring-2"
                      />
                      <div className="ml-2 flex items-center">
                        <div>
                          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Temporary Invoice</span>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Session-based temporary invoice</p>
                        </div>
                      </div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Conditional Customer Fields */}
              {console.log('Rendering conditional fields for invoice type:', formData.invoice_type)}
              {formData.invoice_type === 'business' ? (
                <>
                  {console.log('Rendering business customer fields')}
                  <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-700 dark:to-slate-800 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Building2 size={20} className="text-blue-600 dark:text-blue-400" />
                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Business Customer Selection</label>
                      </div>
                    </div>
                    <div className="p-6">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                          Business Customer
                        </label>
                        <select
                          value={formData.customer_id}
                          onChange={(e) => setFormData({ ...formData, customer_id: e.target.value })}
                          className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
                        >
                          <option value="">Select Business Customer</option>
                          {customers.filter(customer => customer.customer_type === 'business').map(customer => (
                            <option key={customer.id} value={customer.id}>
                              {customer.business_name || customer.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {formData.customer_id && (
                        <div className="mt-4">
                          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                            Select Completed Job (optional)
                          </label>
                          <select
                            value={formData.job_id || ''}
                            onChange={(e) => handleSelectCompletedJob(e.target.value)}
                            className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
                          >
                            <option value="">Describe item manually</option>
                            {completedJobs.map(job => (
                              <option key={job.id} value={job.id}>
                                {job.job_number} - {job.title || job.job_number}
                              </option>
                            ))}
                          </select>
                          {completedJobs.length === 0 && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">No completed, not-yet-invoiced jobs for this customer.</p>
                          )}
                        </div>
                      )}

                      {formData.customer_id && (() => {
                        const selectedCustomer = customers.find((c) => c.id === parseInt(formData.customer_id, 10));
                        const advanceBalance = Number(selectedCustomer?.advance_balance || 0);
                        if (advanceBalance <= 0) return null;
                        return (
                          <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-800 dark:bg-emerald-900/20">
                            <input
                              type="checkbox"
                              id="applyAdvanceBalance"
                              checked={formData.applyAdvanceBalance}
                              onChange={(e) => setFormData({ ...formData, applyAdvanceBalance: e.target.checked })}
                              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                            />
                            <label htmlFor="applyAdvanceBalance" className="text-sm text-emerald-800 dark:text-emerald-300">
                              Apply this customer's available advance balance (PKR {advanceBalance.toLocaleString()}) to this invoice.
                              Left unchecked, the advance stays untouched on their account.
                            </label>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </>
              ) : formData.invoice_type === 'walk-through' ? (
                <>
                  {console.log('Rendering customer invoice fields')}
                  <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-slate-700 dark:to-slate-800 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Users size={20} className="text-green-600 dark:text-green-400" />
                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Walk-in Customer Details</label>
                      </div>
                    </div>
                    <div className="p-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                            Customer Name
                          </label>
                          <input
                            type="text"
                            value={formData.customer_name}
                            onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                            placeholder="Enter customer name"
                            className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                            Customer Mobile
                          </label>
                          <input
                            type="tel"
                            value={formData.customer_mobile}
                            onChange={(e) => setFormData({ ...formData, customer_mobile: e.target.value })}
                            placeholder="Enter mobile number"
                            className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              ) : formData.invoice_type === 'temporary' ? (
                <>
                  {console.log('Rendering temporary invoice fields')}
                  <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                    <div className="bg-gradient-to-r from-orange-50 to-red-50 dark:from-slate-700 dark:to-slate-800 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <FileText size={20} className="text-orange-600 dark:text-orange-400" />
                        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Temporary Customer Details</label>
                      </div>
                    </div>
                    <div className="p-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                            Customer Name
                          </label>
                          <input
                            type="text"
                            value={formData.customer_name}
                            onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                            placeholder="Enter customer name"
                            className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                            Customer Mobile
                          </label>
                          <input
                            type="tel"
                            value={formData.customer_mobile}
                            onChange={(e) => setFormData({ ...formData, customer_mobile: e.target.value })}
                            placeholder="Enter mobile number"
                            className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
                          />
                        </div>
                      </div>
                      <div className="mt-4 p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-700">
                        <p className="text-sm text-orange-800 dark:text-orange-200">
                          <strong>Note:</strong> Temporary invoices are stored in session only and will not be saved to database. Invoice number format: Temp-Date-01
                        </p>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {console.log('No invoice type selected or unknown type:', formData.invoice_type)}
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-700 p-4">
                    <p className="text-sm text-yellow-800 dark:text-yellow-200">
                      Please select an invoice type to continue
                    </p>
                  </div>
                </>
              )}
                
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Invoice Date
                  </label>
                  <input
                    type="date"
                    value={formData.invoice_date}
                    onChange={(e) => setFormData({ ...formData, invoice_date: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={formData.due_date}
                    onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>
              
              <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-slate-700 dark:to-slate-800 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <ShoppingCart size={20} className="text-purple-600 dark:text-purple-400" />
                    <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300">Invoice Items</h3>
                  </div>
                </div>
                <div className="p-6">
                  {/* Field Headers */}
                  <div className="hidden md:grid md:grid-cols-4 gap-4 mb-4 p-3 bg-slate-50 dark:bg-slate-700 rounded-lg">
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Item Description</div>
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Quantity</div>
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider min-w-0">Unit Price (PKR)</div>
                    <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Total (PKR)</div>
                  </div>

                {formData.items.map((item, index) => (
                  <div key={index} className="relative grid grid-cols-1 md:grid-cols-4 gap-4 mb-4 p-4 pr-10 bg-white dark:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-600">
                    {formData.items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const newItems = formData.items.filter((_, i) => i !== index);
                          setFormData({ ...formData, items: newItems });
                        }}
                        className="absolute top-3 right-3 p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                        title="Remove this item"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                    <div className="min-w-0">
                      <textarea
                        value={item.description}
                        onChange={(e) => {
                          const newItems = [...formData.items];
                          newItems[index].description = e.target.value;
                          setFormData({ ...formData, items: newItems });
                        }}
                        placeholder="e.g., Printing Services, Design Work"
                        rows={2}
                        className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 resize-y"
                      />
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Describe product or service</p>
                    </div>
                    <div className="min-w-0">
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => {
                          const newItems = [...formData.items];
                          newItems[index].quantity = parseFloat(e.target.value) || 0;
                          setFormData({ ...formData, items: newItems });
                        }}
                        placeholder="1"
                        min="0"
                        step="0.01"
                        className="w-full min-w-0 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Number of units</p>
                    </div>
                    <div className="min-w-0">
                      <input
                        type="number"
                        value={item.unit_price}
                        onChange={(e) => {
                          const newItems = [...formData.items];
                          newItems[index].unit_price = parseFloat(e.target.value) || 0;
                          setFormData({ ...formData, items: newItems });
                        }}
                        placeholder="0.00"
                        min="0"
                        step="0.01"
                        className="w-full min-w-0 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Price per unit in PKR</p>
                    </div>
                    <div className="min-w-0">
                      <div className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-gradient-to-r from-amber-50 to-orange-50 dark:from-slate-700 dark:to-slate-600 text-slate-900 dark:text-white overflow-hidden">
                        <p className="font-bold text-lg truncate">{formatPKR(calculateItemTotal(item))}</p>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Calculated total</p>
                    </div>
                  </div>
                ))}

                  <button
                    type="button"
                    onClick={() => setFormData({
                      ...formData,
                      items: [...formData.items, { description: '', quantity: 1, unit_price: 0 }]
                    })}
                    className="mt-6 w-full py-3 bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white font-medium rounded-lg flex items-center justify-center gap-2 transition-all duration-200 shadow-lg"
                  >
                    <Plus size={18} />
                    Add Another Item
                  </button>
              </div>

              {/* Invoice Summary */}
              <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-slate-700 dark:to-slate-800 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Calculator size={20} className="text-amber-600 dark:text-amber-400" />
                    <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300">Invoice Summary</h3>
                  </div>
                </div>
                <div className="p-6 space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Discount (%)
                      </label>
                      <input
                        type="number"
                        value={formData.discount_percent}
                        onChange={(e) => {
                          const val = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
                          setFormData({ ...formData, discount_percent: val });
                        }}
                        placeholder="0"
                        min="0"
                        max="100"
                        step="0.01"
                        className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
                      />
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Optional, 0-100%. Amount: {formatPKR(calculateDiscountAmount())}</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Tax (%)
                      </label>
                      <input
                        type="number"
                        value={formData.tax_percent}
                        onChange={(e) => {
                          const val = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
                          setFormData({ ...formData, tax_percent: val });
                        }}
                        placeholder="0"
                        min="0"
                        max="100"
                        step="0.01"
                        className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
                      />
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Optional, 0-100%. Amount: {formatPKR(calculateTaxAmount())}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Sub Total (PKR)
                      </label>
                      <div className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-700 dark:to-slate-600 text-slate-900 dark:text-white">
                        <p className="font-semibold text-lg">{formatPKR(calculateSubTotal())}</p>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Sum of all items</p>
                    </div>
                    
                    <div className="text-right">
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Grand Total (PKR)
                      </label>
                      <div className="w-full px-4 py-3 border-2 border-green-500 dark:border-green-400 rounded-lg bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 text-slate-900 dark:text-white">
                        <p className="font-bold text-xl text-green-600 dark:text-green-400">{formatPKR(calculateGrandTotal())}</p>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Automatically calculated</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Status
                      </label>
                      <div className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white">
                        {selectedInvoice && selectedInvoice.id
                          ? (selectedInvoice.status === 'paid' ? 'Paid' : selectedInvoice.status === 'partially_paid' ? 'Partial' : 'Unpaid')
                          : 'Unpaid'}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Updates automatically when a payment is recorded via "Record Payment" on the invoice list.
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Notes
                      </label>
                      <textarea
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        placeholder="Optional notes for this invoice"
                        rows={3}
                        className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="p-6 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
              <Button
                variant="secondary"
                onClick={() => setShowAddModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleAddInvoice}
                disabled={(formData.invoice_type === 'business' && !formData.customer_id) || ((formData.invoice_type === 'walk-through' || formData.invoice_type === 'temporary') && (!formData.customer_name || !formData.customer_mobile)) || !formData.items.some(item => (item.description || '').trim() !== '' && Number(item.quantity) > 0)}
              >
                {selectedInvoice && selectedInvoice.id ? 'Update Invoice' : 'Create Invoice'}
              </Button>
            </div>
          </div>
          </motion.div>
        </motion.div>
      )}

      {showPrintPreviewModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={closePrintPreviewModal}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
              <div className="font-semibold text-slate-800 dark:text-white">Invoice Print Preview</div>
              <div className="flex items-center gap-2">
                <Button
                  variant="primary"
                  onClick={() => {
                    try {
                      const win = printPreviewFrameRef.current?.contentWindow;
                      if (win) {
                        win.focus();
                        win.print();
                      } else {
                        window.print();
                      }
                    } catch (err) {
                      console.error('Print failed:', err);
                      window.print();
                    }
                  }}
                  className="text-xs px-3 py-1"
                >
                  <Printer size={14} className="mr-1" />
                  Print
                </Button>
                <Button variant="secondary" onClick={closePrintPreviewModal} className="text-xs px-3 py-1">
                  Close
                </Button>
              </div>
            </div>

            <div className="bg-slate-100 dark:bg-slate-900 p-3 overflow-auto max-h-[calc(90vh-56px)]">
              <iframe
                ref={printPreviewFrameRef}
                title="Invoice Preview"
                className="w-full h-[75vh] bg-white rounded-lg border border-slate-200 dark:border-slate-700"
                src={printPreviewUrl || undefined}
              />
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* View Invoice Modal - Simple & Clean */}
      {showViewModal && selectedInvoice && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowViewModal(false)}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="bg-white dark:bg-slate-800 rounded-xl shadow-xl w-full max-w-4xl max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="relative bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400 dark:from-purple-800 dark:via-pink-700 dark:to-orange-600 p-4 rounded-t-xl overflow-hidden">
              {/* Background Pattern */}
              <div className="absolute inset-0">
                <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full blur-xl"></div>
                <div className="absolute bottom-0 left-0 w-20 h-20 bg-white/10 rounded-full blur-lg"></div>
                <div className="absolute top-1/2 left-1/2 w-32 h-32 bg-white/5 rounded-full blur-2xl transform -translate-x-1/2 -translate-y-1/2"></div>
              </div>
              
              <button
                onClick={() => setShowViewModal(false)}
                className="absolute top-2 right-2 text-white hover:bg-white/20 p-1.5 rounded-lg transition-all hover:scale-110 z-10"
              >
                <X size={18} />
              </button>
              
              {/* Company Branding - Centered */}
              <div className="text-center mb-3 relative z-10">
                <img 
                  src={invoiceBrandHeaderImage} 
                  alt="Zain Khushnood Printers"
                  className="w-full h-auto object-cover rounded-lg"
                />
              </div>
              
              {/* Invoice Info */}
              <div className="bg-white dark:bg-slate-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-3">
                      <FileText size={16} className="text-gray-600 dark:text-gray-400" />
                      <div>
                        <h2 className="text-base font-bold text-gray-900 dark:text-white">INVOICE</h2>
                        <p className="text-gray-600 dark:text-gray-400 text-xs">{selectedInvoice.invoice_number || 'Loading...'}</p>
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-1">Bill To</h3>
                      {selectedInvoice.customer?.business_name ? (
                        <>
                          <p className="font-semibold text-gray-900 dark:text-white text-sm">
                            {selectedInvoice.customer.business_name}
                          </p>
                          {selectedInvoice.customer.name && (
                            <p className="text-gray-600 dark:text-gray-400 text-xs">{selectedInvoice.customer.name}</p>
                          )}
                        </>
                      ) : (
                        <>
                          <p className="font-semibold text-gray-900 dark:text-white text-sm">
                            {selectedInvoice.customer?.name || 'Unknown Customer'}
                          </p>
                          {selectedInvoice.customer?.mobile && (
                            <p className="text-gray-600 dark:text-gray-400 text-xs">Mobile: {selectedInvoice.customer.mobile}</p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <h3 className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-1">Status</h3>
                    <span className={`inline-block px-3 py-1 text-xs rounded-full font-semibold ${
                      selectedInvoice.payment_status === 'paid' 
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                        : selectedInvoice.payment_status === 'partially_paid'
                        ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                        : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                    }`}>
                      {selectedInvoice.payment_status || 'pending'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Body */}
            <div className="p-4 text-sm">
              {/* Items */}
              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                  <Package size={16} className="mr-2" />
                  Invoice Items ({selectedInvoice.items?.length || 0})
                </h3>
                <div className="bg-gray-50 dark:bg-slate-700 rounded-lg overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-200 dark:bg-slate-600">
                      <tr>
                        <th className="text-left p-3 font-semibold">Description</th>
                        <th className="text-center p-3 font-semibold">Qty</th>
                        <th className="text-right p-3 font-semibold">Unit Price</th>
                        <th className="text-right p-3 font-semibold">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedInvoice.items && selectedInvoice.items.length > 0 ? (
                        selectedInvoice.items.map((item, index) => (
                          <tr key={index} className="border-t border-gray-200 dark:border-slate-600">
                            <td className="p-3">{item.description || 'No description'}</td>
                            <td className="p-3 text-center">{item.quantity || 0}</td>
                            <td className="p-3 text-right">{formatPKR(item.unit_price || 0)}</td>
                            <td className="p-3 text-right font-semibold">
                              {formatPKR((item.quantity || 0) * (item.unit_price || 0))}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="4" className="p-6 text-center text-gray-500 dark:text-gray-400">
                            <Package size={32} className="mx-auto mb-2 text-gray-400" />
                            <p>No items found</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
              
              {/* Financial Summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  {selectedInvoice.notes && (
                    <div className="bg-gray-50 dark:bg-slate-700 rounded-lg p-4">
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-2 flex items-center">
                        <FileText size={16} className="mr-2" />
                        Notes
                      </h3>
                      <p className="text-gray-700 dark:text-gray-300 text-xs">{selectedInvoice.notes}</p>
                    </div>
                  )}
                </div>
                <div>
                  <div className="bg-gray-50 dark:bg-slate-700 rounded-lg p-4">
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                      <Calculator size={16} className="mr-2" />
                      Payment Summary
                    </h3>
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span>Sub Total:</span>
                        <span className="font-semibold">{formatPKR(selectedInvoice.sub_total || 0)}</span>
                      </div>
                      {selectedInvoice.discount_amount > 0 && (
                        <div className="flex justify-between">
                          <span>Discount:</span>
                          <span className="font-semibold text-green-600">-{formatPKR(selectedInvoice.discount_amount)}</span>
                        </div>
                      )}
                      {selectedInvoice.tax_amount > 0 && (
                        <div className="flex justify-between">
                          <span>Tax:</span>
                          <span className="font-semibold">{formatPKR(selectedInvoice.tax_amount)}</span>
                        </div>
                      )}
                      <div className="border-t pt-2">
                        <div className="flex justify-between">
                          <span className="font-bold">Grand Total:</span>
                          <span className="font-bold text-blue-600">{formatPKR(selectedInvoice.grand_total || 0)}</span>
                        </div>
                      </div>
                      <div className="flex justify-between">
                        <span>Amount Paid:</span>
                        <span className="font-semibold text-green-600">{formatPKR(selectedInvoice.amount_paid || 0)}</span>
                      </div>
                      <div className="border-t pt-2">
                        <div className="flex justify-between">
                          <span className="font-bold">Balance Due:</span>
                          <span className="font-bold text-red-600">
                            {formatPKR((selectedInvoice.grand_total || 0) - (selectedInvoice.amount_paid || 0))}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Payment History */}
              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                  <CreditCard size={16} className="mr-2" />
                  Payment History ({invoicePayments.length})
                </h3>
                <div className="bg-gray-50 dark:bg-slate-700 rounded-lg overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-200 dark:bg-slate-600">
                      <tr>
                        <th className="text-left p-3 font-semibold">Date</th>
                        <th className="text-right p-3 font-semibold">Amount</th>
                        <th className="text-left p-3 font-semibold">Method</th>
                        <th className="text-left p-3 font-semibold">Reference / Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoicePayments.length > 0 ? (
                        invoicePayments.map((p) => (
                          <tr key={p.id} className="border-t border-gray-200 dark:border-slate-600">
                            <td className="p-3">{p.paymentDate ? new Date(p.paymentDate).toLocaleDateString() : 'N/A'}</td>
                            <td className="p-3 text-right font-semibold text-green-600">{formatPKR(p.amount || 0)}</td>
                            <td className="p-3 capitalize">{(p.paymentMethod || '').replace('_', ' ') || 'N/A'}</td>
                            <td className="p-3 text-gray-600 dark:text-gray-400">
                              {[p.referenceNumber, p.notes].filter(Boolean).join(' - ') || '-'}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="4" className="p-4 text-center text-gray-500 dark:text-gray-400">
                            No payments recorded yet
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                <div className="bg-gray-50 dark:bg-slate-700 rounded-lg p-3 text-center">
                  <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Invoice Date</p>
                  <p className="font-semibold text-gray-900 dark:text-white text-xs">
                    {new Date(selectedInvoice.invoice_date).toLocaleDateString()}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-slate-700 rounded-lg p-3 text-center">
                  <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Due Date</p>
                  <p className="font-semibold text-gray-900 dark:text-white text-xs">
                    {new Date(selectedInvoice.due_date).toLocaleDateString()}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-slate-700 rounded-lg p-3 text-center">
                  <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Created</p>
                  <p className="font-semibold text-gray-900 dark:text-white text-xs">
                    {new Date(selectedInvoice.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="bg-gray-50 dark:bg-slate-700 rounded-lg p-3 text-center">
                  <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Updated</p>
                  <p className="font-semibold text-gray-900 dark:text-white text-xs">
                    {new Date(selectedInvoice.updated_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
            
            {/* Footer */}
            <div className="bg-gray-50 dark:bg-slate-700 p-4 rounded-b-xl border-t">
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  <p>Invoice generated on {selectedInvoice.created_at ? new Date(selectedInvoice.created_at).toLocaleDateString() : 'N/A'}</p>
                  {selectedInvoice.updated_at && selectedInvoice.updated_at !== selectedInvoice.created_at && (
                    <p>Last updated on {new Date(selectedInvoice.updated_at).toLocaleDateString()}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <div className="relative">
                    <Button 
                      variant="primary" 
                      onClick={(e) => showStyleDropdownInView(selectedInvoice, e)} 
                      className="text-xs px-3 py-1"
                      data-invoice-view-print="true"
                    >
                      <Printer size={14} className="mr-1" />
                      Print Invoice
                    </Button>
                  </div>
                  <Button variant="secondary" onClick={() => setShowViewModal(false)} className="text-xs px-3 py-1">
                    Close
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        invoiceId={selectedInvoice?.id}
        customerId={selectedInvoice?.customer_id}
        onPaymentSuccess={() => fetchInvoices()}
        invoiceNumber={selectedInvoice?.invoice_number}
        customerName={(() => {
          const customer = customers.find(c => c.id === selectedInvoice?.customer_id);
          return customer?.business_name || customer?.name || '';
        })()}
        amountDue={(() => {
          if (!selectedInvoice) return 0;
          const total = Number(selectedInvoice.grand_total || 0);
          const paid = Number(selectedInvoice.amount_paid || 0);
          return Math.max(total - paid, 0);
        })()}
        hideInvoiceSelection={true}
      />
    </div>
  );
};

export default Invoices;
