import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, Loader2, Send, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { publicAPI } from '../api/api';

export default function PublicForm() {
  const { formId } = useParams();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [values, setValues] = useState({});

  useEffect(() => {
    setLoading(true);
    publicAPI.getForm(formId)
      .then(res => {
        const nextForm = res.data;
        setForm(nextForm);
        const initialValues = {};
        (nextForm.schema || []).forEach(field => {
          initialValues[field.label] = '';
        });
        setValues(initialValues);
      })
      .catch(err => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [formId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await publicAPI.submitForm(formId, { data: values, source: 'site' });
      setSubmitted(true);
      toast.success('Form submitted');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-blue-50 px-4">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="animate-spin text-purple-700" size={24} />
          <p className="text-sm text-gray-500">Loading form...</p>
        </div>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-blue-50 px-4">
        <div className="card max-w-lg text-center">
          <p className="text-lg font-semibold text-gray-900">Form not found</p>
          <p className="text-sm text-gray-500 mt-2">The form link may be invalid or removed.</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-blue-50 px-4">
        <div className="card max-w-xl text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="text-green-600" size={30} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{form.title}</h1>
          <p className="text-sm text-gray-500 mt-2">Your response has been saved to the system database.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f0f4f9] px-3 py-5 sm:py-8">
      <div className="max-w-3xl mx-auto">
        <div className="overflow-hidden rounded-3xl shadow-xl border border-[#dadce0] bg-white">
          <div className="h-2 bg-[#673ab7]" />
          <div className="p-4 sm:p-6 bg-[#f8f9fa] border-b border-[#e0e0e0]">
            <div className="flex items-center gap-3 text-sm text-gray-600 mb-3">
              <div className="w-10 h-10 rounded-full bg-white border border-gray-200 flex items-center justify-center shadow-sm">
                <FileText size={18} className="text-[#673ab7]" />
              </div>
              <div>
                <p className="font-medium text-gray-700">Internal form</p>
                <p className="text-xs text-gray-500">You never leave the system</p>
              </div>
            </div>
            <h1 className="text-3xl sm:text-4xl font-semibold text-gray-900 tracking-tight">{form.title}</h1>
            {form.description && <p className="text-sm sm:text-base text-gray-700 mt-3 max-w-2xl">{form.description}</p>}
          </div>

          <div className="p-4 sm:p-6 space-y-4">
            {(form.schema || []).length > 0 ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                {(form.schema || []).map((field, index) => (
                  <div key={field.id} className="rounded-2xl border border-[#dadce0] bg-white p-4 sm:p-5 shadow-sm">
                    <div className="flex items-start gap-3">
                      <div className="mt-1 w-6 h-6 rounded-full bg-[#ede7f6] text-[#673ab7] text-xs font-semibold flex items-center justify-center flex-shrink-0">
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-900 mb-3">
                          {field.label} {field.required ? <span className="text-red-500">*</span> : null}
                        </label>
                        {field.type === 'textarea' ? (
                          <textarea
                            required={field.required}
                            value={values[field.label] || ''}
                            onChange={e => setValues(prev => ({ ...prev, [field.label]: e.target.value }))}
                            className="w-full border-0 border-b-2 border-gray-200 focus:border-[#673ab7] focus:ring-0 px-0 py-2 text-sm outline-none resize-none"
                            rows={4}
                            placeholder={field.placeholder || ''}
                          />
                        ) : field.type === 'select' ? (
                          <select
                            required={field.required}
                            value={values[field.label] || ''}
                            onChange={e => setValues(prev => ({ ...prev, [field.label]: e.target.value }))}
                            className="w-full border-0 border-b-2 border-gray-200 focus:border-[#673ab7] focus:ring-0 px-0 py-2 text-sm outline-none bg-transparent"
                          >
                            <option value="">Select...</option>
                            {(field.options || []).map(option => (
                              <option key={option} value={option}>{option}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            required={field.required}
                            type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : field.type}
                            value={values[field.label] || ''}
                            onChange={e => setValues(prev => ({ ...prev, [field.label]: e.target.value }))}
                            className="w-full border-0 border-b-2 border-gray-200 focus:border-[#673ab7] focus:ring-0 px-0 py-2 text-sm outline-none bg-transparent"
                            placeholder={field.placeholder || ''}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                ))}

                <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                  <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto justify-center px-6 py-3 bg-[#673ab7] hover:bg-[#5e35b1]">
                    {submitting ? (
                      <span className="flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Submitting...</span>
                    ) : (
                      <span className="flex items-center gap-2"><Send size={16} /> Submit</span>
                    )}
                  </button>
                  <p className="text-xs text-gray-500">Responses are saved in your system database.</p>
                </div>
              </form>
            ) : (
              <div className="rounded-2xl border border-[#dadce0] bg-white p-6 text-sm text-gray-500">
                This form has no fields yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
