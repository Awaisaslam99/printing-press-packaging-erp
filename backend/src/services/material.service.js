import { MaterialRepository } from '../repositories/material.repository.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import logger from '../config/logger.js';

export class MaterialService {
  constructor() {
    this.materialRepository = new MaterialRepository();
  }

  async createMaterial(data) {
    if (!data || !data.name || !data.category) {
      throw new ValidationError('Material name and category are required');
    }

    const materialCode = await this.materialRepository.getNextMaterialCode();

    const material = await this.materialRepository.create({
      material_code: materialCode,
      name: data.name,
      category: data.category,
      gsm: data.gsm || null,
      size: data.size || null,
      unit: data.unit || 'sheet',
      reorder_level: Number(data.reorder_level || 0),
      current_stock: Number(data.current_stock || 0),
      status: data.status || 'active',
      notes: data.notes || null
    });

    logger.info(`Material created: ${material.name} (${material.material_code})`);
    return material;
  }

  async getMaterial(materialId) {
    const material = await this.materialRepository.findById(materialId);
    if (!material) {
      throw new NotFoundError('Material');
    }
    return material;
  }

  async getAllMaterials(options = {}) {
    return this.materialRepository.findAll(options);
  }

  async getMaterialsByCategory(category, options = {}) {
    return this.materialRepository.findByCategory(category, options);
  }

  async getLowStockMaterials() {
    return this.materialRepository.findLowStock();
  }

  async updateMaterial(materialId, data) {
    const material = await this.materialRepository.findById(materialId);
    if (!material) {
      throw new NotFoundError('Material');
    }

    const updateData = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.category !== undefined) updateData.category = data.category;
    if (data.gsm !== undefined) updateData.gsm = data.gsm;
    if (data.size !== undefined) updateData.size = data.size;
    if (data.unit !== undefined) updateData.unit = data.unit;
    if (data.reorder_level !== undefined) updateData.reorder_level = Number(data.reorder_level);
    if (data.status !== undefined) updateData.status = data.status;
    if (data.notes !== undefined) updateData.notes = data.notes;
    // current_stock is intentionally not editable here - Phase C's
    // material_purchases/material_consumption will be the only things
    // allowed to move it, so the figure always ties back to real transactions.

    const updated = await this.materialRepository.update(materialId, updateData);
    logger.info(`Material updated: ${materialId}`);
    return updated;
  }

  async deleteMaterial(materialId) {
    const material = await this.materialRepository.findById(materialId);
    if (!material) {
      throw new NotFoundError('Material');
    }

    await this.materialRepository.delete(materialId);
    logger.info(`Material deleted: ${materialId}`);
    return true;
  }
}

export default MaterialService;
