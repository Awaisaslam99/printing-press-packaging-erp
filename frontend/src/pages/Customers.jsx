import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, MoreVertical, Mail, Phone, X, Building, User, Smartphone, CreditCard, MapPin, Briefcase, Users, CheckCircle, FileText, ExternalLink, Receipt, RefreshCw, AlertCircle } from 'lucide-react';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import { Dropdown, DropdownItem } from '../components/ui/Dropdown';
import { customerService } from '../services/customerService';
import { invoiceService } from '../services/invoiceService';
import { paymentService } from '../services/paymentService';
import addDetailsHeaderImage from '../images/add_details_header.jpg';
import boxHeaderImage from '../images/box_header.jpg';
import Customerstatment from '../components/Customerstatment';
import { ledgerEntryAPI } from '../api/services';

const Customers = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [customers, setCustomers] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const itemsPerPage = 20;
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showStatementModal, setShowStatementModal] = useState(false);
  const [showStatementPreview, setShowStatementPreview] = useState(false);
  const [statementDateRange, setStatementDateRange] = useState({ startDate: '', endDate: '' });
  const [statementLoading, setStatementLoading] = useState(false);
  const [statementError, setStatementError] = useState('');
  const [statementInvoices, setStatementInvoices] = useState([]);
  const [statementPayments, setStatementPayments] = useState([]);
  const [statementLedgerEntries, setStatementLedgerEntries] = useState([]);
  const [showLedgerAdjustmentModal, setShowLedgerAdjustmentModal] = useState(false);
  const [ledgerAdjustmentData, setLedgerAdjustmentData] = useState({
    entry_type: 'debit',
    amount: '',
    description: '',
    entry_date: new Date().toISOString().split('T')[0]
  });
  const [ledgerAdjustmentError, setLedgerAdjustmentError] = useState('');
  const [ledgerAdjustmentSaving, setLedgerAdjustmentSaving] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  const [customerInvoices, setCustomerInvoices] = useState([]);
  const [customerPayments, setCustomerPayments] = useState([]);
  const [formData, setFormData] = useState({
    customer_type: 'business',
    name: '',
    mobile: '',
    business_name: '',
    cnic: '',
    address: '',
    status: 'active'
  });

  // Fetch customers from API — re-runs on page change OR search term change
  useEffect(() => {
    fetchCustomers(currentPage, searchTerm);
  }, [currentPage, searchTerm]);

  const fetchCustomers = async (page = currentPage, search = searchTerm) => {
    try {
      setLoading(true);
      const limit = itemsPerPage;
      const offset = (page - 1) * limit;
      const data = await customerService.getAll({ limit, offset, search });
      
      setCustomers(data.data || []);
      
      if (data.pagination && data.pagination.total !== undefined) {
        setTotalCustomers(data.pagination.total);
        setTotalPages(Math.max(1, Math.ceil(data.pagination.total / limit)));
      } else {
        setTotalPages(1);
        setTotalCustomers((data.data || []).length);
      }
    } catch (error) {
      console.error('Failed to fetch customers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCustomer = async () => {
    try {
      // Validate required fields
      if (!formData.name?.trim()) {
        alert('Customer name is required');
        return;
      }
      
      if (!formData.mobile?.trim()) {
        alert('Customer mobile number is required');
        return;
      }

      // Clean form data - remove empty strings for optional fields
      const cleanFormData = { ...formData };
      Object.keys(cleanFormData).forEach(key => {
        if (cleanFormData[key] === '') {
          if (key !== 'name' && key !== 'mobile') { // Keep required fields even if empty
            delete cleanFormData[key];
          }
        }
      });

      console.log('Creating customer with data:', cleanFormData);
      const response = await customerService.create(cleanFormData);
      console.log('Create customer response:', response);
      const newCustomer = response?.data;
      setShowAddModal(false);
      setFormData({
        customer_type: 'business',
        name: '',
        mobile: '',
        business_name: '',
        cnic: '',
        address: '',
        status: 'active'
      });
      fetchCustomers();

      if (newCustomer?.id && window.confirm('Customer created. Create a job for this customer now?')) {
        openCreateJobForCustomer(newCustomer);
      }
    } catch (error) {
      console.error('Failed to add customer:', error);
      console.error('Error details:', error.response?.data);
    }
  };

  const handleEditCustomer = (customer) => {
    setSelectedCustomer(customer);
    setFormData({
      customer_type: customer.customer_type || 'business',
      name: customer.name || '',
      mobile: customer.mobile || '',
      business_name: customer.business_name || '',
      cnic: customer.cnic || '',
      address: customer.address || '',
      status: customer.status || 'active'
    });
    setShowEditModal(true);
  };

  const handleUpdateCustomer = async () => {
    try {
      console.log('Updating customer ID:', selectedCustomer.id, 'with data:', formData);
      const response = await customerService.update(selectedCustomer.id, formData);
      console.log('Update customer response:', response);
      setShowEditModal(false);
      setSelectedCustomer(null);
      setFormData({
        business_name: '',
        name: '',
        mobile: '',
        cnic: '',
        address: ''
      });
      fetchCustomers();
    } catch (error) {
      console.error('Failed to update customer:', error);
      console.error('Error details:', error.response?.data);
    }
  };

  const handleDeleteCustomer = (customer) => {
    setSelectedCustomer(customer);
    setShowDeleteModal(true);
  };

  const handleDisplayDetails = (customer) => {
    setSelectedCustomer(customer);
    setShowDetailsModal(true);
    fetchCustomerTransactions(customer.id);
  };

  const handleRowSelect = (customer) => {
    setSelectedCustomer(customer);
  };

  const fetchCustomerTransactions = async (customerId) => {
    try {
      setDetailsLoading(true);
      setDetailsError('');

      console.log('Fetching transactions for customer ID:', customerId);

      // Add timeout and error handling to prevent server crash
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), 10000)
      );

      const fetchInvoices = invoiceService.getByCustomer(customerId, { limit: 100, offset: 0 })
        .catch(error => {
          console.error('Invoices fetch error:', error);
          return { data: [] }; // Return empty data on error
        });

      const fetchPayments = paymentService.getByCustomer(customerId, { limit: 100, offset: 0 })
        .catch(error => {
          console.error('Payments fetch error:', error);
          return { data: [] }; // Return empty data on error
        });

      const [invoicesRes, paymentsRes] = await Promise.race([
        Promise.all([fetchInvoices, fetchPayments]),
        timeoutPromise
      ]);

      console.log('Invoices API response:', invoicesRes);
      console.log('Payments API response:', paymentsRes);

      const invoices = [...(invoicesRes.data || [])];
      invoices.sort((a, b) => {
        const aDate = new Date(a?.invoice_date || 0).getTime();
        const bDate = new Date(b?.invoice_date || 0).getTime();
        if (bDate !== aDate) return bDate - aDate;
        const aId = typeof a?.id === 'number' ? a.id : 0;
        const bId = typeof b?.id === 'number' ? b.id : 0;
        return bId - aId;
      });

      const payments = [...(paymentsRes.data || [])];
      payments.sort((a, b) => {
        const aDate = new Date(a?.payment_date || 0).getTime();
        const bDate = new Date(b?.payment_date || 0).getTime();
        if (bDate !== aDate) return bDate - aDate;
        const aId = typeof a?.id === 'number' ? a.id : 0;
        const bId = typeof b?.id === 'number' ? b.id : 0;
        return bId - aId;
      });

      setCustomerInvoices(invoices);
      setCustomerPayments(payments);
    } catch (error) {
      console.error('Failed to fetch customer transactions:', error);
      setDetailsError(error?.response?.data?.message || error.message || 'Failed to load customer transactions');
      setCustomerInvoices([]);
      setCustomerPayments([]);
    } finally {
      setDetailsLoading(false);
    }
  };

  const formatPKR = (amount) => {
    return `PKR ${Number(amount || 0).toLocaleString()}`;
  };

  const formatDate = (value) => {
    if (!value) return '-';
    const date = typeof value === 'number' ? new Date(value) : new Date(value);
    if (isNaN(date.getTime())) return String(value);
    return date.toLocaleDateString();
  };

  const openCustomerStatement = (customer) => {
    setSelectedCustomer(customer);
    setStatementError('');
    setStatementInvoices([]);
    setStatementPayments([]);
    setStatementLedgerEntries([]);
    setStatementDateRange({ startDate: '', endDate: '' });
    setShowStatementModal(true);
  };

  const openLedgerAdjustmentModal = (customer) => {
    setSelectedCustomer(customer);
    setLedgerAdjustmentError('');
    setLedgerAdjustmentData({
      entry_type: 'debit',
      amount: '',
      description: '',
      entry_date: new Date().toISOString().split('T')[0]
    });
    setShowLedgerAdjustmentModal(true);
  };

  const handleSaveLedgerAdjustment = async () => {
    try {
      if (!selectedCustomer?.id) return;

      if (!ledgerAdjustmentData.amount || parseFloat(ledgerAdjustmentData.amount) <= 0) {
        setLedgerAdjustmentError('Please enter a valid amount greater than 0');
        return;
      }
      if (!ledgerAdjustmentData.description?.trim()) {
        setLedgerAdjustmentError('Description is required');
        return;
      }

      setLedgerAdjustmentSaving(true);
      setLedgerAdjustmentError('');

      await ledgerEntryAPI.create({
        customer_id: selectedCustomer.id,
        entry_type: ledgerAdjustmentData.entry_type,
        amount: parseFloat(ledgerAdjustmentData.amount),
        description: ledgerAdjustmentData.description.trim(),
        entry_date: ledgerAdjustmentData.entry_date
      });

      setShowLedgerAdjustmentModal(false);
      fetchCustomers();
    } catch (error) {
      setLedgerAdjustmentError(error?.response?.data?.message || error.message || 'Failed to save ledger adjustment');
    } finally {
      setLedgerAdjustmentSaving(false);
    }
  };

  const applyStatementPreset = (preset) => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const endDate = `${yyyy}-${mm}-${dd}`;

    if (preset === 'weekly') {
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      const sY = start.getFullYear();
      const sM = String(start.getMonth() + 1).padStart(2, '0');
      const sD = String(start.getDate()).padStart(2, '0');
      setStatementDateRange({ startDate: `${sY}-${sM}-${sD}`, endDate });
      return;
    }

    if (preset === 'monthly') {
      const startDate = `${yyyy}-${mm}-01`;
      setStatementDateRange({ startDate, endDate });
      return;
    }

    if (preset === 'yearly') {
      const startDate = `${yyyy}-01-01`;
      setStatementDateRange({ startDate, endDate });
    }
  };

  const generateCustomerStatement = async () => {
    try {
      if (!selectedCustomer?.id) return;
      setStatementLoading(true);
      setStatementError('');

      const [invoicesRes, paymentsRes, ledgerEntriesRes] = await Promise.all([
        invoiceService.getByCustomer(selectedCustomer.id, { limit: 1000, offset: 0 }),
        paymentService.getByCustomer(selectedCustomer.id, { limit: 1000, offset: 0 }),
        ledgerEntryAPI.getAll(selectedCustomer.id, 1000, 0)
      ]);

      setStatementInvoices(invoicesRes.data || []);
      setStatementPayments(paymentsRes.data || []);
      setStatementLedgerEntries(ledgerEntriesRes?.data?.data || []);
      setShowStatementModal(false);
      setShowStatementPreview(true);
    } catch (error) {
      setStatementError(error?.response?.data?.message || error.message || 'Failed to load statement data');
    } finally {
      setStatementLoading(false);
    }
  };

  // Format payment number to display format
  const formatPaymentNumber = (payment) => {
    // First, try to use the actual payment number from database (same field as Payments.jsx)
    if (payment.paymentNumber) {
      return payment.paymentNumber;
    }
    
    // If no paymentNumber, try payment_number (snake_case fallback)
    if (payment.payment_number) {
      return payment.payment_number;
    }
    
    // If no payment_number, try payment_id
    if (payment.payment_id) {
      return `PAY-${payment.payment_id}`;
    }
    
    // If no payment_id, use the id field
    if (payment.id) {
      return `PAY-${payment.id}`;
    }
    
    // Last resort
    return 'PAY-N/A';
  };

  const openCreateInvoiceForCustomer = (customer) => {
    navigate('/invoices', {
      state: {
        createInvoiceForCustomer: {
          id: customer.id,
          customer_type: customer.customer_type,
          name: customer.name,
          mobile: customer.mobile,
          business_name: customer.business_name
        }
      }
    });
  };

  const openCreateJobForCustomer = (customer) => {
    navigate('/jobs', {
      state: {
        createJobForCustomer: {
          id: customer.id,
          customer_type: customer.customer_type,
          name: customer.name,
          mobile: customer.mobile,
          business_name: customer.business_name
        }
      }
    });
  };

  const confirmDeleteCustomer = async () => {
    try {
      const deleteWithInvoices = document.getElementById('deleteWithInvoices')?.checked;
      
      await customerService.delete(selectedCustomer.id, deleteWithInvoices);
      
      setShowDeleteModal(false);
      setSelectedCustomer(null);
      fetchCustomers();
    } catch (error) {
      console.error('Failed to delete customer:', error);
      alert(`Failed to delete customer: ${error.response?.data?.message || error.message}`);
    }
  };

  // Server-side search: customers array already reflects the search from API
  const filteredCustomers = customers;

  const getStatusColor = (status) => {
    return status === 'active' ? 'badge-success' : 'badge-warning';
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
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Customers</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-2">Manage your customer accounts and credit limits</p>
        </div>
        <Button 
          variant="primary" 
          size="lg" 
          className="flex items-center gap-2"
          onClick={() => setShowAddModal(true)}
        >
          <Plus size={20} />
          Add Customer
        </Button>
      </motion.div>

      {/* Search */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Input
          placeholder="Search customers by name or code..."
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setCurrentPage(1); // reset to page 1 on new search
          }}
          className="pl-10"
          icon={<Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />}
        />
      </motion.div>

      {/* Customers Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="card overflow-visible pb-32"
        style={{ minHeight: '400px' }}
      >
        <div className="overflow-visible" style={{ minHeight: '350px' }}>
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="table-header text-left">Customer Type</th>
                <th className="table-header text-left">Customer Details</th>
                <th className="table-header text-left">Mobile</th>
                <th className="table-header text-left">Address</th>
                <th className="table-header text-left">Status</th>
                <th className="table-header text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="table-cell text-center py-8">
                    <div className="flex items-center justify-center">
                      <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
                      <span className="ml-2 text-slate-600 dark:text-slate-400">Loading customers...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan="6" className="table-cell text-center py-8">
                    <p className="text-slate-600 dark:text-slate-400">No customers found</p>
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer, idx) => (
                  <motion.tr
                    key={customer.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: idx * 0.05 }}
                    className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors duration-200"
                    onClick={() => handleRowSelect(customer)}
                  >
                    <td className="table-cell">
                      <span className={`badge ${customer.customer_type === 'business' ? 'badge-blue' : 'badge-green'}`}>
                        {customer.customer_type === 'business' ? 'Business' : 'Walk-through'}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">
                          {customer.customer_type === 'business' ? (customer.business_name || '-') : (customer.name || '-')}
                        </p>
                        <p className="text-sm text-slate-600 dark:text-slate-400">{customer.name}</p>
                      </div>
                    </td>
                    <td className="table-cell">
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {customer.mobile || '-'}
                      </p>
                    </td>
                    <td className="table-cell">
                      <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xs truncate">
                        {customer.address || '-'}
                      </p>
                    </td>
                    <td className="table-cell">
                      <span className={`badge ${getStatusColor(customer.status)}`}>
                        {customer.status}
                      </span>
                    </td>
                    <td className="table-cell text-center" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-2">
                        <button
                          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors duration-200"
                          onClick={() => handleDisplayDetails(customer)}
                          title="Customer Details"
                        >
                          <ExternalLink size={18} className="text-slate-700 dark:text-slate-300" />
                        </button>
                        <button
                          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors duration-200"
                          onClick={() => openCustomerStatement(customer)}
                          title="Customer Statement"
                        >
                          <Receipt size={18} className="text-emerald-600 dark:text-emerald-400" />
                        </button>
                        <button
                          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors duration-200"
                          onClick={() => openCreateInvoiceForCustomer(customer)}
                          title="Create Invoice"
                        >
                          <FileText size={18} className="text-primary-600 dark:text-primary-400" />
                        </button>
                        <Dropdown
                          trigger={
                            <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors duration-200">
                              <MoreVertical size={18} className="text-slate-600 dark:text-slate-400" />
                            </button>
                          }
                        >
                          <DropdownItem onClick={() => openCreateJobForCustomer(customer)}>
                            Create Job
                          </DropdownItem>
                          <DropdownItem onClick={() => openCreateInvoiceForCustomer(customer)}>
                            Create Invoice
                          </DropdownItem>
                          <DropdownItem onClick={() => openCustomerStatement(customer)}>
                            Customer Statement
                          </DropdownItem>
                          <DropdownItem onClick={() => openLedgerAdjustmentModal(customer)}>
                            Ledger Adjustment
                          </DropdownItem>
                          <DropdownItem onClick={() => handleEditCustomer(customer)}>
                            Edit Customer
                          </DropdownItem>
                          <DropdownItem onClick={() => handleDisplayDetails(customer)}>
                            Display Details
                          </DropdownItem>
                          <DropdownItem onClick={() => handleDeleteCustomer(customer)} className="text-red-600 dark:text-red-400">
                            Delete Customer
                          </DropdownItem>
                        </Dropdown>
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination UI — always show when not loading and there is data */}
        {!loading && totalCustomers > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-700 sm:px-6 mt-4">
            <div className="flex-1 flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  Showing{' '}
                  <span className="font-medium">{totalCustomers === 0 ? 0 : ((currentPage - 1) * itemsPerPage) + 1}</span>
                  {' '}to{' '}
                  <span className="font-medium">{Math.min(currentPage * itemsPerPage, totalCustomers)}</span>
                  {' '}of{' '}
                  <span className="font-medium">{totalCustomers}</span>{' '}customers
                </p>
              </div>
              {totalPages > 1 && (
                <div>
                  <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                    {/* Previous button */}
                    <button
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center px-3 py-2 rounded-l-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm font-medium text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>

                    {/* Page number buttons with smart ellipsis */}
                    {(() => {
                      const pages = [];
                      for (let i = 1; i <= totalPages; i++) {
                        const isFirst = i === 1;
                        const isLast = i === totalPages;
                        const isNearCurrent = i >= currentPage - 2 && i <= currentPage + 2;

                        if (isFirst || isLast || isNearCurrent) {
                          pages.push(
                            <button
                              key={i}
                              onClick={() => setCurrentPage(i)}
                              className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                                currentPage === i
                                  ? 'z-10 bg-primary-50 dark:bg-primary-900 border-primary-500 text-primary-600 dark:text-primary-400'
                                  : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700'
                              }`}
                            >
                              {i}
                            </button>
                          );
                        } else if (
                          (i === currentPage - 3 && currentPage - 3 > 1) ||
                          (i === currentPage + 3 && currentPage + 3 < totalPages)
                        ) {
                          pages.push(
                            <span
                              key={`ellipsis-${i}`}
                              className="relative inline-flex items-center px-4 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm font-medium text-slate-500"
                            >
                              ...
                            </span>
                          );
                        }
                      }
                      return pages;
                    })()}

                    {/* Next button */}
                    <button
                      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                      className="relative inline-flex items-center px-3 py-2 rounded-r-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm font-medium text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </nav>
                </div>
              )}
            </div>
          </div>
        )}
      </motion.div>

      <Modal
        isOpen={showStatementModal}
        onClose={() => {
          setShowStatementModal(false);
          setStatementError('');
        }}
        title="Customer Statement"
      >
        <div className="space-y-4">
          <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{selectedCustomer?.customer_type === 'business' ? (selectedCustomer?.business_name || selectedCustomer?.name) : selectedCustomer?.name}</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">Select date range to generate statement</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <Button variant="secondary" onClick={() => applyStatementPreset('weekly')}>Weekly</Button>
            <Button variant="secondary" onClick={() => applyStatementPreset('monthly')}>Monthly</Button>
            <Button variant="secondary" onClick={() => applyStatementPreset('yearly')}>Yearly</Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Start Date</label>
              <Input
                type="date"
                value={statementDateRange.startDate}
                onChange={(e) => setStatementDateRange({ ...statementDateRange, startDate: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">End Date</label>
              <Input
                type="date"
                value={statementDateRange.endDate}
                onChange={(e) => setStatementDateRange({ ...statementDateRange, endDate: e.target.value })}
              />
            </div>
          </div>

          {statementError && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-800 dark:text-red-200">
              {statementError}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={() => setShowStatementModal(false)} className="flex-1">
              Cancel
            </Button>
            <Button variant="primary" onClick={generateCustomerStatement} disabled={statementLoading || !selectedCustomer?.id} className="flex-1">
              {statementLoading ? 'Generating...' : 'Generate Statement'}
            </Button>
          </div>
        </div>
      </Modal>

      <Customerstatment
        customer={selectedCustomer}
        invoices={statementInvoices}
        payments={statementPayments}
        ledgerEntries={statementLedgerEntries}
        dateRange={statementDateRange}
        isOpen={showStatementPreview}
        onClose={() => {
          setShowStatementPreview(false);
        }}
      />

      {/* Ledger Adjustment Modal */}
      <Modal
        isOpen={showLedgerAdjustmentModal}
        onClose={() => setShowLedgerAdjustmentModal(false)}
        title={`Ledger Adjustment - ${selectedCustomer?.name || ''}`}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            A manual debit (customer owes more) or credit (customer owes less) applied against the computed ledger - for corrections or write-offs, not a real invoice or payment.
          </p>

          {ledgerAdjustmentError && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 text-sm">
              <AlertCircle size={16} />
              {ledgerAdjustmentError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Type</label>
            <div className="flex gap-2">
              <button
                type="button"
                className={`flex-1 py-2 rounded-lg text-sm font-medium border ${ledgerAdjustmentData.entry_type === 'debit' ? 'bg-red-600 text-white border-red-600' : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'}`}
                onClick={() => setLedgerAdjustmentData({ ...ledgerAdjustmentData, entry_type: 'debit' })}
              >
                Debit (owes more)
              </button>
              <button
                type="button"
                className={`flex-1 py-2 rounded-lg text-sm font-medium border ${ledgerAdjustmentData.entry_type === 'credit' ? 'bg-green-600 text-white border-green-600' : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'}`}
                onClick={() => setLedgerAdjustmentData({ ...ledgerAdjustmentData, entry_type: 'credit' })}
              >
                Credit (owes less)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Amount (PKR)</label>
            <Input
              type="number"
              value={ledgerAdjustmentData.amount}
              onChange={(e) => setLedgerAdjustmentData({ ...ledgerAdjustmentData, amount: e.target.value })}
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Date</label>
            <Input
              type="date"
              value={ledgerAdjustmentData.entry_date}
              onChange={(e) => setLedgerAdjustmentData({ ...ledgerAdjustmentData, entry_date: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Description</label>
            <textarea
              value={ledgerAdjustmentData.description}
              onChange={(e) => setLedgerAdjustmentData({ ...ledgerAdjustmentData, description: e.target.value })}
              placeholder="Reason for this adjustment"
              rows={3}
              className="w-full resize-none rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-sm text-slate-900 shadow-sm transition focus:border-transparent focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 dark:border-slate-700 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setShowLedgerAdjustmentModal(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSaveLedgerAdjustment} disabled={ledgerAdjustmentSaving} className="w-full sm:w-auto">
              {ledgerAdjustmentSaving ? 'Saving...' : 'Save Adjustment'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Add Customer Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Customer"
      >
        <div className="space-y-6">
          {/* Header Image */}
          <img 
            src={addDetailsHeaderImage} 
            alt="Add Customer Header"
            className="w-full h-auto object-cover rounded-lg"
          />
          
          {/* Customer Type Selection with Enhanced Styling */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
            <div className="flex items-center mb-4">
              <Users className="w-5 h-5 text-blue-600 dark:text-blue-400 mr-2" />
              <label className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                Select Customer Type
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, customer_type: 'business' })}
                className={`p-4 rounded-lg border-2 transition-all duration-200 ${
                  formData.customer_type === 'business'
                    ? 'border-blue-500 bg-blue-100 dark:bg-blue-900/30 dark:border-blue-400'
                    : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:border-blue-300 dark:hover:border-blue-700'
                }`}
              >
                <Building className="w-6 h-6 mx-auto mb-2 text-blue-600 dark:text-blue-400" />
                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">Business Customer</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400 mt-1">Full business details</span>
              </button>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, customer_type: 'walk-through' })}
                className={`p-4 rounded-lg border-2 transition-all duration-200 ${
                  formData.customer_type === 'walk-through'
                    ? 'border-green-500 bg-green-100 dark:bg-green-900/30 dark:border-green-400'
                    : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:border-green-300 dark:hover:border-green-700'
                }`}
              >
                <User className="w-6 h-6 mx-auto mb-2 text-green-600 dark:text-green-400" />
                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">Walk-through Customer</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400 mt-1">Quick customer entry</span>
              </button>
            </div>
          </div>

          {/* Business Name - Only for Business Customers */}
          {formData.customer_type === 'business' && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
              className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              <div className="flex items-center mb-3">
                <Building className="w-5 h-5 text-blue-600 dark:text-blue-400 mr-2" />
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Business Name <span className="text-red-500">*</span>
                </label>
              </div>
              <Input
                placeholder="e.g., ABC Printing Solutions"
                value={formData.business_name}
                onChange={(e) => setFormData({ ...formData, business_name: e.target.value })}
                className="border-blue-200 dark:border-blue-800 focus:border-blue-500 dark:focus:border-blue-400"
                required
              />
            </motion.div>
          )}

          {/* Customer Name - Common for both types */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
          >
            <div className="flex items-center mb-3">
              <User className="w-5 h-5 text-green-600 dark:text-green-400 mr-2" />
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Customer Name <span className="text-red-500">*</span>
              </label>
            </div>
            <Input
              placeholder="e.g., John Smith"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="border-green-200 dark:border-green-800 focus:border-green-500 dark:focus:border-green-400"
              required
            />
          </motion.div>

          {/* Customer Mobile - Common for both types */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.2 }}
            className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
          >
            <div className="flex items-center mb-3">
              <Smartphone className="w-5 h-5 text-purple-600 dark:text-purple-400 mr-2" />
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Customer Mobile <span className="text-red-500">*</span>
              </label>
            </div>
            <Input
              placeholder="e.g., +92-300-1234567"
              value={formData.mobile}
              onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
              className="border-purple-200 dark:border-purple-800 focus:border-purple-500 dark:focus:border-purple-400"
              required
            />
          </motion.div>

          {/* CNIC - Only for Business Customers */}
          {formData.customer_type === 'business' && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.3 }}
              className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              <div className="flex items-center mb-3">
                <CreditCard className="w-5 h-5 text-orange-600 dark:text-orange-400 mr-2" />
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  CNIC <span className="text-red-500">*</span>
                </label>
              </div>
              <Input
                placeholder="e.g., 12345-1234567-1"
                value={formData.cnic}
                onChange={(e) => setFormData({ ...formData, cnic: e.target.value })}
                className="border-orange-200 dark:border-orange-800 focus:border-orange-500 dark:focus:border-orange-400"
                required
              />
            </motion.div>
          )}

          {/* Address - Only for Business Customers */}
          {formData.customer_type === 'business' && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.4 }}
              className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              <div className="flex items-center mb-3">
                <MapPin className="w-5 h-5 text-red-600 dark:text-red-400 mr-2" />
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Address <span className="text-red-500">*</span>
                </label>
              </div>
              <Input
                placeholder="e.g., 123 Business Street, City, Country"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="border-red-200 dark:border-red-800 focus:border-red-500 dark:focus:border-red-400"
                required
              />
            </motion.div>
          )}
          
          {/* Status Selection */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.5 }}
            className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
          >
            <div className="flex items-center mb-3">
              <CheckCircle className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mr-2" />
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Status
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, status: 'active' })}
                className={`p-3 rounded-lg border-2 transition-all duration-200 ${
                  formData.status === 'active'
                    ? 'border-green-500 bg-green-100 dark:bg-green-900/30 dark:border-green-400'
                    : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:border-green-300 dark:hover:border-green-700'
                }`}
              >
                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">Active</span>
              </button>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, status: 'inactive' })}
                className={`p-3 rounded-lg border-2 transition-all duration-200 ${
                  formData.status === 'inactive'
                    ? 'border-yellow-500 bg-yellow-100 dark:bg-yellow-900/30 dark:border-yellow-400'
                    : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:border-yellow-300 dark:hover:border-yellow-700'
                }`}
              >
                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">Inactive</span>
              </button>
            </div>
          </motion.div>
          
          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.6 }}
            className="flex gap-4 pt-6"
          >
            <Button
              variant="secondary"
              onClick={() => setShowAddModal(false)}
              className="flex-1 py-3 text-base font-medium"
            >
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleAddCustomer}
              className="flex-1 py-3 text-base font-medium bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
              disabled={
                formData.customer_type === 'business' 
                  ? !formData.business_name || !formData.name || !formData.mobile || !formData.cnic || !formData.address
                  : !formData.name || !formData.mobile
              }
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Add Customer
            </Button>
          </motion.div>
        </div>
      </Modal>

      {/* Edit Customer Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Customer"
      >
        <div className="space-y-6">
          {/* Customer Type Display (Read-only in Edit Mode) */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
            <div className="flex items-center mb-4">
              <Users className="w-5 h-5 text-blue-600 dark:text-blue-400 mr-2" />
              <label className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                Customer Type
              </label>
            </div>
            <div className="flex items-center">
              {formData.customer_type === 'business' ? (
                <div className="flex items-center p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg border border-blue-300 dark:border-blue-600">
                  <Building className="w-5 h-5 text-blue-600 dark:text-blue-400 mr-2" />
                  <span className="text-sm font-medium text-blue-800 dark:text-blue-200">Business Customer</span>
                </div>
              ) : (
                <div className="flex items-center p-3 bg-green-100 dark:bg-green-900/30 rounded-lg border border-green-300 dark:border-green-600">
                  <User className="w-5 h-5 text-green-600 dark:text-green-400 mr-2" />
                  <span className="text-sm font-medium text-green-800 dark:text-green-200">Walk-through Customer</span>
                </div>
              )}
            </div>
          </div>

          {/* Business Name - Only for Business Customers */}
          {formData.customer_type === 'business' && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
              className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              <div className="flex items-center mb-3">
                <Building className="w-5 h-5 text-blue-600 dark:text-blue-400 mr-2" />
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Business Name <span className="text-red-500">*</span>
                </label>
              </div>
              <Input
                placeholder="e.g., ABC Printing Solutions"
                value={formData.business_name}
                onChange={(e) => setFormData({ ...formData, business_name: e.target.value })}
                className="border-blue-200 dark:border-blue-800 focus:border-blue-500 dark:focus:border-blue-400"
                required
              />
            </motion.div>
          )}

          {/* Customer Name - Common for both types */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
          >
            <div className="flex items-center mb-3">
              <User className="w-5 h-5 text-green-600 dark:text-green-400 mr-2" />
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Customer Name <span className="text-red-500">*</span>
              </label>
            </div>
            <Input
              placeholder="e.g., John Smith"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="border-green-200 dark:border-green-800 focus:border-green-500 dark:focus:border-green-400"
              required
            />
          </motion.div>

          {/* Customer Mobile - Common for both types */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.2 }}
            className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
          >
            <div className="flex items-center mb-3">
              <Smartphone className="w-5 h-5 text-purple-600 dark:text-purple-400 mr-2" />
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Customer Mobile <span className="text-red-500">*</span>
              </label>
            </div>
            <Input
              placeholder="e.g., +92-300-1234567"
              value={formData.mobile}
              onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
              className="border-purple-200 dark:border-purple-800 focus:border-purple-500 dark:focus:border-purple-400"
              required
            />
          </motion.div>

          {/* CNIC - Only for Business Customers */}
          {formData.customer_type === 'business' && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.3 }}
              className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              <div className="flex items-center mb-3">
                <CreditCard className="w-5 h-5 text-orange-600 dark:text-orange-400 mr-2" />
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  CNIC <span className="text-red-500">*</span>
                </label>
              </div>
              <Input
                placeholder="e.g., 12345-1234567-1"
                value={formData.cnic}
                onChange={(e) => setFormData({ ...formData, cnic: e.target.value })}
                className="border-orange-200 dark:border-orange-800 focus:border-orange-500 dark:focus:border-orange-400"
                required
              />
            </motion.div>
          )}

          {/* Address - Only for Business Customers */}
          {formData.customer_type === 'business' && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.4 }}
              className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              <div className="flex items-center mb-3">
                <MapPin className="w-5 h-5 text-red-600 dark:text-red-400 mr-2" />
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Address <span className="text-red-500">*</span>
                </label>
              </div>
              <Input
                placeholder="e.g., 123 Business Street, City, Country"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="border-red-200 dark:border-red-800 focus:border-red-500 dark:focus:border-red-400"
                required
              />
            </motion.div>
          )}
          
          {/* Status Selection */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.5 }}
            className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700 shadow-sm"
          >
            <div className="flex items-center mb-3">
              <CheckCircle className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mr-2" />
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Status
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, status: 'active' })}
                className={`p-3 rounded-lg border-2 transition-all duration-200 ${
                  formData.status === 'active'
                    ? 'border-green-500 bg-green-100 dark:bg-green-900/30 dark:border-green-400'
                    : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:border-green-300 dark:hover:border-green-700'
                }`}
              >
                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">Active</span>
              </button>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, status: 'inactive' })}
                className={`p-3 rounded-lg border-2 transition-all duration-200 ${
                  formData.status === 'inactive'
                    ? 'border-yellow-500 bg-yellow-100 dark:bg-yellow-900/30 dark:border-yellow-400'
                    : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:border-yellow-300 dark:hover:border-yellow-700'
                }`}
              >
                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">Inactive</span>
              </button>
            </div>
          </motion.div>
          
          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.6 }}
            className="flex gap-4 pt-6"
          >
            <Button
              variant="secondary"
              onClick={() => setShowEditModal(false)}
              className="flex-1 py-3 text-base font-medium"
            >
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleUpdateCustomer}
              className="flex-1 py-3 text-base font-medium bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
              disabled={
                formData.customer_type === 'business' 
                  ? !formData.business_name || !formData.name || !formData.mobile || !formData.cnic || !formData.address
                  : !formData.name || !formData.mobile
              }
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Update Customer
            </Button>
          </motion.div>
        </div>
      </Modal>

      {/* Delete Customer Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete Customer"
      >
        <div className="space-y-4">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <p className="text-red-800 dark:text-red-200">
              Are you sure you want to delete customer <strong>{selectedCustomer?.name}</strong>?
            </p>
            <p className="text-red-600 dark:text-red-400 text-sm mt-2">
              This action cannot be undone and will permanently remove this customer and all associated data.
            </p>
          </div>
            
          {/* Cascading Delete Option */}
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 mt-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                id="deleteWithInvoices"
                className="w-4 h-4 text-yellow-600 focus:ring-yellow-500 rounded border-yellow-300 dark:bg-yellow-800 dark:border-yellow-600"
              />
              <span className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                Also delete all Related Invoices
              </span>
            </label>
            <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-2">
              Check this option to delete customer AND all their invoices. Uncheck to keep invoices for record-keeping.
            </p>
          </div>
          
          <div className="flex gap-3 pt-4">
            <Button
              variant="secondary"
              onClick={() => setShowDeleteModal(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={confirmDeleteCustomer}
              className="flex-1"
            >
              Delete Customer
            </Button>
          </div>
        </div>
      </Modal>

      {/* Customer Details Modal - Rearranged Layout */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => {
          setShowDetailsModal(false);
          setDetailsError('');
          setCustomerInvoices([]);
          setCustomerPayments([]);
        }}
        title="Customer Details"
        size="large"
        className=""
        showCloseButton={true}
      >
        <div className="bg-white dark:bg-slate-900">

          {/* Header */}
          <div className="bg-blue-600 dark:bg-blue-800">
            <img 
              src={boxHeaderImage} 
              alt="Customer Details Header"
              className="w-full h-auto object-cover"
            />
          </div>

          {/* Action Buttons */}
          <div className="bg-gray-100 dark:bg-gray-800 px-6 py-3 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3">
              <Button 
                variant="secondary" 
                size="sm" 
                onClick={() => fetchCustomerTransactions(selectedCustomer.id)} 
                disabled={detailsLoading}
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${detailsLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button 
                variant="primary" 
                size="sm" 
                onClick={() => openCreateInvoiceForCustomer(selectedCustomer)}
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Invoice
              </Button>
              <span className="px-3 py-1 bg-green-600 text-white text-sm rounded-full">
                {selectedCustomer?.status === 'active' ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Loading State */}
            {detailsLoading && (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
                <span className="text-slate-600 dark:text-slate-400">Loading customer details...</span>
              </div>
            )}

            {/* Error State */}
            {detailsError && (
              <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                  <p className="text-red-800 dark:text-red-200 text-sm">{detailsError}</p>
                </div>
              </div>
            )}

            {/* Customer Details */}
            {!detailsLoading && !detailsError && (
              <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-gray-700 rounded-lg">
                <div className="bg-blue-600 dark:bg-blue-800 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-white" />
                    <h3 className="text-lg font-semibold text-white">Customer Information</h3>
                  </div>
                </div>
                <div className="p-4 space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <Building className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      <div>
                        <p className="text-xs text-gray-600 dark:text-gray-400 uppercase font-medium">Customer Type</p>
                        <p className="font-medium text-slate-900 dark:text-white">
                          {selectedCustomer?.customer_type === 'business' ? 'Business Customer' : 'Walk-through Customer'}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <Briefcase className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                      <div>
                        <p className="text-xs text-gray-600 dark:text-gray-400 uppercase font-medium">Customer Code</p>
                        <p className="font-medium text-slate-900 dark:text-white">
                          {selectedCustomer?.customer_code || 'N/A'}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <User className="w-5 h-5 text-green-600 dark:text-green-400" />
                      <div>
                        <p className="text-xs text-gray-600 dark:text-gray-400 uppercase font-medium">Customer Name</p>
                        <p className="font-medium text-slate-900 dark:text-white">
                          {selectedCustomer?.customer_type === 'business'
                            ? selectedCustomer?.business_name || selectedCustomer?.name || 'Customer'
                            : selectedCustomer?.name || 'Customer'}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <Smartphone className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                      <div>
                        <p className="text-xs text-gray-600 dark:text-gray-400 uppercase font-medium">Mobile Number</p>
                        <p className="font-medium text-slate-900 dark:text-white">
                          {selectedCustomer?.mobile || 'N/A'}
                        </p>
                      </div>
                    </div>
                    
                    {selectedCustomer?.address && (
                      <div className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <MapPin className="w-5 h-5 text-red-600 dark:text-red-400 mt-1" />
                        <div className="flex-1">
                          <p className="text-xs text-gray-600 dark:text-gray-400 uppercase font-medium">Address</p>
                          <p className="font-medium text-slate-900 dark:text-white">
                            {selectedCustomer.address}
                          </p>
                        </div>
                      </div>
                    )}
                    
                    {selectedCustomer?.cnic && (
                      <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <CreditCard className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                        <div>
                          <p className="text-xs text-gray-600 dark:text-gray-400 uppercase font-medium">CNIC</p>
                          <p className="font-medium text-slate-900 dark:text-white">
                            {selectedCustomer.cnic}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Invoice History */}
            {!detailsLoading && !detailsError && (
              <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-gray-700">
                <div className="bg-blue-600 dark:bg-blue-800 px-6 py-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-white">Invoice History</h3>
                    <span className="px-3 py-1 bg-white text-blue-600 text-sm rounded-full font-semibold">
                      {customerInvoices.length} Invoices
                    </span>
                  </div>
                </div>
                
                <div className="max-h-96 overflow-y-auto">
                  {customerInvoices.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <FileText className="w-12 h-12 text-gray-400 mb-3" />
                      <p className="text-gray-500 text-sm">No invoices found</p>
                      <p className="text-gray-400 text-xs mt-1">Create an invoice to get started</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-200 dark:divide-gray-700">
                      {customerInvoices.map((invoice) => (
                        <div key={invoice.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700">
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-medium text-slate-900 dark:text-white mb-1">
                                Invoice #{invoice.invoice_number || `INV-${invoice.id}` || 'N/A'}
                              </p>
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                {formatDate(invoice.invoice_date)}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-slate-900 dark:text-white">
                                {formatPKR(invoice.total_amount)}
                              </p>
                              <span className={`inline-block px-2 py-1 text-xs rounded-full ${
                                invoice.payment_status === 'paid' 
                                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                  : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                              }`}>
                                {invoice.payment_status}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Payment History */}
            {!detailsLoading && !detailsError && (
              <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-gray-700">
                <div className="bg-green-600 dark:bg-green-800 px-6 py-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-white">Payment History</h3>
                    <span className="px-3 py-1 bg-white text-green-600 text-sm rounded-full font-semibold">
                      {customerPayments.length} Payments
                    </span>
                  </div>
                </div>
                
                <div className="max-h-96 overflow-y-auto">
                  {customerPayments.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <Receipt className="w-12 h-12 text-gray-400 mb-3" />
                      <p className="text-gray-500 text-sm">No payments found</p>
                      <p className="text-gray-400 text-xs mt-1">Record payments for invoices</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-200 dark:divide-gray-700">
                      {customerPayments.map((payment) => (
                        <div key={payment.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700">
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-medium text-slate-900 dark:text-white mb-1">
                                Payment #{formatPaymentNumber(payment)}
                              </p>
                              <p className="text-sm text-gray-600 dark:text-gray-400">
                                {formatDate(payment.paymentDate || payment.payment_date || payment.date || payment.created_at || payment.transaction_date)}
                              </p>
                              {payment.invoice_number && (
                                <p className="text-sm text-blue-600 dark:text-blue-400 mt-1">
                                  For Invoice #{payment.invoice_number || `INV-${payment.invoice_id}` || 'N/A'}
                                </p>
                              )}
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-slate-900 dark:text-white">
                                {formatPKR(payment.amount)}
                              </p>
                              <span className={`inline-block px-2 py-1 text-xs rounded-full ${
                                payment.status === 'completed' 
                                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                  : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                              }`}>
                                {payment.status}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Customers;
