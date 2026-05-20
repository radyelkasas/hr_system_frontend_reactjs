import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';
import {
  ArrowLeft, Upload, UserPlus, Download, FileSpreadsheet,
  CheckCircle2, AlertCircle, X, Camera, Loader2, Eye, Trash2,
  ChevronRight, Info
} from 'lucide-react';
import { employeesAPI, departmentsAPI } from '../api/api';
import toast from 'react-hot-toast';

// ─── Column definitions (mirrors backend template) ────────────────────────────
const COLUMNS = [
  { key: 'firstName',    label: 'First Name',    required: true,  type: 'Text',    example: 'Ahmed' },
  { key: 'lastName',     label: 'Last Name',     required: true,  type: 'Text',    example: 'Hassan' },
  { key: 'email',        label: 'Email',         required: true,  type: 'Text',    example: 'ahmed@company.com' },
  { key: 'position',     label: 'Job Title',     required: true,  type: 'Text',    example: 'Senior Engineer' },
  { key: 'salary',       label: 'Salary',        required: true,  type: 'Number',  example: '15000' },
  { key: 'hireDate',     label: 'Joining Date',  required: true,  type: 'Date',    example: '2024-01-15' },
  { key: 'phone',        label: 'Phone',         required: false, type: 'Text',    example: '+20 111 234 5678' },
  { key: 'gender',       label: 'Gender',        required: false, type: 'Text',    example: 'male / female' },
  { key: 'nationalId',   label: 'National ID',   required: false, type: 'Text',    example: '30201014567890' },
  { key: 'birthDate',    label: 'Birth Date',    required: false, type: 'Date',    example: '1990-01-01' },
  { key: 'contractType', label: 'Emp. Type',     required: false, type: 'Text',    example: 'full-time / part-time' },
  { key: 'address',      label: 'Address',       required: false, type: 'Text',    example: 'Cairo, Egypt' },
];

const EMPTY_FORM = {
  firstName: '', lastName: '', email: '', password: '',
  departmentId: '', position: '', salary: '', hireDate: '',
  phone: '', gender: 'male', nationalId: '', birthDate: '',
  contractType: 'full-time', address: '', photo: null,
};

// Backend field names → frontend form field names (for mapping validation errors)
const BE_TO_FE_FIELD = {
  jobTitle: 'position',
  basicSalary: 'salary',
  joiningDate: 'hireDate',
  dateOfBirth: 'birthDate',
  employmentType: 'contractType',
};

// ─── Excel parser (maps column positions) ─────────────────────────────────────
function parseExcel(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        if (rows.length < 2) { reject(new Error('File has no data rows')); return; }
        const keys = COLUMNS.map(c => c.key);
        const result = rows.slice(1)
          .filter(row => row.some(cell => String(cell).trim()))
          .map(row => {
            const emp = {};
            keys.forEach((k, i) => { emp[k] = row[i] !== undefined ? String(row[i]).trim() : ''; });
            return emp;
          });
        resolve(result);
      } catch (err) { reject(err); }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

// ─── Photo preview component ──────────────────────────────────────────────────
function PhotoUpload({ photo, onChange }) {
  const inputRef = useRef();
  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please select an image file'); return; }
    if (file.size > 3 * 1024 * 1024) { toast.error('Image must be less than 3 MB'); return; }
    onChange(file);
  };
  const previewUrl = photo instanceof File ? URL.createObjectURL(photo) : photo;
  return (
    <div className="flex flex-col items-center gap-3">
      <div
        onClick={() => inputRef.current.click()}
        className="relative w-24 h-24 rounded-full border-2 border-dashed border-purple-300 hover:border-purple-500 bg-purple-50 dark:bg-purple-900/20 hover:bg-purple-100 flex items-center justify-center cursor-pointer transition-all group overflow-hidden"
      >
        {previewUrl
          ? <img src={previewUrl} alt="preview" className="w-full h-full object-cover rounded-full" />
          : <Camera className="w-7 h-7 text-purple-400 group-hover:text-purple-600 transition-colors" />}
        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 rounded-full flex items-center justify-center transition-opacity">
          <Camera className="w-6 h-6 text-white" />
        </div>
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleFile} />
      <div className="text-center">
        <p className="text-xs font-medium text-gray-600 dark:text-gray-400">Upload Photo</p>
        <p className="text-xs text-gray-400">JPG, PNG, WebP · Max 3 MB</p>
      </div>
      {photo && (
        <button onClick={() => onChange(null)} className="text-xs text-red-500 hover:text-red-600 flex items-center gap-1">
          <Trash2 className="w-3 h-3" /> Remove
        </button>
      )}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function AddEmployee() {
  const navigate = useNavigate();
  const [mode, setMode]           = useState(null); // null | 'excel' | 'manual'
  const [form, setForm]           = useState(EMPTY_FORM);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading]     = useState(false);
  const [dragOver, setDragOver]   = useState(false);
  const [excelRows, setExcelRows] = useState(null);
  const [excelFile, setExcelFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const fileInputRef = useRef();

  useEffect(() => {
    departmentsAPI.getAll().then(res => setDepartments(res.data || [])).catch(() => {});
  }, []);

  const handleExcelFile = async (file) => {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx','xls'].includes(ext)) { toast.error('Please upload an .xlsx or .xls file'); return; }
    setExcelFile(file);
    try {
      const rows = await parseExcel(file);
      if (rows.length === 0) { toast.error('No valid data found in the file'); return; }
      setExcelRows(rows);
    } catch (err) { toast.error('Failed to parse file: ' + err.message); }
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault(); setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleExcelFile(file);
  }, []);

  const handleImport = async () => {
    if (!excelRows?.length) return;
    const missing = excelRows.filter(r => !r.firstName || !r.lastName || !r.email || !r.position || !r.salary);
    if (missing.length > 0) {
      toast.error(`${missing.length} row(s) missing required fields (First Name, Last Name, Email, Job Title, Salary)`);
      return;
    }
    setImporting(true);
    try {
      const res = await employeesAPI.bulkImport(excelRows);
      toast.success(res.message);
      navigate('/employees');
    } catch (err) { toast.error(err.message); }
    finally { setImporting(false); }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!form.firstName || !form.lastName || !form.email || !form.password || !form.position || !form.salary || !form.hireDate)
      return toast.error('First Name, Last Name, Email, Password, Job Title, Salary and Joining Date are required');
    setFieldErrors({});
    setLoading(true);
    try {
      const res = await employeesAPI.create(form);
      // Upload photo separately if provided
      if (form.photo instanceof File && res.data?.id) {
        try {
          await employeesAPI.uploadPhoto(res.data.id, form.photo);
        } catch { /* photo upload is non-critical */ }
      }
      toast.success('Employee added successfully');
      navigate('/employees');
    } catch (err) {
      if (err.errors && Array.isArray(err.errors)) {
        const fe = {};
        err.errors.forEach(e => {
          const field = BE_TO_FE_FIELD[e.field] || e.field;
          fe[field] = e.message;
        });
        setFieldErrors(fe);
      }
      toast.error(err.message);
    } finally { setLoading(false); }
  };

  const set = (k) => (e) => {
    setForm(f => ({ ...f, [k]: e.target.value }));
    if (fieldErrors[k]) setFieldErrors(fe => { const { [k]: _, ...rest } = fe; return rest; });
  };
  const errStyle = (k) => fieldErrors[k] ? { borderColor: '#f87171' } : undefined;

  // ── Mode selection ──────────────────────────────────────────────────────────
  if (!mode) return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <button onClick={() => navigate('/employees')} className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-purple-700 mb-8 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Employees
      </button>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Add Employee</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Choose how you'd like to add employee(s)</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <button
          onClick={() => setMode('excel')}
          className="group p-8 bg-white dark:bg-gray-900 border-2 border-gray-200 dark:border-gray-700 hover:border-purple-400 rounded-2xl text-left transition-all hover:shadow-lg hover:shadow-purple-100 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-50 dark:bg-purple-900/20 rounded-full -mr-8 -mt-8 group-hover:scale-125 transition-transform" />
          <FileSpreadsheet className="w-10 h-10 text-purple-500 mb-4 relative z-10" />
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Upload Excel Sheet</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Import multiple employees at once from an Excel file</p>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20 px-3 py-1 rounded-full">
            Recommended for bulk import <ChevronRight className="w-3 h-3" />
          </span>
        </button>
        <button
          onClick={() => setMode('manual')}
          className="group p-8 bg-white dark:bg-gray-900 border-2 border-gray-200 dark:border-gray-700 hover:border-purple-400 rounded-2xl text-left transition-all hover:shadow-lg hover:shadow-purple-100 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50 dark:bg-indigo-900/20 rounded-full -mr-8 -mt-8 group-hover:scale-125 transition-transform" />
          <UserPlus className="w-10 h-10 text-indigo-500 mb-4 relative z-10" />
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Add Manually</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Fill in the employee details manually with photo upload</p>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
            Single employee <ChevronRight className="w-3 h-3" />
          </span>
        </button>
      </div>
    </div>
  );

  // ── Excel mode ──────────────────────────────────────────────────────────────
  if (mode === 'excel') return (
    <div className="max-w-6xl mx-auto py-8 px-4">
      <button onClick={() => { setMode(null); setExcelRows(null); setExcelFile(null); }} className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-purple-700 mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Import from Excel</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Upload your Excel file following the required structure below</p>
        </div>
      </div>

      {/* Structure table */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden mb-6">
        <div className="flex items-center gap-2 px-5 py-3 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
          <Info className="w-4 h-4 text-purple-600" />
          <span className="text-sm font-semibold text-gray-700">Required Excel Structure</span>
          <span className="text-xs text-gray-400 ml-2">— columns must be in this order, Row 1 = headers. A default password (Temp@1234) is set for imported employees.</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-purple-50 dark:bg-purple-900/20">
                <th className="text-left px-4 py-2 font-semibold text-purple-800 dark:text-purple-400 w-8">#</th>
                <th className="text-left px-4 py-2 font-semibold text-purple-800 dark:text-purple-400">Column Name</th>
                <th className="text-left px-4 py-2 font-semibold text-purple-800 dark:text-purple-400">Type</th>
                <th className="text-left px-4 py-2 font-semibold text-purple-800 dark:text-purple-400">Required</th>
                <th className="text-left px-4 py-2 font-semibold text-purple-800 dark:text-purple-400">Example</th>
              </tr>
            </thead>
            <tbody>
              {COLUMNS.map((col, i) => (
                <tr key={col.key} className={i % 2 === 0 ? 'bg-white dark:bg-gray-900' : 'bg-gray-50 dark:bg-gray-800'}>
                  <td className="px-4 py-2 text-gray-400 font-mono text-xs">{String.fromCharCode(65+i)}</td>
                  <td className="px-4 py-2">
                    <span className="font-medium text-gray-800 dark:text-gray-200">{col.label}</span>
                    {col.required && <span className="ml-1 text-red-500 text-xs">*</span>}
                  </td>
                  <td className="px-4 py-2">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                      col.type === 'Number' ? 'bg-blue-100 text-blue-700' :
                      col.type === 'Date'   ? 'bg-green-100 text-green-700' :
                                             'bg-gray-100 text-gray-600'}`}>
                      {col.type}
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    {col.required
                      ? <span className="inline-flex items-center gap-1 text-xs text-red-600 font-medium"><CheckCircle2 className="w-3 h-3" />Required</span>
                      : <span className="text-xs text-gray-400">Optional</span>}
                  </td>
                  <td className="px-4 py-2 text-gray-500 dark:text-gray-400 text-xs font-mono">{col.example}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Upload area */}
      {!excelRows ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current.click()}
          className={`border-2 border-dashed rounded-2xl p-14 text-center cursor-pointer transition-all ${
            dragOver ? 'border-purple-500 bg-purple-50 scale-[1.01]' : 'border-gray-300 hover:border-purple-400 hover:bg-purple-50'}`}
        >
          <input ref={fileInputRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={e => handleExcelFile(e.target.files[0])} />
          <Upload className={`w-12 h-12 mx-auto mb-4 ${dragOver ? 'text-purple-500' : 'text-gray-400'}`} />
          <p className="text-base font-semibold text-gray-700 mb-1">
            {dragOver ? 'Drop your file here' : 'Drag & drop your Excel file here'}
          </p>
          <p className="text-sm text-gray-400">or click to browse</p>
          <p className="text-xs text-gray-400 mt-3">.xlsx or .xls files only</p>
        </div>
      ) : (
        /* Preview table */
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 bg-green-50 border-b border-green-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              <span className="font-semibold text-green-800">{excelRows.length} employee(s) ready to import</span>
              <span className="text-sm text-green-600">from {excelFile.name}</span>
            </div>
            <button onClick={() => { setExcelRows(null); setExcelFile(null); }} className="text-sm text-gray-500 hover:text-red-500 flex items-center gap-1 transition-colors">
              <X className="w-4 h-4" /> Clear
            </button>
          </div>
          <div className="overflow-x-auto max-h-80">
            <table className="w-full text-xs">
              <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0">
                <tr>
                  <th className="text-left px-3 py-2 text-gray-500 dark:text-gray-400">#</th>
                  {['First Name','Last Name','Email','Job Title','Salary','Joining Date','Phone'].map(h => (
                    <th key={h} className="text-left px-3 py-2 text-gray-500 dark:text-gray-400">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {excelRows.map((row, i) => {
                  const hasError = !row.firstName || !row.lastName || !row.email || !row.position;
                  return (
                    <tr key={i} className={`border-t border-gray-100 dark:border-gray-700 ${hasError ? 'bg-red-50' : ''}`}>
                      <td className="px-3 py-2 text-gray-400">{i+1}</td>
                      <td className="px-3 py-2 font-medium text-gray-800 dark:text-gray-200">{row.firstName || <span className="text-red-500">Missing!</span>}</td>
                      <td className="px-3 py-2 text-gray-600 dark:text-gray-400">{row.lastName || <span className="text-red-500">Missing!</span>}</td>
                      <td className="px-3 py-2 text-gray-600 dark:text-gray-400">{row.email || <span className="text-red-500">Missing!</span>}</td>
                      <td className="px-3 py-2 text-gray-600 dark:text-gray-400">{row.position || <span className="text-red-500">Missing!</span>}</td>
                      <td className="px-3 py-2 text-gray-600 dark:text-gray-400">{row.salary}</td>
                      <td className="px-3 py-2 text-gray-600 dark:text-gray-400">{row.hireDate}</td>
                      <td className="px-3 py-2 text-gray-600 dark:text-gray-400">{row.phone}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between px-5 py-4 bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
            <p className="text-sm text-gray-500 dark:text-gray-400">Review the data above before importing</p>
            <button
              onClick={handleImport}
              disabled={importing}
              className="flex items-center gap-2 px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-semibold text-sm rounded-xl transition-colors disabled:opacity-60"
            >
              {importing ? <><Loader2 className="w-4 h-4 animate-spin" />Importing...</> : <><Upload className="w-4 h-4" />Import {excelRows.length} Employee(s)</>}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  // ── Manual mode ─────────────────────────────────────────────────────────────
  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      <button onClick={() => setMode(null)} className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-purple-700 mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Add Employee Manually</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Fill in the employee information below</p>
      </div>

      <form onSubmit={handleManualSubmit} className="space-y-6">
        {/* Photo upload */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 flex flex-col items-center">
          <PhotoUpload
            photo={form.photo}
            onChange={(v) => setForm(f => ({ ...f, photo: v }))}
          />
        </div>

        {/* Account info */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="font-semibold text-gray-800 dark:text-gray-200 mb-4 pb-2 border-b border-gray-100 dark:border-gray-700">Account Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Email" required error={fieldErrors.email}><input type="email" value={form.email} onChange={set('email')} placeholder="ahmed@company.com" className="input" style={errStyle('email')} required /></Field>
            <Field label="Password" required error={fieldErrors.password}><input type="password" value={form.password} onChange={set('password')} placeholder="Min 8 chars, mixed case, number, special" className="input" style={errStyle('password')} required /></Field>
          </div>
        </div>

        {/* Basic info */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="font-semibold text-gray-800 dark:text-gray-200 mb-4 pb-2 border-b border-gray-100 dark:border-gray-700">Personal Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="First Name" required error={fieldErrors.firstName}><input value={form.firstName} onChange={set('firstName')} placeholder="Ahmed" className="input" style={errStyle('firstName')} required /></Field>
            <Field label="Last Name" required error={fieldErrors.lastName}><input value={form.lastName} onChange={set('lastName')} placeholder="Hassan" className="input" style={errStyle('lastName')} required /></Field>
            <Field label="Gender" error={fieldErrors.gender}>
              <select value={form.gender} onChange={set('gender')} className="input" style={errStyle('gender')}>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </Field>
            <Field label="Birth Date" error={fieldErrors.birthDate}><input type="date" value={form.birthDate} onChange={set('birthDate')} className="input" style={errStyle('birthDate')} /></Field>
            <Field label="National ID" error={fieldErrors.nationalId}><input value={form.nationalId} onChange={set('nationalId')} placeholder="30201014567890" className="input" style={errStyle('nationalId')} /></Field>
            <Field label="Phone" error={fieldErrors.phone}><input value={form.phone} onChange={set('phone')} placeholder="+20 111 234 5678" className="input" style={errStyle('phone')} /></Field>
            <Field label="Address" className="sm:col-span-2" error={fieldErrors.address}><input value={form.address} onChange={set('address')} placeholder="Cairo, Egypt" className="input" style={errStyle('address')} /></Field>
          </div>
        </div>

        {/* Job info */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="font-semibold text-gray-800 dark:text-gray-200 mb-4 pb-2 border-b border-gray-100 dark:border-gray-700">Job Details</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Job Title" required error={fieldErrors.position}><input value={form.position} onChange={set('position')} placeholder="Senior Engineer" className="input" style={errStyle('position')} required /></Field>
            <Field label="Department" error={fieldErrors.departmentId}>
              <select value={form.departmentId} onChange={set('departmentId')} className="input" style={errStyle('departmentId')}>
                <option value="">Select Department</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </Field>
            <Field label="Salary (EGP)" required error={fieldErrors.salary}><input type="number" value={form.salary} onChange={set('salary')} placeholder="15000" className="input" style={errStyle('salary')} required min="0" /></Field>
            <Field label="Joining Date" required error={fieldErrors.hireDate}><input type="date" value={form.hireDate} onChange={set('hireDate')} className="input" style={errStyle('hireDate')} required /></Field>
            <Field label="Employment Type" error={fieldErrors.contractType}>
              <select value={form.contractType} onChange={set('contractType')} className="input" style={errStyle('contractType')}>
                <option value="full-time">Full-time</option>
                <option value="part-time">Part-time</option>
                <option value="contract">Contract</option>
                <option value="intern">Intern</option>
              </select>
            </Field>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pb-8">
          <button type="button" onClick={() => navigate('/employees')} className="px-6 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
            Cancel
          </button>
          <button type="submit" disabled={loading} className="flex items-center gap-2 px-8 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold text-sm rounded-xl transition-all shadow-md disabled:opacity-60">
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Saving...</> : <><UserPlus className="w-4 h-4" />Add Employee</>}
          </button>
        </div>
      </form>
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function Field({ label, required, className = '', error, children }) {
  return (
    <div className={className}>
      <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5 uppercase tracking-wide">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {error && (
        <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
          <AlertCircle className="w-3 h-3 flex-shrink-0" />{error}
        </p>
      )}
    </div>
  );
}
