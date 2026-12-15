import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Plus, Search, MoreVertical, CheckCircle, Clock, X, Edit2, Trash2, Eye, DollarSign, Calendar, CreditCard, Building, FileText, Tag, Zap, Wrench, Car, Home, Users, TrendingUp, Package, ChevronDown, MoreHorizontal, ZapIcon, Lightbulb, Hammer, Plane, Building2, Users2, Megaphone, MoreHorizontalIcon, Banknote, FileCheck, ArrowUpDown, Wallet } from "lucide-react";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Modal from "../components/ui/Modal";
import expenseService from "../services/expenseService";
import { machineService } from "../services/productionService";

const Expenses = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [dateRange, setDateRange] = useState({
    startDate: "",
    endDate: ""
  });
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [stats, setStats] = useState({
    totalExpenses: 0,
    approvedCount: 0,
    pendingCount: 0
  });
  const [formData, setFormData] = useState({
    category: "Utility Bill",
    description: "",
    amount: "",
    date: new Date().toISOString().split("T")[0],
    paymentMethod: "cash",
    status: "pending",
    machineId: ""
  });
  const [machines, setMachines] = useState([]);

  useEffect(() => {
    machineService.getActive()
      .then((res) => setMachines(res.data || []))
      .catch(() => setMachines([]));
  }, []);

  const PAGE_SIZE = 50;
  const abortControllerRef = useRef(null);
  const skipInitialDateFetchRef = useRef(true);
  const loadMoreRef = useRef(null);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Fetch expenses from database - combined with debouncing
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchExpensesAndStats({ nextOffset: 0, append: false });
    }, 300); // 300ms debounce

    return () => clearTimeout(timeoutId);
  }, []);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest(".relative")) {
        document.querySelectorAll("[id$=\"Dropdown\"]").forEach(dropdown => {
          dropdown.classList.add("hidden");
        });
      }
    };

    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  // Refetch expenses when date range changes - with debouncing
  useEffect(() => {
    if (skipInitialDateFetchRef.current) {
      skipInitialDateFetchRef.current = false;
      return;
    }

    const timeoutId = setTimeout(() => {
      fetchExpensesAndStats({ nextOffset: 0, append: false });
    }, 500); // 500ms debounce for date changes

    return () => clearTimeout(timeoutId);
  }, [dateRange.startDate, dateRange.endDate]);

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (!first?.isIntersecting) return;
        if (!hasMore) return;
        if (loading || isFetchingMore) return;
        fetchExpensesAndStats({ nextOffset: offset + PAGE_SIZE, append: true });
      },
      { root: null, rootMargin: '200px', threshold: 0 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loading, isFetchingMore, offset, dateRange.startDate, dateRange.endDate]);

  const fetchExpensesAndStats = async ({ nextOffset = 0, append = false } = {}) => {
    try {
      if (!append) {
        setLoading(true);
        setError('');
        setExpenses([]);
        setOffset(0);
        setHasMore(true);
      } else {
        setIsFetchingMore(true);
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;

      const params = {
        limit: PAGE_SIZE,
        offset: nextOffset
      };
      if (dateRange.startDate) params.startDate = dateRange.startDate;
      if (dateRange.endDate) params.endDate = dateRange.endDate;

      const promises = [expenseService.getAllExpenses('/expenses', params, { signal: controller.signal })];
      if (!append) promises.push(expenseService.getExpenseStats());

      const [expensesResponse, statsResponse] = await Promise.allSettled(promises);
      
      // Handle expenses response
      let expensesData = [];
      let totalCount = 0;
      if (expensesResponse.status === 'fulfilled') {
        const response = expensesResponse.value;
        console.log('Expenses API Response:', response); // Debug log
        
        // Handle different response structures
        if (response?.data && Array.isArray(response.data)) {
          expensesData = response.data;
          totalCount = response.totalCount || response.data.length;
        } else if (Array.isArray(response)) {
          expensesData = response;
          totalCount = response.length;
        } else if (response?.success && Array.isArray(response.data)) {
          expensesData = response.data;
          totalCount = response.data.length;
        } else {
          expensesData = [];
          totalCount = 0;
        }

        const sortedExpenses = [...expensesData].sort((a, b) => {
          const dateA = new Date(a.created_at || a.expense_date || 0);
          const dateB = new Date(b.created_at || b.expense_date || 0);
          return dateB.getTime() - dateA.getTime();
        });

        if (append) {
          setExpenses((prev) => [...prev, ...sortedExpenses]);
        } else {
          setExpenses(sortedExpenses);
        }

        setOffset(nextOffset);
        setHasMore(nextOffset + sortedExpenses.length < totalCount);
      } else {
        console.error('Expenses fetch failed:', expensesResponse.reason);
        // Check if it's a 429 error
        if (expensesResponse.reason?.response?.status === 429) {
          setError('Too many requests. Please wait a moment and try again.');
        } else {
          setError('Failed to fetch expenses');
        }
        if (!append) setExpenses([]);
      }
      
      // Handle stats response
      if (!append) {
        if (statsResponse?.status === 'fulfilled') {
          const statsData = statsResponse.value;
          console.log('Stats API Response:', statsData); // Debug log

          // Handle different response structures
          let stats = {};
          if (statsData?.data) {
            stats = statsData.data;
          } else if (statsData) {
            stats = statsData;
          } else {
            throw new Error('No stats data received');
          }

          setStats({
            totalExpenses: stats.totalExpenses || 0,
            approvedCount: stats.approvedCount || 0,
            pendingCount: stats.pendingCount || 0
          });
        } else {
          console.error('Stats fetch failed:', statsResponse?.reason);
          // Check if it's a 429 error
          if (statsResponse?.reason?.response?.status === 429) {
            // Don't overwrite error message if expenses already failed with 429
            // We'll just use the same error message for consistency
            setError('Too many requests. Please wait a moment and try again.');
          }

          // Set default stats if API fails - calculate from local expenses
          const approved = expensesData.filter(e => e.status === 'approved').length;
          const pending = expensesData.filter(e => e.status === 'pending').length;
          const total = expensesData.reduce((sum, e) => sum + (e.amount || 0), 0);

          const calculatedStats = {
            totalExpenses: total,
            approvedCount: approved,
            pendingCount: pending
          };

          console.log('Fallback calculated stats:', calculatedStats); // Debug log
          setStats(calculatedStats);
        }
      }
    } catch (error) {
      console.error('Unexpected error in fetchExpensesAndStats:', error);
      setError('An unexpected error occurred. Please try again.');
      if (!append) setExpenses([]);
      setStats({
        totalExpenses: 0,
        approvedCount: 0,
        pendingCount: 0
      });
    } finally {
      setLoading(false);
      setIsFetchingMore(false);
    }
  };

  // Keep individual fetch functions for specific use cases
  const fetchExpenses = async () => {
    try {
      setLoading(true);
      
      // Build query parameters
      const params = new URLSearchParams();
      if (dateRange.startDate) {
        params.append('startDate', dateRange.startDate);
      }
      if (dateRange.endDate) {
        params.append('endDate', dateRange.endDate);
      }
      
      const url = params.toString() ? `/expenses?${params.toString()}` : '/expenses';
      const response = await expenseService.getAllExpenses(url);
      console.log('API Response:', response); // Debug log
      
      // Handle different response structures
      let expensesData = [];
      if (response?.data && Array.isArray(response.data)) {
        expensesData = response.data;
      } else if (Array.isArray(response)) {
        expensesData = response;
      } else if (response?.success && Array.isArray(response.data)) {
        expensesData = response.data;
      } else {
        expensesData = [];
      }
      
      console.log('Processed expenses:', expensesData); // Debug log
      
      // Sort expenses by created_at (newest first) to ensure new expenses appear at top
      const sortedExpenses = expensesData.sort((a, b) => {
        const dateA = new Date(a.created_at || a.expense_date || 0);
        const dateB = new Date(b.created_at || b.expense_date || 0);
        return dateB.getTime() - dateA.getTime();
      });
      
      setExpenses(sortedExpenses);
      setError('');
    } catch (error) {
      console.error('Error:', error);
      // Check if it's a 429 error
      if (error.response?.status === 429) {
        setError('Too many requests. Please wait a moment and try again.');
      } else {
        setError('Failed to fetch expenses');
      }
      setExpenses([]); // Set to empty array on error
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const statsData = await expenseService.getExpenseStats();
      console.log('Stats API Response:', statsData); // Debug log
      
      // Handle different response structures
      let stats = {};
      if (statsData?.data) {
        stats = statsData.data;
      } else if (statsData) {
        stats = statsData;
      } else {
        throw new Error('No stats data received');
      }
      
      console.log('Processed stats:', stats); // Debug log
      setStats({
        totalExpenses: stats.totalExpenses || 0,
        approvedCount: stats.approvedCount || 0,
        pendingCount: stats.pendingCount || 0
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
      // Set default stats if API fails - calculate from local expenses
      const approved = expenses.filter(e => e.status === 'approved').length;
      const pending = expenses.filter(e => e.status === 'pending').length;
      const total = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
      
      const calculatedStats = {
        totalExpenses: total,
        approvedCount: approved,
        pendingCount: pending
      };
      
      console.log('Fallback calculated stats:', calculatedStats); // Debug log
      setStats(calculatedStats);
    }
  };

  
  const filteredExpenses = expenses.filter(expense =>
    searchTerm === '' ||
    expense.expense_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    expense.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    expense.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getPaymentMethodIcon = (paymentMethod) => {
    const icons = {
      'cash': Banknote,
      'check': FileCheck,
      'bank_transfer': ArrowUpDown,
      'credit_card': CreditCard,
      'other': Wallet
    };
    return icons[paymentMethod] || Wallet;
  };

  const getPaymentMethodColor = (paymentMethod) => {
    const colors = {
      'cash': 'bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/30 dark:to-emerald-800/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-700',
      'check': 'bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900/30 dark:to-cyan-800/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700',
      'bank_transfer': 'bg-gradient-to-r from-purple-50 to-violet-50 dark:from-purple-900/30 dark:to-violet-800/30 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-700',
      'credit_card': 'bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/30 dark:to-amber-800/30 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-700',
      'other': 'bg-gradient-to-r from-slate-50 to-gray-50 dark:from-slate-900/30 dark:to-gray-800/30 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
    };
    return colors[paymentMethod] || colors.other;
  };

  const getPaymentMethodLabel = (paymentMethod) => {
    const labels = {
      'cash': 'Cash',
      'check': 'Check',
      'bank_transfer': 'Bank Transfer',
      'credit_card': 'Credit Card',
      'other': 'Other'
    };
    return labels[paymentMethod] || 'Other';
  };

  const getCategoryIcon = (category) => {
    const icons = {
      'Utility Bill': Zap,
      'Supplies': Package,
      'Maintenance': Wrench,
      'Travel': Plane,
      'Rent': Building2,
      'Salaries': Users2,
      'Marketing': Megaphone,
      'Others': MoreHorizontalIcon
    };
    return icons[category] || MoreHorizontalIcon;
  };

  const getCategoryColor = (category) => {
    const colors = {
      'Utility Bill': 'bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/30 dark:to-blue-800/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700',
      'Supplies': 'bg-gradient-to-r from-green-50 to-green-100 dark:from-green-900/30 dark:to-green-800/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-700',
      'Maintenance': 'bg-gradient-to-r from-purple-50 to-purple-100 dark:from-purple-900/30 dark:to-purple-800/30 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-700',
      'Travel': 'bg-gradient-to-r from-orange-50 to-orange-100 dark:from-orange-900/30 dark:to-orange-800/30 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-700',
      'Rent': 'bg-gradient-to-r from-indigo-50 to-indigo-100 dark:from-indigo-900/30 dark:to-indigo-800/30 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-700',
      'Salaries': 'bg-gradient-to-r from-red-50 to-red-100 dark:from-red-900/30 dark:to-red-800/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-700',
      'Marketing': 'bg-gradient-to-r from-pink-50 to-pink-100 dark:from-pink-900/30 dark:to-pink-800/30 text-pink-700 dark:text-pink-300 border-pink-200 dark:border-pink-700',
      'Others': 'bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-900/30 dark:to-slate-800/30 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
    };
    return colors[category] || 'bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-900/30 dark:to-slate-800/30 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
  };

  const getStatusColor = (status) => {
    return status === 'approved' ? 'badge-success' : 'badge-warning';
  };

  const handleAddExpense = async () => {
    try {
      // Enhanced validation
      if (!formData.description?.trim()) {
        setError('Description is required');
        return;
      }
      
      if (!formData.amount || parseFloat(formData.amount) <= 0) {
        setError('Please enter a valid amount greater than 0');
        return;
      }
      
      if (!formData.date) {
        setError('Date is required');
        return;
      }
      
      if (!formData.paymentMethod) {
        setError('Payment method is required');
        return;
      }
      
      if (!formData.category) {
        setError('Category is required');
        return;
      }
      
      // Enhanced payload validation
      const backendData = {
        category: formData.category,
        description: formData.description.trim(),
        amount: parseFloat(formData.amount),
        expense_date: formData.date,
        payment_method: formData.paymentMethod,
        machine_id: formData.machineId ? parseInt(formData.machineId, 10) : null
      };

      // Log payload for debugging
      console.log('Submitting expense payload:', backendData);
      
      const result = await expenseService.createExpense(backendData);
      
      // Validate response
      if (!result || !result.data) {
        throw new Error('Invalid response from server');
      }
      
      setShowAddModal(false);
      setFormData({
        category: 'Utility Bill',
        description: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        paymentMethod: 'cash',
        status: 'pending',
        machineId: ''
      });
      // Use debounced fetch to avoid rate limiting
      setTimeout(() => fetchExpensesAndStats(), 100);
    } catch (error) {
      console.error('Error adding expense:', error);
      
      // Enhanced error handling
      let errorMessage = 'Failed to add expense';
      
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
      
      setError(errorMessage);
    }
  };

  const handleEditExpense = async () => {
    try {
      // Validate required fields
      if (!formData.description?.trim()) {
        setError('Description is required');
        return;
      }
      
      // Map frontend data to backend format
      const backendData = {
        category: formData.category,
        description: formData.description.trim(),
        amount: parseFloat(formData.amount),
        expense_date: formData.date,
        payment_method: formData.paymentMethod,
        status: formData.status,
        machine_id: formData.machineId ? parseInt(formData.machineId, 10) : null
      };

      await expenseService.updateExpense(selectedExpense.id, backendData);
      setShowEditModal(false);
      setSelectedExpense(null);
      setFormData({
        category: 'Utility Bill',
        description: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        paymentMethod: 'cash',
        status: 'pending',
        machineId: ''
      });
      setError('');
      setSuccessMessage('Expense updated successfully');
      setTimeout(() => setSuccessMessage(''), 3000);
      // Use debounced fetch to avoid rate limiting
      setTimeout(() => fetchExpensesAndStats(), 100);
    } catch (error) {
      setError('Failed to update expense');
      console.error('Error:', error);
    }
  };

  const handleDeleteExpense = async () => {
    try {
      await expenseService.deleteExpense(selectedExpense.id);
      setShowDeleteModal(false);
      setSelectedExpense(null);
      // Use debounced fetch to avoid rate limiting
      setTimeout(() => fetchExpensesAndStats(), 100);
    } catch (error) {
      setError('Failed to delete expense');
      console.error('Error:', error);
    }
  };

  const handleStatusToggle = async (expense) => {
    try {
      const newStatus = expense.status === 'approved' ? 'pending' : 'approved';
      await expenseService.updateExpenseStatus(expense.id, newStatus);
      // Use debounced fetch to avoid rate limiting
      setTimeout(() => fetchExpensesAndStats(), 100);
    } catch (error) {
      setError('Failed to update expense status');
      console.error('Error:', error);
    }
  };

  const openEditModal = (expense) => {
    setSelectedExpense(expense);
    setFormData({
      category: expense.category || 'Utility Bill',
      description: expense.description || '',
      amount: expense.amount || '',
      date: expense.expense_date || new Date().toISOString().split('T')[0],
      paymentMethod: expense.payment_method || 'cash',
      status: expense.status || 'pending',
      machineId: expense.machine_id || ''
    });
    setShowEditModal(true);
  };

  const openDeleteModal = (expense) => {
    setSelectedExpense(expense);
    setShowDeleteModal(true);
  };

  const IconSelect = ({ value, onChange, options, placeholder }) => {
    const [open, setOpen] = useState(false);
    const wrapperRef = useRef(null);

    useEffect(() => {
      if (!open) return;
      const handleMouseDown = (e) => {
        if (!wrapperRef.current) return;
        if (!wrapperRef.current.contains(e.target)) {
          setOpen(false);
        }
      };
      document.addEventListener("mousedown", handleMouseDown);
      return () => document.removeEventListener("mousedown", handleMouseDown);
    }, [open]);

    const selected = options.find((o) => o.value === value);
    const SelectedIcon = selected?.Icon;
    const selectedIconClassName = selected?.iconClassName || "text-slate-700 dark:text-slate-200";

    return (
      <div ref={wrapperRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-sm text-slate-900 shadow-sm transition hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ring-1 ring-slate-200 dark:ring-slate-700 ${selected?.tone || "bg-slate-50 dark:bg-slate-800"}`}>
              {SelectedIcon ? (
                <SelectedIcon size={16} className={selectedIconClassName} />
              ) : (
                <Tag size={16} className="text-slate-500" />
              )}
            </div>
            <div className="min-w-0">
              <div className="truncate">
                {selected ? selected.label : <span className="text-slate-500 dark:text-slate-400">{placeholder}</span>}
              </div>
            </div>
          </div>
          <ChevronDown size={16} className={`flex-shrink-0 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
        </button>

        {open && (
          <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
            <div className="max-h-64 overflow-auto p-1">
              {options.map((opt) => {
                const OptIcon = opt.Icon;
                const isActive = opt.value === value;
                const optIconClassName = opt.iconClassName || "text-slate-700 dark:text-slate-200";
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm transition ${
                      isActive
                        ? "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white"
                        : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ring-1 ring-slate-200 dark:ring-slate-700 ${opt.tone || "bg-slate-50 dark:bg-slate-800"}`}>
                        {OptIcon ? (
                          <OptIcon size={16} className={optIconClassName} />
                        ) : (
                          <Tag size={16} className="text-slate-500" />
                        )}
                      </div>
                      <div className="truncate font-medium">{opt.label}</div>
                    </div>
                    {isActive && <CheckCircle size={16} className="flex-shrink-0 text-green-600 dark:text-green-400" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  if (loading && expenses.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Expenses</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-2">Track and manage business expenses</p>
        </div>
        <Button 
          variant="primary" 
          size="md" 
          className="flex items-center gap-2"
          onClick={() => setShowAddModal(true)}
        >
          <Plus size={20} />
          Add Expense
        </Button>
      </motion.div>

      {/* Summary Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        {/* Total Expenses Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.0 }}
          className="card p-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-red-100 dark:bg-red-900 rounded-lg">
                <DollarSign size={20} className="text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Total Expenses</p>
                <p className="text-xl font-bold text-slate-900 dark:text-white">
                  PKR {(stats?.totalExpenses || 0).toLocaleString()}
                </p>
              </div>
            </div>
            <div className="w-1 h-8 bg-red-600 rounded-full" />
          </div>
        </motion.div>

        {/* Approved Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card p-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                <CheckCircle size={20} className="text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Approved</p>
                <p className="text-xl font-bold text-slate-900 dark:text-white">
                  {stats?.approvedCount || 0}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  expenses approved
                </p>
              </div>
            </div>
            <div className="w-1 h-8 bg-green-600 rounded-full" />
          </div>
        </motion.div>

        {/* Pending Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card p-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-amber-100 dark:bg-amber-900 rounded-lg">
                <Clock size={20} className="text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Pending</p>
                <p className="text-xl font-bold text-slate-900 dark:text-white">
                  {stats?.pendingCount || 0}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  expenses pending
                </p>
              </div>
            </div>
            <div className="w-1 h-8 bg-amber-600 rounded-full" />
          </div>
        </motion.div>
      </motion.div>

      {/* Date Range Filter with Search */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="grid grid-cols-1 md:grid-cols-4 gap-3"
      >
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Start Date
          </label>
          <Input
            type="date"
            value={dateRange.startDate}
            onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
            placeholder="Select start date"
          />
        </div>
        
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            End Date
          </label>
          <Input
            type="date"
            value={dateRange.endDate}
            onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
            placeholder="Select end date"
          />
        </div>
        
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Search
          </label>
          <Input
            placeholder="Search expenses..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex items-end">
          <Button
            variant="secondary"
            onClick={() => {
              setDateRange({ startDate: '', endDate: '' });
              setSearchTerm('');
            }}
            className="w-full"
          >
            Clear Filters
          </Button>
        </div>
      </motion.div>

      {/* Error Message */}
      {error && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg"
        >
          {error}
        </motion.div>
      )}

      {/* Success Message */}
      {successMessage && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-300 px-4 py-3 rounded-lg"
        >
          {successMessage}
        </motion.div>
      )}

      {/* Expenses Table */}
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
                <th className="table-header text-left">Expense</th>
                <th className="table-header text-left">Category</th>
                <th className="table-header text-left">Description</th>
                <th className="table-header text-right">Amount</th>
                <th className="table-header text-left">Payment</th>
                <th className="table-header text-left">Status</th>
                <th className="table-header text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan="7" className="table-cell text-center text-slate-500 dark:text-slate-400 py-8">
                    No expenses found
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((expense, idx) => (
                  <motion.tr
                    key={expense.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: Math.min(idx * 0.01, 0.15) }}
                    className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors duration-200"
                  >
                    <td className="table-cell">
                      <p className="font-medium text-slate-900 dark:text-white">{expense.expense_number}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{new Date(expense.expense_date).toLocaleDateString('en-US', { 
                        month: '2-digit', 
                        day: '2-digit', 
                        year: 'numeric' 
                      }).replace(/\//g, '-')}</p>
                    </td>
                    <td className="table-cell">
                      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border ${getCategoryColor(expense.category)}`}>
                        {(() => {
                          const CategoryIcon = getCategoryIcon(expense.category);
                          return <CategoryIcon size={14} className="flex-shrink-0" />;
                        })()}
                        <span>{expense.category}</span>
                      </div>
                    </td>
                    <td className="table-cell text-slate-600 dark:text-slate-400">{expense.description}</td>
                    <td className="table-cell text-right font-medium text-slate-900 dark:text-white">
                      PKR {expense.amount?.toLocaleString() || 0}
                    </td>
                    <td className="table-cell">
                      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border ${getPaymentMethodColor(expense.payment_method)}`}>
                        {(() => {
                          const PaymentIcon = getPaymentMethodIcon(expense.payment_method);
                          return <PaymentIcon size={14} className="flex-shrink-0" />;
                        })()}
                        <span>{getPaymentMethodLabel(expense.payment_method)}</span>
                      </div>
                    </td>
                    <td className="table-cell">
                      <span className={`badge ${getStatusColor(expense.status)}`}>
                        {expense.status}
                      </span>
                    </td>
                    <td className="table-cell text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleStatusToggle(expense)}
                          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors duration-200"
                          title={expense.status === 'approved' ? 'Mark as pending' : 'Mark as approved'}
                        >
                          {expense.status === 'approved' ? (
                            <CheckCircle size={18} className="text-green-600 dark:text-green-400" />
                          ) : (
                            <Clock size={18} className="text-amber-600 dark:text-amber-400" />
                          )}
                        </button>
                        <button
                          onClick={() => openEditModal(expense)}
                          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors duration-200"
                          title="Edit expense"
                        >
                          <Edit2 size={18} className="text-blue-600 dark:text-blue-400" />
                        </button>
                        <button
                          onClick={() => openDeleteModal(expense)}
                          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors duration-200"
                          title="Delete expense"
                        >
                          <Trash2 size={18} className="text-red-600 dark:text-red-400" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div ref={loadMoreRef} />

        {isFetchingMore && (
          <div className="flex items-center justify-center py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
          </div>
        )}
      </motion.div>

      {/* Add Expense Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Expense"
        size="md"
      >
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Category
                </label>
                <IconSelect
                  value={formData.category}
                  onChange={(v) => setFormData({ ...formData, category: v })}
                  placeholder="Select category"
                  options={[
                    {
                      value: "Utility Bill",
                      label: "Utility Bill",
                      Icon: Zap,
                      tone: "bg-blue-50 dark:bg-blue-900/30",
                      iconClassName: "text-blue-700 dark:text-blue-300"
                    },
                    {
                      value: "Supplies",
                      label: "Supplies",
                      Icon: Package,
                      tone: "bg-green-50 dark:bg-green-900/30",
                      iconClassName: "text-green-700 dark:text-green-300"
                    },
                    {
                      value: "Maintenance",
                      label: "Maintenance",
                      Icon: Wrench,
                      tone: "bg-purple-50 dark:bg-purple-900/30",
                      iconClassName: "text-purple-700 dark:text-purple-300"
                    },
                    {
                      value: "Travel",
                      label: "Travel",
                      Icon: Plane,
                      tone: "bg-orange-50 dark:bg-orange-900/30",
                      iconClassName: "text-orange-700 dark:text-orange-300"
                    },
                    {
                      value: "Rent",
                      label: "Rent",
                      Icon: Building2,
                      tone: "bg-indigo-50 dark:bg-indigo-900/30",
                      iconClassName: "text-indigo-700 dark:text-indigo-300"
                    },
                    {
                      value: "Salaries",
                      label: "Salaries",
                      Icon: Users2,
                      tone: "bg-red-50 dark:bg-red-900/30",
                      iconClassName: "text-red-700 dark:text-red-300"
                    },
                    {
                      value: "Marketing",
                      label: "Marketing",
                      Icon: Megaphone,
                      tone: "bg-pink-50 dark:bg-pink-900/30",
                      iconClassName: "text-pink-700 dark:text-pink-300"
                    },
                    {
                      value: "Others",
                      label: "Others",
                      Icon: MoreHorizontalIcon,
                      tone: "bg-slate-50 dark:bg-slate-800",
                      iconClassName: "text-slate-700 dark:text-slate-200"
                    }
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Amount (PKR)
                </label>
                <Input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  placeholder="0.00"
                  className=""
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Description
              </label>
              <div className="relative">
                <FileText className="absolute left-3 top-3 text-slate-400" size={16} />
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter expense description"
                  rows={3}
                  className="w-full resize-none rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 shadow-sm transition focus:border-transparent focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Date
                </label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className=""
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Payment Method
                </label>
                <IconSelect
                  value={formData.paymentMethod || "cash"}
                  onChange={(v) => setFormData({ ...formData, paymentMethod: v })}
                  placeholder="Select payment method"
                  options={[
                    {
                      value: "cash",
                      label: "Cash",
                      Icon: Banknote,
                      tone: "bg-green-50 dark:bg-green-900/30",
                      iconClassName: "text-green-700 dark:text-green-300"
                    },
                    {
                      value: "check",
                      label: "Check",
                      Icon: FileCheck,
                      tone: "bg-blue-50 dark:bg-blue-900/30",
                      iconClassName: "text-blue-700 dark:text-blue-300"
                    },
                    {
                      value: "bank_transfer",
                      label: "Bank Transfer",
                      Icon: ArrowUpDown,
                      tone: "bg-purple-50 dark:bg-purple-900/30",
                      iconClassName: "text-purple-700 dark:text-purple-300"
                    },
                    {
                      value: "credit_card",
                      label: "Credit Card",
                      Icon: CreditCard,
                      tone: "bg-orange-50 dark:bg-orange-900/30",
                      iconClassName: "text-orange-700 dark:text-orange-300"
                    },
                    {
                      value: "other",
                      label: "Other",
                      Icon: Wallet,
                      tone: "bg-slate-50 dark:bg-slate-800",
                      iconClassName: "text-slate-700 dark:text-slate-200"
                    }
                  ]}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Status
                </label>
                <IconSelect
                  value={formData.status}
                  onChange={(v) => setFormData({ ...formData, status: v })}
                  placeholder="Select status"
                  options={[
                    {
                      value: "pending",
                      label: "Pending",
                      Icon: Clock,
                      tone: "bg-amber-50 dark:bg-amber-900/30",
                      iconClassName: "text-amber-700 dark:text-amber-300"
                    },
                    {
                      value: "approved",
                      label: "Approved",
                      Icon: CheckCircle,
                      tone: "bg-green-50 dark:bg-green-900/30",
                      iconClassName: "text-green-700 dark:text-green-300"
                    }
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Machine (optional)
                </label>
                <select
                  value={formData.machineId}
                  onChange={(e) => setFormData({ ...formData, machineId: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-sm text-slate-900 shadow-sm transition focus:border-transparent focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="">None</option>
                  {machines.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
                {machines.length === 0 && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">No machines available</p>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 dark:border-slate-700 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={() => setShowAddModal(false)}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleAddExpense}
              className="w-full sm:w-auto"
            >
              <Plus size={16} className="mr-2" />
              Add Expense
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Expense Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Expense"
        size="md"
      >
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Category
                </label>
                <IconSelect
                  value={formData.category}
                  onChange={(v) => setFormData({ ...formData, category: v })}
                  placeholder="Select category"
                  options={[
                    {
                      value: "Utility Bill",
                      label: "Utility Bill",
                      Icon: Zap,
                      tone: "bg-blue-50 dark:bg-blue-900/30",
                      iconClassName: "text-blue-700 dark:text-blue-300"
                    },
                    {
                      value: "Supplies",
                      label: "Supplies",
                      Icon: Package,
                      tone: "bg-green-50 dark:bg-green-900/30",
                      iconClassName: "text-green-700 dark:text-green-300"
                    },
                    {
                      value: "Maintenance",
                      label: "Maintenance",
                      Icon: Wrench,
                      tone: "bg-purple-50 dark:bg-purple-900/30",
                      iconClassName: "text-purple-700 dark:text-purple-300"
                    },
                    {
                      value: "Travel",
                      label: "Travel",
                      Icon: Plane,
                      tone: "bg-orange-50 dark:bg-orange-900/30",
                      iconClassName: "text-orange-700 dark:text-orange-300"
                    },
                    {
                      value: "Rent",
                      label: "Rent",
                      Icon: Building2,
                      tone: "bg-indigo-50 dark:bg-indigo-900/30",
                      iconClassName: "text-indigo-700 dark:text-indigo-300"
                    },
                    {
                      value: "Salaries",
                      label: "Salaries",
                      Icon: Users2,
                      tone: "bg-red-50 dark:bg-red-900/30",
                      iconClassName: "text-red-700 dark:text-red-300"
                    },
                    {
                      value: "Marketing",
                      label: "Marketing",
                      Icon: Megaphone,
                      tone: "bg-pink-50 dark:bg-pink-900/30",
                      iconClassName: "text-pink-700 dark:text-pink-300"
                    },
                    {
                      value: "Others",
                      label: "Others",
                      Icon: MoreHorizontalIcon,
                      tone: "bg-slate-50 dark:bg-slate-800",
                      iconClassName: "text-slate-700 dark:text-slate-200"
                    }
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Amount (PKR)
                </label>
                <Input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  placeholder="0.00"
                  className=""
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Description
              </label>
              <div className="relative">
                <FileText className="absolute left-3 top-3 text-slate-400" size={16} />
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter expense description"
                  rows={3}
                  className="w-full resize-none rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 shadow-sm transition focus:border-transparent focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Date
                </label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className=""
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Payment Method
                </label>
                <IconSelect
                  value={formData.paymentMethod || "cash"}
                  onChange={(v) => setFormData({ ...formData, paymentMethod: v })}
                  placeholder="Select payment method"
                  options={[
                    {
                      value: "cash",
                      label: "Cash",
                      Icon: Banknote,
                      tone: "bg-green-50 dark:bg-green-900/30",
                      iconClassName: "text-green-700 dark:text-green-300"
                    },
                    {
                      value: "check",
                      label: "Check",
                      Icon: FileCheck,
                      tone: "bg-blue-50 dark:bg-blue-900/30",
                      iconClassName: "text-blue-700 dark:text-blue-300"
                    },
                    {
                      value: "bank_transfer",
                      label: "Bank Transfer",
                      Icon: ArrowUpDown,
                      tone: "bg-purple-50 dark:bg-purple-900/30",
                      iconClassName: "text-purple-700 dark:text-purple-300"
                    },
                    {
                      value: "credit_card",
                      label: "Credit Card",
                      Icon: CreditCard,
                      tone: "bg-orange-50 dark:bg-orange-900/30",
                      iconClassName: "text-orange-700 dark:text-orange-300"
                    },
                    {
                      value: "other",
                      label: "Other",
                      Icon: Wallet,
                      tone: "bg-slate-50 dark:bg-slate-800",
                      iconClassName: "text-slate-700 dark:text-slate-200"
                    }
                  ]}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Status
                </label>
                <IconSelect
                  value={formData.status}
                  onChange={(v) => setFormData({ ...formData, status: v })}
                  placeholder="Select status"
                  options={[
                    {
                      value: "pending",
                      label: "Pending",
                      Icon: Clock,
                      tone: "bg-amber-50 dark:bg-amber-900/30",
                      iconClassName: "text-amber-700 dark:text-amber-300"
                    },
                    {
                      value: "approved",
                      label: "Approved",
                      Icon: CheckCircle,
                      tone: "bg-green-50 dark:bg-green-900/30",
                      iconClassName: "text-green-700 dark:text-green-300"
                    }
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Machine (optional)
                </label>
                <select
                  value={formData.machineId}
                  onChange={(e) => setFormData({ ...formData, machineId: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-sm text-slate-900 shadow-sm transition focus:border-transparent focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="">None</option>
                  {machines.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
                {machines.length === 0 && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">No machines available</p>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 dark:border-slate-700 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={() => setShowEditModal(false)}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleEditExpense}
              className="w-full sm:w-auto"
            >
              <Edit2 size={16} className="mr-2" />
              Update Expense
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Expense Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete Expense"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-slate-600 dark:text-slate-400">
            Are you sure you want to delete expense <strong>{selectedExpense?.expense_number}</strong>? This action cannot be undone.
          </p>
          
          <div className="flex justify-end gap-3 pt-4">
            <Button
              variant="secondary"
              onClick={() => setShowDeleteModal(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleDeleteExpense}
            >
              Delete Expense
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Expenses;
