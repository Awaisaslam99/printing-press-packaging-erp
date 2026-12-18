import { useState } from 'react';
import { motion } from 'framer-motion';
import { Cog, Users, ListChecks, Scissors, Briefcase, Package, ShoppingCart, Wallet, BookOpen } from 'lucide-react';
import EntityManager from '../components/EntityManager';
import VendorLedgerView from '../components/VendorLedgerView';
import {
  machineService,
  operatorService,
  operationService,
  dieService,
  partnerService,
  materialService
} from '../services/productionService';
import { materialPurchaseService, vendorPaymentService } from '../services/inventoryService';

const loadPartnerOptions = async () => {
  const res = await partnerService.getAll({ limit: 500 });
  return (res.data || []).map((p) => ({ value: p.id, label: p.name }));
};

// New purchases should default to active vendors only - an inactive vendor's
// past purchases stay visible (unaffected), this only keeps them out of the
// selector when creating a new one.
const loadActivePartnerOptions = async () => {
  const res = await partnerService.getAll({ limit: 500 });
  return (res.data || [])
    .filter((p) => p.status !== 'inactive')
    .map((p) => ({ value: p.id, label: p.name }));
};

const loadMaterialOptions = async () => {
  const res = await materialService.getAll({ limit: 500 });
  return (res.data || []).map((m) => ({ value: m.id, label: `${m.name} (${m.material_code})` }));
};

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' }
];

const TABS = [
  {
    key: 'machines',
    label: 'Machines',
    icon: Cog,
    service: machineService,
    columns: [
      { key: 'name', label: 'Name' },
      { key: 'machine_type', label: 'Type' },
      { key: 'status', label: 'Status' }
    ],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'machine_type', label: 'Type', type: 'text', placeholder: 'e.g., Offset Printer' },
      { name: 'status', label: 'Status', type: 'select', options: [...STATUS_OPTIONS, { value: 'under_maintenance', label: 'Under Maintenance' }], default: 'active' },
      { name: 'notes', label: 'Notes', type: 'textarea' }
    ]
  },
  {
    key: 'operators',
    label: 'Operators',
    icon: Users,
    service: operatorService,
    columns: [
      { key: 'name', label: 'Name' },
      { key: 'phone', label: 'Phone' },
      { key: 'status', label: 'Status' }
    ],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true, restrict: 'name' },
      { name: 'phone', label: 'Phone', type: 'text', restrict: 'phone' },
      { name: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS, default: 'active' },
      { name: 'notes', label: 'Notes', type: 'textarea' }
    ]
  },
  {
    key: 'operations',
    label: 'Operations',
    icon: ListChecks,
    service: operationService,
    columns: [
      { key: 'name', label: 'Name' },
      { key: 'sort_order', label: 'Order' },
      { key: 'requires_die', label: 'Requires Die', render: (i) => (i.requires_die ? 'Yes' : 'No') },
      { key: 'cost_rate', label: 'Cost Rate' },
      { key: 'is_active', label: 'Active', render: (i) => (i.is_active ? 'Yes' : 'No') }
    ],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true, restrict: 'name' },
      { name: 'sort_order', label: 'Sort Order', type: 'number', integer: true, default: 0 },
      { name: 'cost_rate', label: 'Cost Rate (PKR per unit processed)', type: 'number', default: 0 },
      { name: 'requires_die', label: 'Requires a die', type: 'checkbox' },
      { name: 'is_active', label: 'Active', type: 'checkbox', default: true }
    ]
  },
  {
    key: 'dies',
    label: 'Dies',
    icon: Scissors,
    service: dieService,
    columns: [
      { key: 'die_number', label: 'Die Number' },
      { key: 'die_type', label: 'Type' },
      { key: 'status', label: 'Status' }
    ],
    fields: [
      { name: 'die_number', label: 'Die Number', type: 'text', required: true },
      { name: 'die_type', label: 'Type', type: 'text', required: true },
      { name: 'status', label: 'Status', type: 'select', options: [{ value: 'active', label: 'Active' }, { value: 'retired', label: 'Retired' }], default: 'active' },
      { name: 'notes', label: 'Notes', type: 'textarea' }
    ]
  },
  {
    key: 'partners',
    label: 'Partners',
    icon: Briefcase,
    service: partnerService,
    columns: [
      { key: 'name', label: 'Name' },
      { key: 'partner_type', label: 'Type' },
      { key: 'phone', label: 'Phone' },
      { key: 'opening_balance', label: 'Opening Balance', render: (i) => `PKR ${Number(i.opening_balance || 0).toLocaleString()}` },
      { key: 'status', label: 'Status' }
    ],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      {
        name: 'partner_type', label: 'Type', type: 'select', default: 'material_vendor',
        options: [
          { value: 'material_vendor', label: 'Material Vendor' },
          { value: 'outsourcing', label: 'Outsourcing Partner' },
          { value: 'both', label: 'Both' }
        ]
      },
      { name: 'phone', label: 'Phone', type: 'text', restrict: 'phone' },
      { name: 'address', label: 'Address', type: 'textarea' },
      { name: 'opening_balance', label: 'Opening Balance', type: 'number', default: 0 },
      { name: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS, default: 'active' },
      { name: 'notes', label: 'Notes', type: 'textarea' }
    ]
  },
  {
    key: 'materials',
    label: 'Materials',
    icon: Package,
    service: materialService,
    columns: [
      { key: 'name', label: 'Name' },
      { key: 'category', label: 'Category' },
      { key: 'gsm', label: 'GSM' },
      { key: 'size', label: 'Size' },
      { key: 'unit', label: 'Unit' },
      { key: 'current_stock', label: 'Stock' },
      { key: 'reorder_level', label: 'Reorder Level' },
      { key: 'status', label: 'Status' }
    ],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      {
        name: 'category', label: 'Category', type: 'select', default: 'paper',
        options: [
          { value: 'paper', label: 'Paper' },
          { value: 'sticker', label: 'Sticker' },
          { value: 'ink', label: 'Ink' },
          { value: 'lamination', label: 'Lamination' },
          { value: 'other', label: 'Other' }
        ]
      },
      { name: 'gsm', label: 'GSM', type: 'text' },
      { name: 'size', label: 'Size', type: 'text' },
      { name: 'unit', label: 'Unit', type: 'text', default: 'pcs' },
      { name: 'reorder_level', label: 'Reorder Level', type: 'number', default: 0 },
      { name: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS, default: 'active' },
      { name: 'notes', label: 'Notes', type: 'textarea' }
    ]
  },
  {
    key: 'material-purchases',
    label: 'Material Purchases',
    icon: ShoppingCart,
    service: materialPurchaseService,
    columns: [
      { key: 'purchase_number', label: 'Purchase #' },
      { key: 'partner_name', label: 'Vendor' },
      { key: 'material_name', label: 'Material' },
      { key: 'quantity', label: 'Qty' },
      { key: 'rate', label: 'Rate' },
      { key: 'remaining_quantity', label: 'Remaining' },
      { key: 'purchase_date', label: 'Date', render: (i) => new Date(i.purchase_date).toLocaleDateString() }
    ],
    fields: [
      { name: 'partner_id', label: 'Vendor', type: 'asyncSelect', required: true, numeric: true, placeholder: 'Select vendor', optionsLoader: loadActivePartnerOptions },
      { name: 'material_id', label: 'Material', type: 'asyncSelect', required: true, numeric: true, placeholder: 'Select material', optionsLoader: loadMaterialOptions },
      { name: 'quantity', label: 'Quantity', type: 'number', required: true },
      { name: 'rate', label: 'Rate (per unit)', type: 'number', default: 0 },
      { name: 'purchase_date', label: 'Purchase Date', type: 'date', default: new Date().toISOString().split('T')[0] },
      { name: 'gsm', label: 'GSM (optional)', type: 'text' },
      { name: 'size', label: 'Size (optional)', type: 'text' },
      { name: 'notes', label: 'Notes', type: 'textarea' }
    ]
  },
  {
    key: 'vendor-payments',
    label: 'Vendor Payments',
    icon: Wallet,
    service: vendorPaymentService,
    columns: [
      { key: 'payment_number', label: 'Payment #' },
      { key: 'partner_name', label: 'Vendor' },
      { key: 'amount', label: 'Amount' },
      { key: 'payment_method', label: 'Method' },
      { key: 'payment_date', label: 'Date', render: (i) => new Date(i.payment_date).toLocaleDateString() }
    ],
    fields: [
      { name: 'partner_id', label: 'Vendor', type: 'asyncSelect', required: true, numeric: true, placeholder: 'Select vendor', optionsLoader: loadPartnerOptions },
      { name: 'amount', label: 'Amount', type: 'number', required: true },
      { name: 'payment_date', label: 'Payment Date', type: 'date', default: new Date().toISOString().split('T')[0] },
      {
        name: 'payment_method', label: 'Method', type: 'select', default: 'cash',
        options: [
          { value: 'cash', label: 'Cash' },
          { value: 'bank_transfer', label: 'Bank Transfer' },
          { value: 'check', label: 'Check' },
          { value: 'credit_card', label: 'Credit Card' },
          { value: 'online', label: 'Online' },
          { value: 'other', label: 'Other' }
        ]
      },
      { name: 'reference_number', label: 'Reference # (optional)', type: 'text' },
      { name: 'notes', label: 'Notes', type: 'textarea' }
    ]
  },
  {
    key: 'vendor-ledger',
    label: 'Vendor Ledger',
    icon: BookOpen,
    custom: true
  }
];

const ProductionSetup = () => {
  const [activeTab, setActiveTab] = useState(TABS[0].key);
  const active = TABS.find((t) => t.key === activeTab);

  return (
    <div className="space-y-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Production Setup</h1>
        <p className="text-slate-600 dark:text-slate-400 mt-2">
          Manage machines, operators, operations, dies, partners and materials used across jobs
        </p>
      </motion.div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.key === activeTab;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {active.custom ? (
        <VendorLedgerView key={active.key} />
      ) : (
        <EntityManager
          key={active.key}
          title={active.label}
          service={active.service}
          fields={active.fields}
          columns={active.columns}
        />
      )}
    </div>
  );
};

export default ProductionSetup;
