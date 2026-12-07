import { CustomerService } from '../services/customer.service.js';
import { handleError } from '../utils/errors.js';

let customerService = null;

function getCustomerService() {
  if (!customerService) {
    customerService = new CustomerService();
  }
  return customerService;
}

export async function createCustomer(req, res) {
  try {
    const data = req.validatedData;
    const customer = await getCustomerService().createCustomer(data);

    return res.status(201).json({
      success: true,
      message: 'Customer created successfully',
      data: customer
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getCustomer(req, res) {
  try {
    const { id } = req.params;
    const customer = await getCustomerService().getCustomer(parseInt(id, 10));

    return res.status(200).json({
      success: true,
      message: 'Customer retrieved successfully',
      data: customer
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getAllCustomers(req, res) {
  try {
    const { limit = 20, offset = 0, search = '' } = req.query;
    const parsedLimit = parseInt(limit, 10);
    const parsedOffset = parseInt(offset, 10);
    const searchTerm = search.trim();

    const customers = await getCustomerService().getAllCustomers({
      limit: parsedLimit,
      offset: parsedOffset,
      search: searchTerm
    });

    const totalCount = await getCustomerService().countCustomers({ search: searchTerm });

    return res.status(200).json({
      success: true,
      message: 'Customers retrieved successfully',
      data: customers,
      pagination: {
        limit: parsedLimit,
        offset: parsedOffset,
        total: totalCount
      }
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getActiveCustomers(req, res) {
  try {
    const { limit = 100, offset = 0 } = req.query;
    const customers = await getCustomerService().getActiveCustomers({
      limit: parseInt(limit, 10),
      offset: parseInt(offset, 10)
    });

    return res.status(200).json({
      success: true,
      message: 'Active customers retrieved successfully',
      data: customers,
      pagination: { limit, offset }
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function updateCustomer(req, res) {
  try {
    const { id } = req.params;
    const data = req.validatedData;
    const customer = await getCustomerService().updateCustomer(parseInt(id, 10), data);

    return res.status(200).json({
      success: true,
      message: 'Customer updated successfully',
      data: customer
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function deleteCustomer(req, res) {
  try {
    const { id } = req.params;
    const { deleteWithInvoices } = req.query;

    if (deleteWithInvoices === 'true') {
      await getCustomerService().deleteCustomerWithInvoices(parseInt(id, 10));
    } else {
      await getCustomerService().deleteCustomer(parseInt(id, 10));
    }

    return res.status(200).json({
      success: true,
      message: 'Customer deleted successfully'
    });
  } catch (error) {
    return handleError(error, res);
  }
}

export async function getCustomerInvoices(req, res) {
  try {
    const { id } = req.params;
    const { limit = 100, offset = 0 } = req.query;
    const invoices = await getCustomerService().getCustomerInvoices(parseInt(id, 10), {
      limit: parseInt(limit, 10),
      offset: parseInt(offset, 10)
    });

    return res.status(200).json({
      success: true,
      message: 'Customer invoices retrieved successfully',
      data: invoices,
      pagination: { limit, offset }
    });
  } catch (error) {
    return handleError(error, res);
  }
}
