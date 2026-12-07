import { useState } from 'react';
import { motion } from 'framer-motion';
import { Cog, Users, ListChecks, Scissors, Briefcase, Package } from 'lucide-react';
import EntityManager from '../components/EntityManager';
import {
  machineService,
  operatorService,
  operationService,
  dieService,
  partnerService,
  materialService
} from '../services/productionService';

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
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'phone', label: 'Phone', type: 'text' },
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
      { key: 'is_active', label: 'Active', render: (i) => (i.is_active ? 'Yes' : 'No') }
    ],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'sort_order', label: 'Sort Order', type: 'number', default: 0 },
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
      { name: 'die_type', label: 'Type', type: 'text' },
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
      { name: 'phone', label: 'Phone', type: 'text' },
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
      { key: 'current_stock', label: 'Stock' }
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

      <EntityManager
        key={active.key}
        title={active.label}
        service={active.service}
        fields={active.fields}
        columns={active.columns}
      />
    </div>
  );
};

export default ProductionSetup;
