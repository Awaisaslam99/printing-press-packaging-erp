import Joi from 'joi';

export const authSchemas = {
  register: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    first_name: Joi.string().max(100).required(),
    last_name: Joi.string().max(100).required(),
    phone: Joi.string().max(20).optional()
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),

  refreshToken: Joi.object({
    refreshToken: Joi.string().required()
  })
};

export const customerSchemas = {
  create: Joi.object({
    customer_type: Joi.string().valid('business', 'walk-through').required(),
    // Common fields for both customer types
    name: Joi.string().max(255).required(),
    mobile: Joi.string().max(20).required(),
    // Business Customer specific fields
    business_name: Joi.string().max(255).when('customer_type', {
      is: 'business',
      then: Joi.required(),
      otherwise: Joi.forbidden()
    }),
    cnic: Joi.string().max(20).when('customer_type', {
      is: 'business',
      then: Joi.required(),
      otherwise: Joi.forbidden()
    }),
    address: Joi.string().when('customer_type', {
      is: 'business',
      then: Joi.required(),
      otherwise: Joi.forbidden()
    }),
    // Common optional fields
    status: Joi.string().valid('active', 'inactive', 'blocked').optional()
  }),

  update: Joi.object({
    customer_type: Joi.string().valid('business', 'walk-through').optional(),
    business_name: Joi.string().max(255).optional(),
    name: Joi.string().max(255).optional(),
    mobile: Joi.string().max(20).optional(),
    cnic: Joi.string().max(20).optional(),
    email: Joi.string().email().optional(),
    phone: Joi.string().max(20).optional(),
    address: Joi.string().optional(),
    status: Joi.string().valid('active', 'inactive', 'blocked').optional()
  })
};

export const invoiceSchemas = {
  create: Joi.object({
    invoice_type: Joi.string().valid('business', 'walk-through', 'temporary').required(),
    customer_id: Joi.number().integer().when('invoice_type', {
      is: 'business',
      then: Joi.required(),
      otherwise: Joi.optional()
    }),
    name: Joi.string().max(255).when('invoice_type', {
      is: Joi.string().valid('walk-through', 'temporary'),
      then: Joi.required(),
      otherwise: Joi.optional()
    }),
    customer_mobile: Joi.string().max(20).when('invoice_type', {
      is: Joi.string().valid('walk-through', 'temporary'),
      then: Joi.required(),
      otherwise: Joi.optional()
    }),
    invoice_date: Joi.date().required(),
    due_date: Joi.date().required(),
    job_id: Joi.number().integer().allow(null).optional(),
    discount_amount: Joi.number().min(0).default(0),
    tax_amount: Joi.number().min(0).default(0),
    status: Joi.string().valid('Unpaid', 'Partial', 'Paid').default('Unpaid'),
    notes: Joi.string().allow('').optional().allow(''),
    // BRD §4/design note: advance balance use against an invoice must be an
    // explicit user action, never an automatic/hidden deduction.
    applyAdvanceBalance: Joi.boolean().optional(),
    items: Joi.array().items(
      Joi.object({
        description: Joi.string().required(),
        quantity: Joi.number().positive().required(),
        unit_price: Joi.number().min(0).required()
      })
    ).min(1).required()
  }),

  update: Joi.object({
    invoice_type: Joi.string().valid('business', 'walk-through', 'temporary').optional(),
    customer_id: Joi.number().integer().optional(),
    invoice_date: Joi.date().optional(),
    due_date: Joi.date().optional(),
    po_number: Joi.string().max(50).optional(),
    description: Joi.string().optional(),
    subtotal: Joi.number().min(0).optional(),
    tax_amount: Joi.number().min(0).optional(),
    discount_amount: Joi.number().min(0).optional(),
    shipping_cost: Joi.number().min(0).optional(),
    total_amount: Joi.number().min(0).optional(),
    notes: Joi.string().allow('').optional().allow(''),
    status: Joi.string().valid('draft', 'sent', 'viewed', 'paid', 'overdue', 'cancelled', 'Unpaid', 'Partial', 'Paid').optional()
  })
};

export const paymentSchemas = {
  create: Joi.object({
    invoice_id: Joi.number().integer().allow(null).optional(),
    customer_id: Joi.number().integer().required(),
    amount: Joi.number().positive().required(),
    payment_date: Joi.date().required(),
    payment_method: Joi.string().valid('cash', 'check', 'bank_transfer', 'credit_card', 'online', 'other').required(),
    reference_number: Joi.string().max(100).allow('').optional(),
    notes: Joi.string().allow('').optional()
  }),

  update: Joi.object({
    amount: Joi.number().positive().optional(),
    payment_date: Joi.date().optional(),
    payment_method: Joi.string().valid('cash', 'check', 'bank_transfer', 'credit_card', 'online', 'other').optional(),
    reference_number: Joi.string().max(100).allow('').optional(),
    notes: Joi.string().allow('').optional(),
    status: Joi.string().valid('pending', 'completed', 'failed', 'cancelled').optional()
  })
};

export const machineSchemas = {
  create: Joi.object({
    name: Joi.string().max(255).required(),
    machine_type: Joi.string().max(100).allow('', null).optional(),
    status: Joi.string().valid('active', 'inactive', 'under_maintenance').optional(),
    notes: Joi.string().allow('', null).optional()
  }),

  update: Joi.object({
    name: Joi.string().max(255).optional(),
    machine_type: Joi.string().max(100).allow('', null).optional(),
    status: Joi.string().valid('active', 'inactive', 'under_maintenance').optional(),
    notes: Joi.string().allow('', null).optional()
  })
};

export const operatorSchemas = {
  create: Joi.object({
    name: Joi.string().max(255).required(),
    phone: Joi.string().max(20).allow('', null).optional(),
    status: Joi.string().valid('active', 'inactive').optional(),
    notes: Joi.string().allow('', null).optional()
  }),

  update: Joi.object({
    name: Joi.string().max(255).optional(),
    phone: Joi.string().max(20).allow('', null).optional(),
    status: Joi.string().valid('active', 'inactive').optional(),
    notes: Joi.string().allow('', null).optional()
  })
};

export const operationSchemas = {
  create: Joi.object({
    name: Joi.string().max(100).required(),
    requires_die: Joi.boolean().optional(),
    sort_order: Joi.number().integer().optional(),
    is_active: Joi.boolean().optional(),
    cost_rate: Joi.number().min(0).optional()
  }),

  update: Joi.object({
    name: Joi.string().max(100).optional(),
    requires_die: Joi.boolean().optional(),
    sort_order: Joi.number().integer().optional(),
    is_active: Joi.boolean().optional(),
    cost_rate: Joi.number().min(0).optional()
  })
};

export const dieSchemas = {
  create: Joi.object({
    die_number: Joi.string().max(100).required(),
    die_type: Joi.string().max(100).required(),
    status: Joi.string().valid('active', 'retired').optional(),
    notes: Joi.string().allow('', null).optional()
  }),

  update: Joi.object({
    die_number: Joi.string().max(100).optional(),
    die_type: Joi.string().max(100).allow('', null).optional(),
    status: Joi.string().valid('active', 'retired').optional(),
    notes: Joi.string().allow('', null).optional()
  })
};

export const partnerSchemas = {
  create: Joi.object({
    name: Joi.string().max(255).required(),
    partner_type: Joi.string().valid('material_vendor', 'outsourcing', 'both').optional(),
    phone: Joi.string().max(20).allow('', null).optional(),
    address: Joi.string().allow('', null).optional(),
    opening_balance: Joi.number().optional(),
    status: Joi.string().valid('active', 'inactive').optional(),
    notes: Joi.string().allow('', null).optional()
  }),

  update: Joi.object({
    name: Joi.string().max(255).optional(),
    partner_type: Joi.string().valid('material_vendor', 'outsourcing', 'both').optional(),
    phone: Joi.string().max(20).allow('', null).optional(),
    address: Joi.string().allow('', null).optional(),
    opening_balance: Joi.number().optional(),
    status: Joi.string().valid('active', 'inactive').optional(),
    notes: Joi.string().allow('', null).optional()
  })
};

export const materialSchemas = {
  create: Joi.object({
    name: Joi.string().max(255).required(),
    category: Joi.string().valid('paper', 'sticker', 'ink', 'lamination', 'other').required(),
    gsm: Joi.string().max(20).allow('', null).optional(),
    size: Joi.string().max(50).allow('', null).optional(),
    unit: Joi.string().max(20).optional(),
    reorder_level: Joi.number().min(0).optional(),
    current_stock: Joi.number().min(0).optional(),
    status: Joi.string().valid('active', 'inactive').optional(),
    notes: Joi.string().allow('', null).optional()
  }),

  update: Joi.object({
    name: Joi.string().max(255).optional(),
    category: Joi.string().valid('paper', 'sticker', 'ink', 'lamination', 'other').optional(),
    gsm: Joi.string().max(20).allow('', null).optional(),
    size: Joi.string().max(50).allow('', null).optional(),
    unit: Joi.string().max(20).optional(),
    reorder_level: Joi.number().min(0).optional(),
    status: Joi.string().valid('active', 'inactive').optional(),
    notes: Joi.string().allow('', null).optional()
  })
};

export const jobSchemas = {
  create: Joi.object({
    customer_id: Joi.number().integer().required(),
    title: Joi.string().max(255).required(),
    description: Joi.string().allow('', null).optional(),
    quantity: Joi.number().min(0).allow(null).optional(),
    specifications: Joi.string().allow('', null).optional(),
    status: Joi.string().valid('pending', 'in_progress', 'done', 'on_hold', 'cancelled', 'invoiced').optional(),
    job_date: Joi.date().optional(),
    due_date: Joi.date().allow(null).optional(),
    notes: Joi.string().allow('', null).optional(),
    operation_ids: Joi.array().items(Joi.number().integer()).optional()
  }),

  update: Joi.object({
    customer_id: Joi.number().integer().optional(),
    title: Joi.string().max(255).optional(),
    description: Joi.string().allow('', null).optional(),
    quantity: Joi.number().min(0).allow(null).optional(),
    specifications: Joi.string().allow('', null).optional(),
    invoice_id: Joi.number().integer().allow(null).optional(),
    status: Joi.string().valid('pending', 'in_progress', 'done', 'on_hold', 'cancelled', 'invoiced').optional(),
    job_date: Joi.date().optional(),
    due_date: Joi.date().allow(null).optional(),
    notes: Joi.string().allow('', null).optional(),
    operation_ids: Joi.array().items(Joi.number().integer()).optional()
  })
};

export const jobOperationSchemas = {
  create: Joi.object({
    operation_id: Joi.number().integer().required(),
    operator_id: Joi.number().integer().allow(null).optional(),
    machine_id: Joi.number().integer().allow(null).optional(),
    die_id: Joi.number().integer().allow(null).optional(),
    operation_date: Joi.date().optional(),
    quantity_processed: Joi.number().min(0).optional(),
    rejected_quantity: Joi.number().min(0).optional(),
    wastage_quantity: Joi.number().min(0).optional(),
    status: Joi.string().valid('pending', 'in_progress', 'done', 'on_hold').optional(),
    notes: Joi.string().allow('', null).optional()
  }),

  update: Joi.object({
    operator_id: Joi.number().integer().allow(null).optional(),
    machine_id: Joi.number().integer().allow(null).optional(),
    die_id: Joi.number().integer().allow(null).optional(),
    operation_date: Joi.date().optional(),
    quantity_processed: Joi.number().min(0).optional(),
    rejected_quantity: Joi.number().min(0).optional(),
    wastage_quantity: Joi.number().min(0).optional(),
    status: Joi.string().valid('pending', 'in_progress', 'done', 'on_hold').optional(),
    notes: Joi.string().allow('', null).optional()
  })
};

export const materialPurchaseSchemas = {
  create: Joi.object({
    partner_id: Joi.number().integer().required(),
    material_id: Joi.number().integer().required(),
    job_id: Joi.number().integer().allow(null).optional(),
    gsm: Joi.string().max(20).allow('', null).optional(),
    size: Joi.string().max(50).allow('', null).optional(),
    quantity: Joi.number().positive().required(),
    rate: Joi.number().min(0).optional(),
    purchase_date: Joi.date().required(),
    notes: Joi.string().allow('', null).optional(),
    allowInactivePartner: Joi.boolean().optional()
  }),

  update: Joi.object({
    job_id: Joi.number().integer().allow(null).optional(),
    gsm: Joi.string().max(20).allow('', null).optional(),
    size: Joi.string().max(50).allow('', null).optional(),
    notes: Joi.string().allow('', null).optional()
  })
};

export const materialConsumptionSchemas = {
  // Item 34: job, material, date and quantity used are required - everything
  // else (batch, returned/wastage, notes) stays optional.
  create: Joi.object({
    job_id: Joi.number().integer().required(),
    material_id: Joi.number().integer().required(),
    purchase_id: Joi.number().integer().allow(null).optional(),
    // Item 35: optionally link to one of the job's own assigned operations -
    // validated server-side against job_required_operations, not any
    // operation at all.
    operation_id: Joi.number().integer().allow(null).optional(),
    quantity_used: Joi.number().positive().required(),
    quantity_returned: Joi.number().min(0).optional(),
    quantity_wastage: Joi.number().min(0).optional(),
    consumption_date: Joi.date().required(),
    notes: Joi.string().allow('', null).optional(),
    // Authorised override to log usage past available batch/material stock -
    // same confirmed-checkbox pattern as allowInactivePartner above.
    allowStockShortage: Joi.boolean().optional()
  })
};

export const outsourcedTransactionSchemas = {
  // Item 33: job, partner, transaction date, a work/material description,
  // the quantity or sent/returned details, and charges are all essential -
  // everything else (GSM, notes, actual consumption/wastage) stays optional.
  create: Joi.object({
    partner_id: Joi.number().integer().required(),
    job_id: Joi.number().integer().required(),
    material_ownership: Joi.string().valid('our_stock', 'partner_stock').optional(),
    material_id: Joi.number().integer().allow(null).optional(),
    paper_type: Joi.string().max(100).required(),
    gsm: Joi.string().max(20).allow('', null).optional(),
    quantity_supplied: Joi.number().min(0).optional(),
    sheets_sent: Joi.number().min(0).optional(),
    sheets_returned: Joi.number().min(0).optional(),
    actual_consumption: Joi.number().min(0).optional(),
    wastage: Joi.number().min(0).optional(),
    processing_charges: Joi.number().min(0).required(),
    date_sent: Joi.date().required(),
    date_received: Joi.date().allow(null).optional(),
    status: Joi.string().valid('sent', 'received', 'completed').optional(),
    notes: Joi.string().allow('', null).optional()
  }).or('quantity_supplied', 'sheets_sent'),

  update: Joi.object({
    material_ownership: Joi.string().valid('our_stock', 'partner_stock').optional(),
    paper_type: Joi.string().max(100).allow('', null).optional(),
    gsm: Joi.string().max(20).allow('', null).optional(),
    quantity_supplied: Joi.number().min(0).optional(),
    sheets_sent: Joi.number().min(0).optional(),
    sheets_returned: Joi.number().min(0).optional(),
    actual_consumption: Joi.number().min(0).optional(),
    wastage: Joi.number().min(0).optional(),
    processing_charges: Joi.number().min(0).optional(),
    date_received: Joi.date().allow(null).optional(),
    status: Joi.string().valid('sent', 'received', 'completed').optional(),
    notes: Joi.string().allow('', null).optional()
  })
};

export const vendorPaymentSchemas = {
  create: Joi.object({
    partner_id: Joi.number().integer().required(),
    amount: Joi.number().positive().required(),
    payment_date: Joi.date().required(),
    payment_method: Joi.string().valid('cash', 'check', 'bank_transfer', 'credit_card', 'online', 'other').required(),
    reference_number: Joi.string().max(100).allow('', null).optional(),
    notes: Joi.string().allow('', null).optional(),
    // Item 32: optionally settle a specific outsourced-work charge, so that
    // record can show its own payment history/balance.
    outsourced_transaction_id: Joi.number().integer().allow(null).optional()
  }),

  update: Joi.object({
    payment_method: Joi.string().valid('cash', 'check', 'bank_transfer', 'credit_card', 'online', 'other').optional(),
    reference_number: Joi.string().max(100).allow('', null).optional(),
    notes: Joi.string().allow('', null).optional()
  })
};

export const expenseSchemas = {
  create: Joi.object({
    category: Joi.string().required(),
    description: Joi.string().required(),
    amount: Joi.number().positive().required(),
    expense_date: Joi.date().required(),
    payment_method: Joi.string().valid('cash', 'check', 'bank_transfer', 'credit_card', 'other').required(),
    machine_id: Joi.number().integer().allow(null).optional()
  }),

  update: Joi.object({
    category: Joi.string().optional(),
    description: Joi.string().optional(),
    amount: Joi.number().positive().optional(),
    expense_date: Joi.date().optional(),
    payment_method: Joi.string().valid('cash', 'check', 'bank_transfer', 'credit_card', 'other').optional(),
    status: Joi.string().valid('pending', 'approved', 'rejected', 'reimbursed').optional(),
    machine_id: Joi.number().integer().allow(null).optional()
  })
};

export const ledgerEntrySchemas = {
  create: Joi.object({
    customer_id: Joi.number().integer().required(),
    entry_type: Joi.string().valid('debit', 'credit').required(),
    amount: Joi.number().positive().required(),
    description: Joi.string().required(),
    entry_date: Joi.date().required()
  })
};
