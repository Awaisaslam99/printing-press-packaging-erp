import { MaterialService } from '../services/material.service.js';
import { handleError } from '../utils/errors.js';
import logger from '../config/logger.js';

let materialService = null;

function getMaterialService() {
  if (!materialService) {
    materialService = new MaterialService();
  }
  return materialService;
}

export function createMaterial(req, res) {
  return (async () => {
    try {
      const material = await getMaterialService().createMaterial(req.validatedData || req.body);
      return res.status(201).json({ success: true, message: 'Material created successfully', data: material });
    } catch (error) {
      logger.error('Failed to create material:', error);
      return handleError(error, res);
    }
  })();
}

export function getMaterial(req, res) {
  return (async () => {
    try {
      const material = await getMaterialService().getMaterial(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Material retrieved successfully', data: material });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getAllMaterials(req, res) {
  return (async () => {
    try {
      const { limit = 100, offset = 0 } = req.query;
      const materials = await getMaterialService().getAllMaterials({ limit: parseInt(limit, 10), offset: parseInt(offset, 10) });
      return res.status(200).json({ success: true, message: 'Materials retrieved successfully', data: materials });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getMaterialsByCategory(req, res) {
  return (async () => {
    try {
      const { category } = req.params;
      const materials = await getMaterialService().getMaterialsByCategory(category);
      return res.status(200).json({ success: true, message: 'Materials retrieved successfully', data: materials });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function getLowStockMaterials(req, res) {
  return (async () => {
    try {
      const materials = await getMaterialService().getLowStockMaterials();
      return res.status(200).json({ success: true, message: 'Low-stock materials retrieved successfully', data: materials });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function updateMaterial(req, res) {
  return (async () => {
    try {
      const material = await getMaterialService().updateMaterial(parseInt(req.params.id, 10), req.validatedData || req.body);
      return res.status(200).json({ success: true, message: 'Material updated successfully', data: material });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}

export function deleteMaterial(req, res) {
  return (async () => {
    try {
      await getMaterialService().deleteMaterial(parseInt(req.params.id, 10));
      return res.status(200).json({ success: true, message: 'Material deleted successfully' });
    } catch (error) {
      return handleError(error, res);
    }
  })();
}
