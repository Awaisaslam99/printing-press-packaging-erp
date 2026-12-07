import { ExpenseService } from '../services/expense.service.js';
import { handleError } from '../utils/errors.js';
import logger from '../config/logger.js';

let expenseService = null;

function getExpenseService() {
  if (!expenseService) {
    expenseService = new ExpenseService();
  }
  return expenseService;
}

export async function createExpense(req, res) {
  try {
    // Validate request structure
    if (!req || !req.user || !req.user.userId) {
      logger.error('Invalid request structure in createExpense');
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    if (!req.validatedData) {
      logger.error('No validated data in createExpense request');
      return res.status(400).json({
        success: false,
        message: 'Invalid expense data provided'
      });
    }

    const data = req.validatedData;
    const userId = req.user.userId;
    
    // Log expense attempt for debugging
    logger.info('Creating expense attempt:', {
      category: data.category,
      amount: data.amount,
      user_id: userId
    });

    const expense = await getExpenseService().createExpense(data, userId);

    // Validate response
    if (!expense) {
      throw new Error('Failed to create expense - no response from service');
    }

    return res.status(201).json({
      success: true,
      message: 'Expense created successfully',
      data: expense
    });
  } catch (error) {
    // Enhanced error logging
    logger.error('Expense creation failed:', {
      error: error.message,
      stack: error.stack,
      userId: req.user?.userId,
      data: req.validatedData
    });
    
    return handleError(error, res);
  }
}

export async function getExpense(req, res) {
  try {
    const { id } = req.params;
    const expense = await getExpenseService().getExpense(parseInt(id, 10));

    return res.status(200).json({
      success: true,
      message: 'Expense retrieved successfully',
      data: expense
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getAllExpenses(req, res) {
  try {
    const { limit = 100, offset = 0, startDate, endDate } = req.query;
    const parsedLimit = parseInt(limit, 10);
    const parsedOffset = parseInt(offset, 10);
    const options = {
      limit: Number.isFinite(parsedLimit) ? parsedLimit : 100,
      offset: Number.isFinite(parsedOffset) ? parsedOffset : 0
    };
    
    // Add date range filters if provided
    if (startDate) {
      options.startDate = startDate;
    }
    if (endDate) {
      options.endDate = endDate;
    }

    const [expenses, totalCount] = await Promise.all([
      getExpenseService().getAllExpenses(options),
      getExpenseService().getExpensesCount(options)
    ]);

    res.set('X-Total-Count', String(totalCount));

    return res.status(200).json({
      success: true,
      message: 'Expenses retrieved successfully',
      data: expenses,
      pagination: { limit, offset }
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getExpensesByCategory(req, res) {
  try {
    const { category } = req.params;
    const { limit = 100, offset = 0 } = req.query;
    const expenses = await getExpenseService().getExpensesByCategory(category, {
      limit: parseInt(limit, 10),
      offset: parseInt(offset, 10)
    });

    return res.status(200).json({
      success: true,
      message: 'Expenses retrieved successfully',
      data: expenses,
      pagination: { limit, offset }
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getExpensesByStatus(req, res) {
  try {
    const { status } = req.params;
    const { limit = 100, offset = 0 } = req.query;
    const expenses = await getExpenseService().getExpensesByStatus(status, {
      limit: parseInt(limit, 10),
      offset: parseInt(offset, 10)
    });

    return res.status(200).json({
      success: true,
      message: 'Expenses retrieved successfully',
      data: expenses,
      pagination: { limit, offset }
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getPendingExpenses(req, res) {
  try {
    const { limit = 100, offset = 0 } = req.query;
    const expenses = await getExpenseService().getPendingExpenses({
      limit: parseInt(limit, 10),
      offset: parseInt(offset, 10)
    });

    return res.status(200).json({
      success: true,
      message: 'Pending expenses retrieved successfully',
      data: expenses,
      pagination: { limit, offset }
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function updateExpense(req, res) {
  try {
    const { id } = req.params;
    const data = req.validatedData;
    const expense = await getExpenseService().updateExpense(parseInt(id, 10), data);

    return res.status(200).json({
      success: true,
      message: 'Expense updated successfully',
      data: expense
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function deleteExpense(req, res) {
  try {
    const { id } = req.params;
    await getExpenseService().deleteExpense(parseInt(id, 10));

    return res.status(200).json({
      success: true,
      message: 'Expense deleted successfully'
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function approveExpense(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    await getExpenseService().approveExpense(parseInt(id, 10), userId);

    return res.status(200).json({
      success: true,
      message: 'Expense approved successfully'
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function rejectExpense(req, res) {
  try {
    const { id } = req.params;
    await getExpenseService().rejectExpense(parseInt(id, 10));

    return res.status(200).json({
      success: true,
      message: 'Expense rejected successfully'
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getExpenseStats(req, res) {
  try {
    const stats = await getExpenseService().getExpenseStats();

    return res.status(200).json({
      success: true,
      message: 'Expense stats retrieved successfully',
      data: stats
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function updateExpenseStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const expense = await getExpenseService().updateExpenseStatus(parseInt(id, 10), status);

    return res.status(200).json({
      success: true,
      message: 'Expense status updated successfully',
      data: expense
    });
  } catch (error) {
    return handleError(error, res);
  }
}
