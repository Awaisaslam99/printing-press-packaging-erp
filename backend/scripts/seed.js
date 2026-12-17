import { createRequire } from 'module';
const require = createRequire(import.meta.url);
import { getDatabase, initializeDatabase, closeDatabase } from '../src/config/database.js';
import { hashPassword } from '../src/utils/password.js';
import logger from '../src/config/logger.js';

function runAsync(db, sql, params) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

async function seedDatabase() {
  try {
    logger.info('Starting database seeding...');

    // Initialize database if not already done
    try {
      await initializeDatabase();
    } catch (err) {
      // Database might already be initialized, try to get it
      logger.info('Database already initialized');
    }
    
    const db = getDatabase();

    const adminPassword = await hashPassword('Admin@123');
    const managerPassword = await hashPassword('Manager@123');
    const accountantPassword = await hashPassword('Accountant@123');

    await runAsync(db, `
      INSERT OR IGNORE INTO users (email, password_hash, first_name, last_name, phone, role, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, ['admin@printingpress.com', adminPassword, 'Admin', 'User', '+1-555-0001', 'admin', 'active']);

    await runAsync(db, `
      INSERT OR IGNORE INTO users (email, password_hash, first_name, last_name, phone, role, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, ['manager@printingpress.com', managerPassword, 'Manager', 'User', '+1-555-0002', 'manager', 'active']);

    await runAsync(db, `
      INSERT OR IGNORE INTO users (email, password_hash, first_name, last_name, phone, role, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, ['accountant@printingpress.com', accountantPassword, 'Accountant', 'User', '+1-555-0003', 'accountant', 'active']);

    const customers = [
      { code: 'CUST001', name: 'ABC Printing Solutions', email: 'contact@abcprinting.com', phone: '+1-555-1001', city: 'New York', country: 'USA', credit_limit: 50000 },
      { code: 'CUST002', name: 'XYZ Marketing Agency', email: 'info@xyzmarketing.com', phone: '+1-555-1002', city: 'Los Angeles', country: 'USA', credit_limit: 75000 },
      { code: 'CUST003', name: 'Tech Startup Inc', email: 'sales@techstartup.com', phone: '+1-555-1003', city: 'San Francisco', country: 'USA', credit_limit: 100000 },
      { code: 'CUST004', name: 'Global Enterprises Ltd', email: 'procurement@globalent.com', phone: '+1-555-1004', city: 'Chicago', country: 'USA', credit_limit: 150000 },
      { code: 'CUST005', name: 'Local Business Co', email: 'owner@localbiz.com', phone: '+1-555-1005', city: 'Boston', country: 'USA', credit_limit: 25000 }
    ];

    for (const customer of customers) {
      await runAsync(db, `
        INSERT OR IGNORE INTO customers (customer_code, name, email, phone, billing_city, billing_country, credit_limit, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [customer.code, customer.name, customer.email, customer.phone, customer.city, customer.country, customer.credit_limit, 'active']);
    }

    const expenseCategories = [
      { name: 'Supplies', color: '#10b981' },
      { name: 'Utilities', color: '#3b82f6' },
      { name: 'Maintenance', color: '#f59e0b' },
      { name: 'Salaries', color: '#06b6d4' },
      { name: 'Rent', color: '#ef4444' },
      { name: 'Insurance', color: '#8b5cf6' },
      { name: 'Marketing', color: '#ec4899' },
      { name: 'Travel', color: '#f97316' },
      { name: 'Professional Services', color: '#6366f1' },
      { name: 'Equipment', color: '#84cc16' },
      { name: 'Other', color: '#64748b' }
    ];

    for (const category of expenseCategories) {
      await runAsync(db, `
        INSERT OR IGNORE INTO expense_categories (name, is_active, color)
        VALUES (?, ?, ?)
      `, [category.name, 1, category.color]);
    }

    const settings = {
      company_name: 'Printing Press Solutions',
      company_email: 'info@printingpress.com',
      company_phone: '+1-555-0000',
      address: '123 Business Street',
      city: 'New York',
      state: 'NY',
      postal_code: '10001',
      country: 'USA',
      tax_id: 'EIN123456789',
      currency_code: 'USD',
      timezone: 'America/New_York',
      invoice_prefix: 'INV',
      payment_prefix: 'PAY',
      expense_prefix: 'EXP',
      next_invoice_number: 1001,
      next_payment_number: 1001,
      next_expense_number: 1001,
      default_tax_rate: 8.5
    };

    await runAsync(db, `
      INSERT OR IGNORE INTO company_settings (
        company_name, company_email, company_phone, address, city, state, postal_code, country,
        tax_id, currency_code, timezone, invoice_prefix, payment_prefix, expense_prefix,
        next_invoice_number, next_payment_number, next_expense_number, default_tax_rate
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      settings.company_name, settings.company_email, settings.company_phone, settings.address,
      settings.city, settings.state, settings.postal_code, settings.country, settings.tax_id,
      settings.currency_code, settings.timezone, settings.invoice_prefix, settings.payment_prefix,
      settings.expense_prefix, settings.next_invoice_number, settings.next_payment_number,
      settings.next_expense_number, settings.default_tax_rate
    ]);

    logger.info('Database seeding completed successfully');
    console.log('\n✓ Database seeded with initial data');
    console.log('✓ Admin user: admin@printingpress.com / Admin@123');
    console.log('✓ Manager user: manager@printingpress.com / Manager@123');
    console.log('✓ Accountant user: accountant@printingpress.com / Accountant@123');
    console.log('✓ 5 sample customers created');
    console.log('✓ 11 expense categories created\n');

    await closeDatabase();
    process.exit(0);
  } catch (error) {
    logger.error('Database seeding failed:', error);
    console.error('\n✗ Seeding failed:', error.message);
    await closeDatabase();
    process.exit(1);
  }
}

seedDatabase();
