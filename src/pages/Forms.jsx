import React, { useEffect, useState } from 'react';
import { Plus, FileSpreadsheet, Link2, Eye, Copy, RefreshCw, Edit3, Trash2, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import Header from '../components/Header';
import Modal, { ConfirmModal } from '../components/Modal';
import { formsAPI } from '../api/api';

const fieldTypes = [
  { value: 'text', label: 'Text' },
  { value: 'textarea', label: 'Textarea' },
  { value: 'email', label: 'Email' },
  { value: 'number', label: 'Number' },
  { value: 'date', label: 'Date' },
  { value: 'select', label: 'Select' }
];

const createField = () => ({
  id: `field_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
  label: '',
  type: 'text',
  required: true,
  placeholder: '',
  optionsText: ''
});

const initialForm = {
  title: '',
  description: '',
  formUrl: '',
  sheetUrl: '',
  schema: [createField()]
};

export default function Forms() {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [deleteForm, setDeleteForm] = useState(null);
  const [selectedId, setSelectedId] = useState('');
  const [responses, setResponses] = useState([]);
  const [responsesLoading, setResponsesLoading] = useState(false);
  const [formData, setFormData] = useState(initialForm);

  const fetchForms = () => {
    setLoading(true);
    formsAPI.getAll()
      .then(res => {
        const list = res.data || [];
        setForms(list);
        if (!selectedId && list[0]) setSelectedId(list[0].id);
      })
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  const fetchResponses = (formId) => {
    if (!formId) return;
    setResponsesLoading(true);
    formsAPI.getResponses(formId)
      .then(res => setResponses(res.data || []))
      .catch(err => toast.error(err.message))
      .finally(() => setResponsesLoading(false));
  };

  useEffect(() => {
    fetchForms();
  }, []);

  useEffect(() => {
    fetchResponses(selectedId);
  }, [selectedId]);

  const selectedForm = forms.find(f => f.id === selectedId) || null;
  const responseColumns = Array.from(new Set((responses || []).flatMap(row => Object.keys(row || {}))))
    .filter(key => !['id'].includes(key));

  const openAdd = () => {
    setEditForm(null);
    setFormData(initialForm);
    setShowModal(true);
  };

  const openEdit = (form) => {
    setEditForm(form);
    setFormData({
      title: form.title || '',
      description: form.description || '',
      formUrl: form.formUrl || '',
      sheetUrl: form.sheetUrl || '',
      schema: Array.isArray(form.schema) && form.schema.length > 0 ? form.schema : [createField()]
    });
    setShowModal(true);
  };

  const updateField = (idx, patch) => {
    setFormData(prev => {
      const schema = [...prev.schema];
      schema[idx] = { ...schema[idx], ...patch };
      return { ...prev, schema };
    });
  };

  const addField = () => {
    setFormData(prev => ({ ...prev, schema: [...prev.schema, createField()] }));
  };

  const removeField = (idx) => {
    setFormData(prev => {
      const schema = prev.schema.filter((_, i) => i !== idx);
      return { ...prev, schema: schema.length > 0 ? schema : [createField()] };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...formData,
        schema: formData.schema
          .filter(field => field.label.trim())
          .map(({ id, label, type, required, placeholder, optionsText }) => ({
            id,
            label: label.trim(),
            type,
            required: !!required,
            placeholder: placeholder || '',
            options: type === 'select'
              ? String(optionsText || '')
                  .split('\n')
                  .map(item => item.trim())
                  .filter(Boolean)
              : []
          }))
      };

      if (payload.schema.length === 0) {
        toast.error('Add at least one field with a label');
        setSaving(false);
        return;
      }

      if (editForm) {
        await formsAPI.update(editForm.id, payload);
        toast.success('Form updated');
      } else {
        const res = await formsAPI.create(payload);
        setSelectedId(res.data?.id || selectedId);
        toast.success('Form created');
      }
      setShowModal(false);
      fetchForms();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await formsAPI.remove(deleteForm.id);
      toast.success('Form deleted');
      setDeleteForm(null);
      if (selectedId === deleteForm.id) setSelectedId('');
      fetchForms();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const copyLink = async () => {
    if (!selectedForm) return;
    const link = `${window.location.origin}/submit/${selectedForm.id}`;
    await navigator.clipboard.writeText(link);
    toast.success('Public link copied');
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Header title="Forms" subtitle="Create forms, collect responses, and keep them inside your system." />
      <div className="p-4 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="stat-card">
            <p className="text-xs text-gray-500 dark:text-gray-400">Total Forms</p>
            <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{forms.length}</p>
          </div>
          <div className="stat-card">
            <p className="text-xs text-gray-500 dark:text-gray-400">Selected Form</p>
            <p className="text-lg font-semibold text-gray-900 dark:text-white mt-2 truncate">{selectedForm?.title || 'None'}</p>
          </div>
          <div className="stat-card">
            <p className="text-xs text-gray-500 dark:text-gray-400">Responses</p>
            <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{responses.length}</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
            <FileSpreadsheet size={16} className="text-purple-600" />
            Public submit link and response table are synced with the database.
          </div>
          <button onClick={openAdd} className="btn-primary justify-center">
            <Plus size={16} /> New Form
          </button>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-4 card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title mb-0">Your Forms</h3>
              <button onClick={fetchForms} className="p-2 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/30 text-gray-500 dark:text-gray-400">
                <RefreshCw size={16} />
              </button>
            </div>

            {loading ? (
              <div className="py-12 text-center text-gray-400">Loading forms...</div>
            ) : forms.length === 0 ? (
              <div className="py-12 text-center text-gray-400">
                <FileSpreadsheet size={36} className="mx-auto mb-2 opacity-40" />
                <p>No forms yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {forms.map(form => (
                  <button
                    key={form.id}
                    type="button"
                    onClick={() => setSelectedId(form.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all ${
                      selectedId === form.id ? 'bg-purple-50 dark:bg-purple-900/20 border-purple-200' : 'bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-700 hover:border-purple-100'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 dark:text-white truncate">{form.title}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-h-10 overflow-hidden">{form.description || 'No description'}</p>
                      </div>
                      <span className="text-[10px] bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 px-2 py-1 rounded-full">
                        {form.submissionCount || 0}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="xl:col-span-8 space-y-5">
            <div className="card">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                <div>
                  <h3 className="section-title mb-1">{selectedForm?.title || 'Select a form'}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{selectedForm?.description || 'Choose a form to view its public link and responses.'}</p>
                </div>
                {selectedForm && (
                  <div className="flex flex-wrap gap-2">
                    <button onClick={copyLink} className="btn-secondary">
                      <Copy size={15} /> Copy Link
                    </button>
                    <a href={`/submit/${selectedForm.id}`} target="_blank" rel="noreferrer" className="btn-secondary">
                      <Eye size={15} /> Open
                    </a>
                    <button onClick={() => openEdit(selectedForm)} className="btn-secondary">
                      <Edit3 size={15} /> Edit
                    </button>
                    <button onClick={() => setDeleteForm(selectedForm)} className="btn-danger">
                      <Trash2 size={15} /> Delete
                    </button>
                  </div>
                )}
              </div>

              {selectedForm ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="rounded-2xl bg-gray-50 dark:bg-gray-800 p-4">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Internal public link</p>
                      <p className="mt-2 break-all text-gray-800 dark:text-gray-200 text-sm">
                        {`${window.location.origin}/submit/${selectedForm.id}`}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-gray-50 dark:bg-gray-800 p-4">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Status</p>
                      <p className="mt-2 text-gray-800 dark:text-gray-200 text-sm">Active inside the system</p>
                    </div>
                  </div>
              ) : (
                <div className="rounded-2xl bg-gray-50 dark:bg-gray-800 p-6 text-sm text-gray-500 dark:text-gray-400">
                  Pick a form from the list to inspect it.
                </div>
              )}
            </div>

            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="section-title mb-0">Responses</h3>
                  <p className="text-xs text-gray-400 dark:text-gray-400">Submissions are stored in the database and shown here.</p>
                </div>
                <button
                  onClick={() => fetchResponses(selectedId)}
                  disabled={!selectedId || responsesLoading}
                  className="btn-secondary"
                >
                  <RefreshCw size={15} className={responsesLoading ? 'animate-spin' : ''} />
                  Reload
                </button>
              </div>

              {!selectedId ? (
                <div className="text-sm text-gray-500 dark:text-gray-400 py-10 text-center">Select a form first.</div>
              ) : responsesLoading ? (
                <div className="text-sm text-gray-500 dark:text-gray-400 py-10 text-center">Loading responses...</div>
              ) : responses.length === 0 ? (
                <div className="text-sm text-gray-500 dark:text-gray-400 py-10 text-center">No responses yet.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-purple-50/50 dark:bg-purple-900/20">
                      <tr>
                        {responseColumns.map(col => (
                          <th key={col} className="table-header">{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                      {responses.map((row, idx) => (
                        <tr key={idx} className="hover:bg-purple-50/30 dark:hover:bg-purple-900/20">
                          {responseColumns.map(col => (
                            <td key={col} className="table-cell align-top">
                              {typeof row[col] === 'object' ? JSON.stringify(row[col]) : String(row[col] ?? '—')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editForm ? 'Edit Form' : 'Create Form'} size="xl">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="form-label">Form Title *</label>
              <input required value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} className="input-field" placeholder="Employee Feedback" />
            </div>
            <div>
              <label className="form-label">Google Form Link</label>
              <input value={formData.formUrl} onChange={e => setFormData({ ...formData, formUrl: e.target.value })} className="input-field" placeholder="https://docs.google.com/forms/d/e/.../viewform" />
              <p className="text-[11px] text-gray-400 dark:text-gray-400 mt-1">Optional and hidden from the public page. The internal form stays inside your system.</p>
            </div>
            <div className="md:col-span-2">
              <label className="form-label">Description</label>
              <textarea value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} className="input-field" rows={2} placeholder="Short description..." />
            </div>
            <div className="md:col-span-2">
              <label className="form-label">Google Sheet Link</label>
              <input value={formData.sheetUrl} onChange={e => setFormData({ ...formData, sheetUrl: e.target.value })} className="input-field" placeholder="Published sheet CSV or XLSX link" />
              <p className="text-[11px] text-gray-400 dark:text-gray-400 mt-1">Optional and hidden from users.</p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-gray-900 dark:text-white">Fields</h4>
              <button type="button" onClick={addField} className="btn-secondary">
                <Plus size={14} /> Add Field
              </button>
            </div>

            <div className="space-y-3">
              {formData.schema.map((field, idx) => (
                <div key={field.id} className="rounded-2xl border border-gray-100 dark:border-gray-700 p-4 bg-gray-50/80 dark:bg-gray-800">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    <div className="md:col-span-4">
                      <label className="form-label">Label</label>
                      <input value={field.label} onChange={e => updateField(idx, { label: e.target.value })} className="input-field" placeholder="Full Name" />
                    </div>
                    <div className="md:col-span-3">
                      <label className="form-label">Type</label>
                      <select value={field.type} onChange={e => updateField(idx, { type: e.target.value })} className="input-field">
                        {fieldTypes.map(type => <option key={type.value} value={type.value}>{type.label}</option>)}
                      </select>
                    </div>
                    <div className="md:col-span-3">
                      <label className="form-label">Placeholder</label>
                      <input value={field.placeholder || ''} onChange={e => updateField(idx, { placeholder: e.target.value })} className="input-field" placeholder="Type here..." />
                    </div>
                    <div className="md:col-span-12 flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                        <input type="checkbox" checked={!!field.required} onChange={e => updateField(idx, { required: e.target.checked })} />
                        Required
                      </label>
                      <button type="button" onClick={() => removeField(idx)} className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30 text-red-600">
                        <Trash2 size={16} />
                      </button>
                    </div>
                    {field.type === 'select' && (
                      <div className="md:col-span-12">
                        <label className="form-label">Options, one per line</label>
                        <textarea
                          value={field.optionsText || ''}
                          onChange={e => updateField(idx, { optionsText: e.target.value })}
                          className="input-field"
                          rows={3}
                          placeholder="Option 1&#10;Option 2&#10;Option 3"
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
              {saving ? 'Saving...' : editForm ? 'Update Form' : 'Create Form'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={!!deleteForm}
        onClose={() => setDeleteForm(null)}
        onConfirm={handleDelete}
        title="Delete Form"
        message={`Delete ${deleteForm?.title}? This will remove its database records and public link.`}
        confirmText="Delete Form"
      />
    </div>
  );
}
