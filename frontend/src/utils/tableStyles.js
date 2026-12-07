// Professional table styling and formatting utilities for Reports

// Currency formatting utility
export const formatCurrency = (amount, currency = 'USD', locale = 'en-US') => {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return '$0.00';
  }
  
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};

// Date formatting utility
export const formatDate = (dateString, options = {}) => {
  if (!dateString) return 'N/A';
  
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    
    const defaultOptions = {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    };
    
    const formatOptions = { ...defaultOptions, ...options };
    return new Intl.DateTimeFormat('en-US', formatOptions).format(date);
  } catch (error) {
    return dateString;
  }
};

// Date range formatting
export const formatDateRange = (startDate, endDate) => {
  if (!startDate && !endDate) return 'All dates';
  if (startDate && !endDate) return `From ${formatDate(startDate)}`;
  if (!startDate && endDate) return `Until ${formatDate(endDate)}`;
  return `${formatDate(startDate)} - ${formatDate(endDate)}`;
};

// Get currency color based on value
export const getCurrencyColor = (value, positiveColor = 'text-green-600', negativeColor = 'text-red-600', neutralColor = 'text-slate-600') => {
  if (!value || value === 0) return neutralColor;
  return value > 0 ? positiveColor : negativeColor;
};

// Get currency background color
export const getCurrencyBgColor = (value, positiveBg = 'bg-green-50', negativeBg = 'bg-red-50', neutralBg = 'bg-slate-50') => {
  if (!value || value === 0) return neutralBg;
  return value > 0 ? positiveBg : negativeBg;
};

// Table styling classes
export const tableStyles = {
  // Main table container
  container: 'overflow-x-auto bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm',
  
  // Table element
  table: 'w-full min-w-full divide-y divide-slate-200 dark:divide-slate-700',
  
  // Sticky header
  stickyHeader: 'sticky top-0 z-10 bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700',
  
  // Header cells
  headerCell: 'px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap',
  headerCellRight: 'px-4 py-3 text-right text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap',
  headerCellCenter: 'px-4 py-3 text-center text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap',
  
  // Row styling with zebra striping
  row: 'hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors',
  rowEven: 'bg-white dark:bg-slate-800',
  rowOdd: 'bg-slate-50/50 dark:bg-slate-700/30',
  
  // Data cells
  cell: 'px-4 py-3 whitespace-nowrap text-sm text-slate-900 dark:text-slate-100',
  cellRight: 'px-4 py-3 whitespace-nowrap text-sm text-right text-slate-900 dark:text-slate-100',
  cellCenter: 'px-4 py-3 whitespace-nowrap text-sm text-center text-slate-900 dark:text-slate-100',
  cellWrap: 'px-4 py-3 text-sm text-slate-900 dark:text-slate-100',
  
  // Currency cells
  currencyCell: 'px-4 py-3 whitespace-nowrap text-sm text-right font-medium',
  positiveCurrency: 'text-green-600 dark:text-green-400',
  negativeCurrency: 'text-red-600 dark:text-red-400',
  neutralCurrency: 'text-slate-600 dark:text-slate-400',
  
  // Status badges
  statusBadge: 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
  statusPaid: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  statusPartial: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
  statusUnpaid: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
  
  // Footer/totals row
  footerRow: 'bg-slate-50 dark:bg-slate-800 border-t-2 border-slate-200 dark:border-slate-700 font-semibold',
  footerCell: 'px-4 py-3 text-sm text-slate-900 dark:text-slate-100',
  footerCellRight: 'px-4 py-3 text-sm text-right font-semibold text-slate-900 dark:text-slate-100',
  
  // Loading state
  loadingContainer: 'flex items-center justify-center p-12',
  loadingSpinner: 'w-8 h-8 animate-spin text-blue-600',
  loadingText: 'ml-2 text-slate-600 dark:text-slate-400',
  
  // Empty state
  emptyContainer: 'text-center py-12',
  emptyIcon: 'w-12 h-12 text-slate-400 mx-auto mb-4',
  emptyTitle: 'text-lg font-medium text-slate-900 dark:text-slate-100 mb-2',
  emptyDescription: 'text-slate-600 dark:text-slate-400'
};

// Responsive breakpoints for table
export const responsiveBreakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px'
};

// Column width utilities
export const columnWidths = {
  xs: 'w-16',   // 64px
  sm: 'w-24',   // 96px
  md: 'w-32',   // 128px
  lg: 'w-48',   // 192px
  xl: 'w-64',   // 256px
  '2xl': 'w-80', // 320px
  full: 'w-full',
  auto: 'w-auto'
};

// Custom table component styles
export const getTableClasses = (options = {}) => {
  const {
    stickyHeader = true,
    zebraStriping = true,
    compact = false,
    bordered = true,
    hover = true
  } = options;
  
  const classes = [tableStyles.table];
  
  if (bordered) {
    classes.push('divide-y divide-slate-200 dark:divide-slate-700');
  }
  
  return classes.join(' ');
};

// Row classes with zebra striping
export const getRowClasses = (index, options = {}) => {
  const { zebraStriping = true, hover = true } = options;
  const classes = [];
  
  if (zebraStriping) {
    classes.push(index % 2 === 0 ? tableStyles.rowEven : tableStyles.rowOdd);
  }
  
  if (hover) {
    classes.push(tableStyles.row);
  }
  
  return classes.join(' ');
};

// Cell classes based on alignment and type
export const getCellClasses = (alignment = 'left', type = 'text') => {
  const baseClass = type === 'currency' ? tableStyles.currencyCell : tableStyles.cell;
  
  switch (alignment) {
    case 'right':
      return baseClass.replace('text-left', 'text-right').replace('whitespace-nowrap', 'whitespace-nowrap text-right');
    case 'center':
      return baseClass.replace('text-left', 'text-center').replace('whitespace-nowrap', 'whitespace-nowrap text-center');
    default:
      return baseClass;
  }
};

// Status badge classes
export const getStatusBadgeClasses = (status) => {
  const baseClass = tableStyles.statusBadge;
  
  switch (status?.toLowerCase()) {
    case 'paid':
      return `${baseClass} ${tableStyles.statusPaid}`;
    case 'partial':
      return `${baseClass} ${tableStyles.statusPartial}`;
    case 'unpaid':
      return `${baseClass} ${tableStyles.statusUnpaid}`;
    default:
      return `${baseClass} ${tableStyles.statusUnpaid}`;
  }
};

// Currency formatting with color
export const formatCurrencyWithColor = (amount, options = {}) => {
  const { showColor = true, showSign = false } = options;
  const formatted = formatCurrency(amount);
  const colorClass = showColor ? getCurrencyColor(amount) : '';
  
  return {
    value: formatted,
    className: colorClass,
    rawValue: amount || 0
  };
};

// Table configuration for different report types
export const tableConfigs = {
  customerLedger: {
    columns: [
      { key: 'name', label: 'Customer Name', align: 'left', width: columnWidths.lg },
      { key: 'total_invoiced', label: 'Total Invoiced', align: 'right', type: 'currency', width: columnWidths.md },
      { key: 'payments_received', label: 'Payments Received', align: 'right', type: 'currency', width: columnWidths.md },
      { key: 'pending_payments', label: 'Pending Payments', align: 'right', type: 'currency', width: columnWidths.md },
      { key: 'balance', label: 'Balance', align: 'right', type: 'currency', width: columnWidths.md }
    ],
    stickyHeader: true,
    zebraStriping: true,
    showTotals: true
  },
  
  invoiceSummary: {
    columns: [
      { key: 'invoice_number', label: 'Invoice #', align: 'left', width: columnWidths.sm },
      { key: 'customer_name', label: 'Customer', align: 'left', width: columnWidths.lg },
      { key: 'invoice_date', label: 'Date', align: 'left', type: 'date', width: columnWidths.md },
      { key: 'total_amount', label: 'Total Amount', align: 'right', type: 'currency', width: columnWidths.md },
      { key: 'paid_amount', label: 'Paid Amount', align: 'right', type: 'currency', width: columnWidths.md },
      { key: 'remaining_balance', label: 'Remaining', align: 'right', type: 'currency', width: columnWidths.md },
      { key: 'calculated_status', label: 'Status', align: 'center', type: 'status', width: columnWidths.sm }
    ],
    stickyHeader: true,
    zebraStriping: true,
    showTotals: true
  },
  
  payments: {
    columns: [
      { key: 'payment_date', label: 'Payment Date', align: 'left', type: 'date', width: columnWidths.md },
      { key: 'customer', label: 'Customer', align: 'left', width: columnWidths.lg },
      { key: 'invoice_reference', label: 'Invoice Ref', align: 'left', width: columnWidths.sm },
      { key: 'payment_method', label: 'Payment Method', align: 'left', width: columnWidths.md },
      { key: 'amount_received', label: 'Amount Received', align: 'right', type: 'currency', width: columnWidths.md }
    ],
    stickyHeader: true,
    zebraStriping: true,
    showTotals: true
  },
  
  expenses: {
    columns: [
      { key: 'category', label: 'Category', align: 'left', width: columnWidths.md },
      { key: 'description', label: 'Description', align: 'left', width: columnWidths.xl },
      { key: 'date', label: 'Date', align: 'left', type: 'date', width: columnWidths.md },
      { key: 'payment_mode', label: 'Payment Mode', align: 'left', width: columnWidths.md },
      { key: 'amount', label: 'Amount', align: 'right', type: 'currency', width: columnWidths.md }
    ],
    stickyHeader: true,
    zebraStriping: true,
    showTotals: true
  },
  
  summary: {
    columns: [
      { key: 'period', label: 'Period', align: 'left', width: columnWidths.md },
      { key: 'sales', label: 'Sales', align: 'right', type: 'currency', width: columnWidths.md },
      { key: 'payments', label: 'Payments', align: 'right', type: 'currency', width: columnWidths.md },
      { key: 'expenses', label: 'Expenses', align: 'right', type: 'currency', width: columnWidths.md },
      { key: 'net', label: 'Net', align: 'right', type: 'currency', width: columnWidths.md }
    ],
    stickyHeader: true,
    zebraStriping: true,
    showTotals: true
  }
};

// Utility function to render cell content based on type
export const renderCellContent = (value, type, options = {}) => {
  switch (type) {
    case 'currency':
      return formatCurrencyWithColor(value, options);
    case 'date':
      return {
        value: formatDate(value, options),
        className: '',
        rawValue: value
      };
    case 'status':
      return {
        value: value || 'N/A',
        className: getStatusBadgeClasses(value),
        rawValue: value
      };
    default:
      return {
        value: value || 'N/A',
        className: '',
        rawValue: value
      };
  }
};

export default {
  formatCurrency,
  formatDate,
  formatDateRange,
  getCurrencyColor,
  getCurrencyBgColor,
  tableStyles,
  responsiveBreakpoints,
  columnWidths,
  getTableClasses,
  getRowClasses,
  getCellClasses,
  getStatusBadgeClasses,
  formatCurrencyWithColor,
  tableConfigs,
  renderCellContent
};
