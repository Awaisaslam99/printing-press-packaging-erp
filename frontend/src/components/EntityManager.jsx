import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Edit2, Trash2, Eye } from 'lucide-react';
import Button from './ui/Button';
import Input from './ui/Input';
import Modal from './ui/Modal';

const fieldDefault = (field) => (field.type === 'checkbox' ? false : '');

const buildInitialForm = (fields) =>
  fields.reduce((acc, f) => ({ ...acc, [f.name]: f.default ?? fieldDefault(f) }), {});

const renderField = (field, value, onChange, dynamicOptions) => {
  if (field.type === 'select' || field.type === 'asyncSelect') {
    const options = field.type === 'asyncSelect' ? (dynamicOptions?.[field.name] || []) : field.options;
    return (
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value ? (field.numeric ? Number(e.target.value) : e.target.value) : '')}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
      >
        {field.placeholder && <option value="">{field.placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    );
  }
  if (field.type === 'textarea') {
    return (
      <textarea
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        rows={2}
        className="w-full resize-none rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
      />
    );
  }
  if (field.type === 'checkbox') {
    return (
      <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
        <input
          type="checkbox"
          checked={!!value}
          onChange={(e) => onChange(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300"
        />
        {field.checkboxLabel || field.label}
      </label>
    );
  }
  return (
    <Input
      type={field.type === 'number' || field.type === 'date' ? field.type : 'text'}
      step={field.type === 'number' ? (field.integer ? '1' : 'any') : undefined}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={field.placeholder}
    />
  );
};

// Render a field's saved value for the read-only View modal.
const formatFieldValue = (field, value, dynamicOptions) => {
  if (field.type === 'checkbox') return value ? 'Yes' : 'No';
  if (value === null || value === undefined || value === '') return '-';
  if (field.type === 'select' || field.type === 'asyncSelect') {
    const options = field.type === 'asyncSelect' ? (dynamicOptions?.[field.name] || []) : field.options;
    const match = options?.find((opt) => String(opt.value) === String(value));
    return match ? match.label : value;
  }
  if (field.type === 'date') return new Date(value).toLocaleDateString();
  return String(value);
};

const EntityManager = ({ title, service, fields, columns }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(buildInitialForm(fields));
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [dynamicOptions, setDynamicOptions] = useState({});
  const [viewing, setViewing] = useState(null);

  useEffect(() => {
    const asyncFields = fields.filter((f) => f.type === 'asyncSelect' && f.optionsLoader);
    if (asyncFields.length === 0) return;
    (async () => {
      const entries = await Promise.all(
        asyncFields.map(async (f) => [f.name, await f.optionsLoader()])
      );
      setDynamicOptions(Object.fromEntries(entries));
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchItems = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await service.getAll({ limit: 200, offset: 0 });
      setItems(data.data || []);
    } catch (err) {
      console.error(`Failed to fetch ${title}:`, err);
      setError(`Failed to load ${title}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service]);

  const openCreate = () => {
    setEditing(null);
    setForm(buildInitialForm(fields));
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm(fields.reduce((acc, f) => ({ ...acc, [f.name]: item[f.name] ?? fieldDefault(f) }), {}));
    setShowModal(true);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError('');
      const payload = { ...form };
      fields.forEach((f) => {
        if (f.type === 'number' && payload[f.name] !== '') {
          payload[f.name] = f.integer ? parseInt(payload[f.name], 10) : Number(payload[f.name]);
        }
      });
      if (editing) {
        await service.update(editing.id, payload);
      } else {
        await service.create(payload);
      }
      setShowModal(false);
      fetchItems();
    } catch (err) {
      console.error(`Failed to save:`, err);
      setError(err?.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await service.delete(deleteTarget.id);
      setDeleteTarget(null);
      fetchItems();
    } catch (err) {
      console.error('Failed to delete:', err);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-600 dark:text-slate-400">{items.length} {title.toLowerCase()}</p>
        <Button variant="primary" size="sm" onClick={openCreate} className="flex items-center gap-2">
          <Plus size={16} /> Add {title.replace(/s$/, '')}
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-2 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
              <tr>
                {columns.map((c) => (
                  <th key={c.key} className="table-header text-left">{c.label}</th>
                ))}
                <th className="table-header text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={columns.length + 1} className="table-cell text-center py-8">
                    <div className="w-8 h-8 mx-auto border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin"></div>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + 1} className="table-cell text-center text-slate-500 dark:text-slate-400 py-8">
                    No {title.toLowerCase()} yet
                  </td>
                </tr>
              ) : (
                items.map((item, idx) => (
                  <motion.tr
                    key={item.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: Math.min(idx * 0.02, 0.2) }}
                    className="border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    {columns.map((c) => (
                      <td key={c.key} className="table-cell text-slate-700 dark:text-slate-300">
                        {c.render ? c.render(item) : (item[c.key] ?? '-')}
                      </td>
                    ))}
                    <td className="table-cell text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => setViewing(item)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg" title="View">
                          <Eye size={16} className="text-slate-600 dark:text-slate-400" />
                        </button>
                        <button onClick={() => openEdit(item)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg" title="Edit">
                          <Edit2 size={16} className="text-blue-600 dark:text-blue-400" />
                        </button>
                        <button onClick={() => setDeleteTarget(item)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg" title="Delete">
                          <Trash2 size={16} className="text-red-600 dark:text-red-400" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={`${editing ? 'Edit' : 'Add'} ${title.replace(/s$/, '')}`}>
        <div className="space-y-4">
          {fields.map((f) => (
            <div key={f.name}>
              {f.type !== 'checkbox' && (
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {f.label}{f.required && <span className="text-red-500"> *</span>}
                </label>
              )}
              {renderField(f, form[f.name], (v) => setForm({ ...form, [f.name]: v }), dynamicOptions)}
            </div>
          ))}
          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 dark:border-slate-700 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setShowModal(false)} className="w-full sm:w-auto">Cancel</Button>
            <Button variant="primary" onClick={handleSave} disabled={saving} className="w-full sm:w-auto">
              {saving ? 'Saving...' : editing ? 'Update' : 'Create'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={!!viewing} onClose={() => setViewing(null)} title={`View ${title.replace(/s$/, '')}`}>
        <div className="space-y-3">
          {viewing && fields.map((f) => (
            <div key={f.name} className="flex flex-col gap-0.5">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{f.label}</span>
              <span className="text-sm text-slate-900 dark:text-white whitespace-pre-wrap">
                {formatFieldValue(f, viewing[f.name], dynamicOptions)}
              </span>
            </div>
          ))}
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
            <Button variant="secondary" onClick={() => setViewing(null)}>Close</Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title={`Delete ${title.replace(/s$/, '')}`}>
        <div className="space-y-4">
          <p className="text-slate-600 dark:text-slate-400">
            Delete <strong>{deleteTarget?.name || deleteTarget?.die_number}</strong>? This cannot be undone.
          </p>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="danger" onClick={handleDelete}>Delete</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default EntityManager;
