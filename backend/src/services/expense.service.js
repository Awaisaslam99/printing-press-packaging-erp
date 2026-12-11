import { ExpenseRepository } from '../repositories/expense.repository.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import logger from '../config/logger.js';

export class ExpenseService {
  constructor() {
    this.expenseRepository = new ExpenseRepository();
  }

  async createExpense(data, userId) {
    try {
      // Enhanced input validation
      if (!data || typeof data !== 'object') {
        throw new ValidationError('Invalid expense data');
      }

      if (!data.category || !data.description || !data.amount || !data.expense_date || !data.payment_method) {
        throw new ValidationError('Missing required expense fields');
      }

      if (Number(data.amount) <= 0) {
        throw new ValidationError('Expense amount must be greater than 0');
      }

      // Check database connection
      if (!this.expenseRepository || !this.expenseRepository.db) {
        throw new Error('Database connection not available');
      }

      let expenseNumber = await this.generateExpenseNumber();

      let expense;
      try {
        expense = await this.expenseRepository.create({
          expense_number: expenseNumber,
          category: data.category,
          description: data.description,
          amount: Number(data.amount),
          expense_date: data.expense_date,
          payment_method: data.payment_method,
          machine_id: data.machine_id || null,
          status: 'pending',
          approved: 0,
          created_by: userId
        });
      } catch (error) {
        logger.error('Error creating expense record:', error);

        // If the generated number collided (e.g. after reset), retry once.
        if (String(error?.message || '').includes('UNIQUE') && String(error?.message || '').includes('expenses.expense_number')) {
          try {
            expenseNumber = await this.generateExpenseNumber();
            expense = await this.expenseRepository.create({
              expense_number: expenseNumber,
              category: data.category,
              description: data.description,
              amount: Number(data.amount),
              expense_date: data.expense_date,
              payment_method: data.payment_method,
              machine_id: data.machine_id || null,
              status: 'pending',
              approved: 0,
              created_by: userId
            });
          } catch (retryError) {
            logger.error('Retry failed for expense creation:', retryError);
            throw new Error('Failed to create expense after retry');
          }
        } else {
          throw error;
        }
      }

      logger.info(`Expense created: ${expenseNumber}`);
      
      // Handle case where create might return null or undefined
      if (!expense) {
        logger.warn('Expense creation returned null, attempting to retrieve by expense number');
        try {
          // Try to retrieve the expense by number
          const retrievedExpense = await this.expenseRepository.findByNumber(expenseNumber);
          if (retrievedExpense) {
            return this.formatExpense(retrievedExpense);
          }
        } catch (retrieveError) {
          logger.error('Failed to retrieve created expense:', retrieveError);
        }
        
        // Fallback: create a basic expense object with the data we have
        const fallbackExpense = {
          id: null, // We don't have the ID yet
          expense_number: expenseNumber,
          category: data.category,
          description: data.description,
          amount: Number(data.amount),
          expense_date: data.expense_date,
          payment_method: data.payment_method,
          status: 'pending',
          approved: 0,
          created_by: userId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        return this.formatExpense(fallbackExpense);
      }
      
      return this.formatExpense(expense);
    } catch (error) {
      logger.error('Failed to create expense:', {
        error: error.message,
        stack: error.stack,
        data: data,
        userId: userId
      });
      throw error;
    }
  }

  async getExpense(expenseId) {
    try {
      const expense = await this.expenseRepository.findById(expenseId);
      if (!expense) {
        throw new NotFoundError('Expense');
      }

      return this.formatExpense(expense);
    } catch (error) {
      logger.error('Failed to get expense:', error);
      throw error;
    }
  }

  async getAllExpenses(options = {}) {
    try {
      // Default sorting by created_at in descending order (newest first), then by expense_date
      const sortedOptions = {
        ...options,
        orderBy: 'created_at',
        orderDir: 'DESC'
      };
      
      // Add date range filtering if provided
      if (options.startDate || options.endDate) {
        const dateConditions = [];
        const dateParams = [];
        
        if (options.startDate) {
          dateConditions.push('expense_date >= ?');
          dateParams.push(options.startDate);
        }
        if (options.endDate) {
          dateConditions.push('expense_date <= ?');
          dateParams.push(options.endDate);
        }
        
        if (dateConditions.length > 0) {
          // Store the date conditions and params separately
          sortedOptions.dateConditions = dateConditions.join(' AND ');
          sortedOptions.dateParams = dateParams;
        }
      }
      
      const expenses = await this.expenseRepository.findAll(sortedOptions);
      const expensesArray = Array.isArray(expenses) ? expenses : [];
      return expensesArray.map(e => this.formatExpense(e));
    } catch (error) {
      logger.error('Failed to get expenses:', error);
      throw error;
    }
  }

  async getExpensesCount(options = {}) {
    try {
      const row = await this.expenseRepository.countAll({
        startDate: options.startDate,
        endDate: options.endDate
      });
      return Number(row?.count || 0);
    } catch (error) {
      logger.error('Failed to count expenses:', error);
      throw error;
    }
  }

  async getExpensesByCategory(category, options = {}) {
    try {
      const expenses = await this.expenseRepository.findByCategory(category, options);
      const expensesArray = Array.isArray(expenses) ? expenses : [];
      return expensesArray.map(e => this.formatExpense(e));
    } catch (error) {
      logger.error('Failed to get expenses by category:', error);
      throw error;
    }
  }

  async getExpensesByStatus(status, options = {}) {
    try {
      const expenses = await this.expenseRepository.findByStatus(status, options);
      const expensesArray = Array.isArray(expenses) ? expenses : [];
      return expensesArray.map(e => this.formatExpense(e));
    } catch (error) {
      logger.error('Failed to get expenses by status:', error);
      throw error;
    }
  }

  async getPendingExpenses(options = {}) {
    try {
      const expenses = await this.expenseRepository.findPending(options);
      const expensesArray = Array.isArray(expenses) ? expenses : [];
      return expensesArray.map(e => this.formatExpense(e));
    } catch (error) {
      logger.error('Failed to get pending expenses:', error);
      throw error;
    }
  }

  async updateExpense(expenseId, data) {
    try {
      const expense = await this.expenseRepository.findById(expenseId);
      if (!expense) {
        throw new NotFoundError('Expense');
      }

      if (expense.status !== 'pending') {
        throw new ValidationError('Can only edit pending expenses');
      }

      const updated = await this.expenseRepository.update(expenseId, data);
      logger.info(`Expense updated: ${expenseId}`);
      return this.formatExpense(updated);
    } catch (error) {
      logger.error('Failed to update expense:', error);
      throw error;
    }
  }

  async deleteExpense(expenseId) {
    try {
      const expense = await this.expenseRepository.findById(expenseId);
      if (!expense) {
        throw new NotFoundError('Expense');
      }

      await this.expenseRepository.delete(expenseId);
      logger.info(`Expense deleted: ${expenseId}`);
      return true;
    } catch (error) {
      logger.error('Failed to delete expense:', error);
      throw error;
    }
  }

  async getExpenseStats() {
    try {
      const row = await this.expenseRepository.getStats();

      return {
        totalExpenses: Number(row?.totalExpenses || 0),
        approvedCount: Number(row?.approvedCount || 0),
        pendingCount: Number(row?.pendingCount || 0),
        totalCount: Number(row?.totalCount || 0)
      };
    } catch (error) {
      logger.error('Failed to get expense stats:', error);
      throw error;
    }
  }

  async updateExpenseStatus(expenseId, status) {
    try {
      const expense = await this.expenseRepository.findById(expenseId);
      if (!expense) {
        throw new NotFoundError('Expense');
      }

      const updated = await this.expenseRepository.updateStatus(expenseId, status);
      logger.info(`Expense status updated: ${expenseId} to ${status}`);
      return this.formatExpense(updated);
    } catch (error) {
      logger.error('Failed to update expense status:', error);
      throw error;
    }
  }

  async approveExpense(expenseId, userId) {
    try {
      const expense = await this.expenseRepository.findById(expenseId);
      if (!expense) {
        throw new NotFoundError('Expense');
      }

      await this.expenseRepository.approve(expenseId, userId);
      logger.info(`Expense approved: ${expenseId}`);
      return true;
    } catch (error) {
      logger.error('Failed to approve expense:', error);
      throw error;
    }
  }

  async rejectExpense(expenseId) {
    try {
      const expense = await this.expenseRepository.findById(expenseId);
      if (!expense) {
        throw new NotFoundError('Expense');
      }

      await this.expenseRepository.reject(expenseId);
      logger.info(`Expense rejected: ${expenseId}`);
      return true;
    } catch (error) {
      logger.error('Failed to reject expense:', error);
      throw error;
    }
  }

  async generateExpenseNumber() {
    try {
      const today = new Date();
      const month = (today.getMonth() + 1).toString().padStart(2, '0');
      const date = today.getDate().toString().padStart(2, '0');
      const datePrefix = `EXP-${month}-${date}`;

      // No deleted_at filter: expense_number is UNIQUE across all rows,
      // deleted ones included, so a deleted expense's number must still
      // count toward the next number or the new INSERT collides with it.
      const stmt = this.expenseRepository.db.prepare(`
        SELECT MAX(CAST(SUBSTR(expense_number, LENGTH(?) + 2) AS INTEGER)) as max_num
        FROM expenses
        WHERE expense_number LIKE ?
      `);
      const row = await stmt.get(datePrefix, `${datePrefix}-%`);
      const maxNum = Number(row?.max_num || 0);
      const nextNumber = maxNum + 1;
      const paddedNumber = nextNumber.toString().padStart(2, '0');
      return `${datePrefix}-${paddedNumber}`;
    } catch (error) {
      logger.error('Error generating expense number:', error);
      const timestamp = Date.now();
      return `EXP-${timestamp}`;
    }
  }

  formatExpense(expense) {
    return {
      id: expense.id,
      expense_number: expense.expense_number,
      category: expense.category,
      description: expense.description,
      amount: parseFloat(expense.amount || 0),
      expense_date: expense.expense_date,
      payment_method: expense.payment_method,
      machine_id: expense.machine_id || null,
      status: expense.status || 'pending',
      approved: Boolean(expense.approved),
      approved_by: expense.approved_by,
      approved_at: expense.approved_at,
      created_by: expense.created_by,
      created_at: expense.created_at,
      updated_at: expense.updated_at
    };
  }

}

export default ExpenseService;
