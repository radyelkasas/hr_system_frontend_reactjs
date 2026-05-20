import React, { useEffect, useState, useRef, useCallback } from 'react';
import * as XLSX from 'xlsx';
import {
  TrendingUp, Target, Award, Plus, Edit, Trash2, ChevronDown, ChevronUp,
  Star, BarChart2, RefreshCw, FileSpreadsheet, Upload, Download, X,
  CheckCircle2, Info, Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, Cell, LineChart, Line, Legend
} from 'recharts';
import Header from '../components/Header';
import Modal, { ConfirmModal } from '../components/Modal';
import { performanceAPI, employeesAPI } from '../api/api';
import { useAuth } from '../context/AuthContext';

const PERF_COLUMNS = [
  { key: 'employeeName',  label: 'Employee Name',  required: true  },
  { key: 'period',        label: 'Period',          required: true,  example: '2025-Q2' },
  { key: 'year',          label: 'Year',            required: true,  example: '2025' },
  { key: 'quarter',       label: 'Quarter',         required: true,  example: '2' },
  { key: 'type',          label: 'Type',            required: true,  example: 'OKR / KPI' },
  { key: 'overallScore',  label: 'Overall Score',   required: true,  example: '88' },
  { key: 'rating',        label: 'Rating',          required: true,  example: 'Exceeds Expectations' },
  { key: 'reviewDate',    label: 'Review Date',     required: false, example: '2025-06-30' },
  { key: 'reviewedBy',    label: 'Reviewed By',     required: false, example: 'HR Manager' },
  { key: 'comments',      label: 'Comments',        required: false },
];

function ExcelImportModal({ open, onClose, onImported }) {
  const [rows, setRows]         = useState(null);
  const [fileName, setFileName] = useState('');
  const [importing, setImporting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef();

  const parseFile = useCallback(async (file) => {
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx','xls'].includes(ext)) { toast.error('Please upload .xlsx or .xls'); return; }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rawRows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      if (rawRows.length < 2) { toast.error('No data rows found'); return; }
      const keys = PERF_COLUMNS.map(c => c.key);
      const parsed = rawRows.slice(1).filter(r => r.some(c => String(c).trim())).map(row => {
        const obj = {};
        keys.forEach((k, i) => { obj[k] = row[i] !== undefined ? String(row[i]).trim() : ''; });
        return obj;
      });
      setRows(parsed);
    };
    reader.readAsArrayBuffer(file);
  }, []);

  const handleImport = async () => {
    if (!rows?.length) return;
    setImporting(true);
    try {
      const res = await performanceAPI.bulkImport(rows);
      toast.success(res.message);
      onImported();
      onClose();
    } catch (err) { toast.error(err.message); }
    finally { setImporting(false); }
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b dark:border-gray-700">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-purple-600" />
            <h3 className="font-bold text-gray-900 dark:text-white">Import Performance from Excel</h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 space-y-5">
          {/* Structure */}
          <div className="bg-gray-50 dark:bg-gray-800 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between px-4 py-2 bg-purple-50 dark:bg-purple-900/20 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-purple-800"><Info className="w-4 h-4" />Required Excel Structure</div>
              <button onClick={() => window.location.href='/api/performance/excel-template'} className="flex items-center gap-1.5 text-xs font-semibold text-green-700 bg-green-100 hover:bg-green-200 px-3 py-1 rounded-lg transition-colors">
                <Download className="w-3.5 h-3.5" />Download Template
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead><tr className="bg-gray-100 dark:bg-gray-800">{['Col','Field','Required','Example'].map(h => <th key={h} className="text-left px-3 py-1.5 text-gray-500 dark:text-gray-400 font-semibold">{h}</th>)}</tr></thead>
                <tbody>
                  {PERF_COLUMNS.map((col,i) => (
                    <tr key={col.key} className={i%2===0?'bg-white dark:bg-gray-900':'bg-gray-50 dark:bg-gray-800'}>
                      <td className="px-3 py-1.5 font-mono text-gray-400">{String.fromCharCode(65+i)}</td>
                      <td className="px-3 py-1.5 font-medium text-gray-700 dark:text-gray-300">{col.label}{col.required&&<span className="text-red-500 ml-0.5">*</span>}</td>
                      <td className="px-3 py-1.5">{col.required?<span className="text-red-600 text-xs font-medium">Required</span>:<span className="text-gray-400">Optional</span>}</td>
                      <td className="px-3 py-1.5 text-gray-500 dark:text-gray-400 font-mono">{col.example||''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {!rows ? (
            <div onDragOver={e=>{e.preventDefault();setDragOver(true)}} onDragLeave={()=>setDragOver(false)} onDrop={e=>{e.preventDefault();setDragOver(false);parseFile(e.dataTransfer.files[0])}}
              onClick={()=>fileRef.current.click()}
              className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${dragOver?'border-purple-500 bg-purple-50 dark:bg-purple-900/20':'border-gray-300 dark:border-gray-700 hover:border-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/30'}`}>
              <input ref={fileRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={e=>parseFile(e.target.files[0])} />
              <Upload className="w-10 h-10 mx-auto mb-3 text-gray-400" />
              <p className="font-semibold text-gray-600 dark:text-gray-300">Drop Excel file or click to browse</p>
              <p className="text-sm text-gray-400 mt-1">.xlsx or .xls only</p>
            </div>
          ) : (
            <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2 bg-green-50 border-b border-green-200">
                <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-600"/><span className="font-semibold text-green-800 text-sm">{rows.length} record(s) ready — {fileName}</span></div>
                <button onClick={()=>{setRows(null);setFileName('');}} className="text-gray-400 hover:text-red-500"><X className="w-4 h-4"/></button>
              </div>
              <div className="overflow-x-auto max-h-60">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0"><tr>{['#','Employee','Period','Score','Rating','Type'].map(h=><th key={h} className="text-left px-3 py-2 text-gray-500 dark:text-gray-400">{h}</th>)}</tr></thead>
                  <tbody>
                    {rows.map((r,i) => (
                      <tr key={i} className={`border-t border-gray-100 dark:border-gray-700 ${!r.employeeName||!r.period?'bg-red-50':''}`}>
                        <td className="px-3 py-1.5 text-gray-400">{i+1}</td>
                        <td className="px-3 py-1.5 font-medium">{r.employeeName||<span className="text-red-500">Missing!</span>}</td>
                        <td className="px-3 py-1.5">{r.period}</td>
                        <td className="px-3 py-1.5">{r.overallScore}</td>
                        <td className="px-3 py-1.5">{r.rating}</td>
                        <td className="px-3 py-1.5">{r.type}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 px-5 pb-5">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={handleImport} disabled={!rows?.length||importing} className="btn-primary disabled:opacity-50">
            {importing?<><Loader2 className="w-4 h-4 animate-spin"/>Importing...</>:<><Upload className="w-4 h-4"/>Import {rows?.length||0} Record(s)</>}
          </button>
        </div>
      </div>
    </div>
  );
}

const RATING_COLORS = {
  'Outstanding': '#7c3aed', 'Exceeds Expectations': '#16a34a',
  'Meets Expectations': '#2563eb', 'Needs Improvement': '#d97706', 'Unsatisfactory': '#dc2626'
};

const INIT_FORM = {
  employeeId: '', period: '', year: new Date().getFullYear(), quarter: 1,
  type: 'OKR', overallScore: '', rating: 'Meets Expectations', reviewedBy: 'EMP003',
  reviewDate: new Date().toISOString().split('T')[0], comments: '',
  objectives: [{ id: 'OBJ_NEW_1', title: '', weight: 100, progress: 0, keyResults: [] }],
  kpis: [{ id: 'KPI_NEW_1', name: '', target: 0, actual: 0, unit: 'score' }]
};

export default function Performance() {
  const { hasPermission } = useAuth();
  const canWrite = hasPermission('performance:create');
  const canDelete = hasPermission('performance:delete');
  const [records, setRecords] = useState([]);
  const [overview, setOverview] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [showModal, setShowModal] = useState(false);
  const [showExcelModal, setShowExcelModal] = useState(false);
  const [editRec, setEditRec] = useState(null);
  const [deleteRec, setDeleteRec] = useState(null);
  const [form, setForm] = useState(INIT_FORM);
  const [expandedCard, setExpandedCard] = useState(null);
  const [filterEmp, setFilterEmp] = useState('');

  const fetchAll = () => {
    setLoading(true);
    Promise.all([
      performanceAPI.getAll({ employeeId: filterEmp }),
      performanceAPI.getOverview(),
      employeesAPI.getAll()
    ]).then(([recs, ov, emps]) => {
      setRecords(recs.data || []);
      setOverview(ov.data);
      setEmployees(emps.data || []);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { fetchAll(); }, [filterEmp]);

  const openAdd = () => { setEditRec(null); setForm({ ...INIT_FORM, period: `${INIT_FORM.year}-Q${INIT_FORM.quarter}` }); setShowModal(true); };
  const openEdit = (rec) => { setEditRec(rec); setForm({ ...rec }); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, period: `${form.year}-Q${form.quarter}`, overallScore: Number(form.overallScore) };
      if (editRec) {
        await performanceAPI.update(editRec.id, payload);
        toast.success('Performance record updated');
      } else {
        await performanceAPI.create(payload);
        toast.success('Performance record created');
      }
      setShowModal(false);
      fetchAll();
    } catch (err) { toast.error(err.message); }
  };

  const handleDelete = async () => {
    try { await performanceAPI.delete(deleteRec.id); toast.success('Deleted'); fetchAll(); }
    catch (err) { toast.error(err.message); }
  };

  const updateObjective = (idx, field, val) => {
    const objs = [...form.objectives];
    objs[idx] = { ...objs[idx], [field]: val };
    setForm({ ...form, objectives: objs });
  };

  const updateKPI = (idx, field, val) => {
    const kpis = [...form.kpis];
    kpis[idx] = { ...kpis[idx], [field]: val };
    setForm({ ...form, kpis: kpis });
  };

  const empMap = {};
  employees.forEach(e => { empMap[e.id] = e; });

  const overviewList = overview?.overview || [];
  const avgScore = overview?.avgScore || 0;

  const deptPerf = {};
  overviewList.forEach(o => {
    if (!deptPerf[o.department]) deptPerf[o.department] = { total: 0, count: 0 };
    deptPerf[o.department].total += o.overallScore;
    deptPerf[o.department].count++;
  });
  const deptChartData = Object.entries(deptPerf).map(([dept, d]) => ({
    department: dept.length > 12 ? dept.substring(0, 12) + '...' : dept,
    score: Math.round(d.total / d.count)
  }));

  const scoreDistribution = [
    { range: '90-100', count: overviewList.filter(o => o.overallScore >= 90).length, color: '#7c3aed' },
    { range: '75-89', count: overviewList.filter(o => o.overallScore >= 75 && o.overallScore < 90).length, color: '#16a34a' },
    { range: '60-74', count: overviewList.filter(o => o.overallScore >= 60 && o.overallScore < 75).length, color: '#2563eb' },
    { range: '<60', count: overviewList.filter(o => o.overallScore < 60).length, color: '#dc2626' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Header title="Performance" subtitle="OKRs & KPIs Tracking" />
      <div className="p-6 space-y-5">

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Avg Performance', value: `${avgScore}%`, icon: TrendingUp, color: 'gradient-purple' },
            { label: 'Reviewed', value: overviewList.length, icon: Award, color: 'gradient-green' },
            { label: 'Outstanding', value: overviewList.filter(o => o.rating === 'Outstanding').length, icon: Star, color: 'gradient-orange' },
            { label: 'Needs Improvement', value: overviewList.filter(o => o.rating === 'Needs Improvement' || o.rating === 'Unsatisfactory').length, icon: Target, color: 'bg-red-500' },
          ].map((item, i) => (
            <div key={i} className="stat-card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{item.label}</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{item.value}</p>
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.color}`}>
                  <item.icon size={18} className="text-white" />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-2 flex-wrap items-center justify-between">
          <div className="flex gap-2">
            {['overview', 'records', 'charts'].map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-xl text-sm font-medium capitalize transition-all ${activeTab === tab ? 'bg-purple-700 text-white' : 'bg-white text-gray-600 hover:bg-purple-50 border border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 dark:border-gray-700'}`}>
                {tab}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <select value={filterEmp} onChange={e => setFilterEmp(e.target.value)} className="input-field w-48">
              <option value="">All Employees</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
            {canWrite && (
              <>
                <button onClick={() => setShowExcelModal(true)} className="btn-secondary flex items-center gap-1.5">
                  <FileSpreadsheet size={15} /> Import Excel
                </button>
                <button onClick={openAdd} className="btn-primary"><Plus size={15} /> Add Review</button>
              </>
            )}
          </div>
        </div>

        {activeTab === 'overview' && (
          <div className="space-y-4 animate-fade-in">
            {overviewList.length === 0 ? (
              <div className="card text-center py-12 text-gray-400">
                <TrendingUp size={40} className="mx-auto mb-2 opacity-40" />
                <p>No performance data.{canWrite ? ' Add reviews to get started.' : ''}</p>
                {canWrite && <button onClick={openAdd} className="btn-primary mt-4 mx-auto">Add First Review</button>}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {overviewList.map((item, i) => {
                  const emp = empMap[item.employeeId];
                  return (
                    <div key={i} className="card hover:shadow-card-hover transition-all animate-fade-in">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="avatar" style={{ backgroundColor: emp?.avatarColor || '#7c3aed' }}>{emp?.avatar || '??'}</div>
                          <div>
                            <p className="font-bold text-gray-900 dark:text-white text-sm">{item.employeeName}</p>
                            <p className="text-xs text-gray-400">{item.department}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold" style={{ color: RATING_COLORS[item.rating] || '#7c3aed' }}>{item.overallScore}%</div>
                          <p className="text-xs text-gray-400">{item.period}</p>
                        </div>
                      </div>
                      <div className="progress-bar mb-2">
                        <div className="progress-fill" style={{ width: `${item.overallScore}%`, backgroundColor: RATING_COLORS[item.rating] || '#7c3aed' }}></div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ backgroundColor: `${RATING_COLORS[item.rating]}20`, color: RATING_COLORS[item.rating] }}>{item.rating}</span>
                        <span className="text-xs text-gray-400 uppercase">{item.type}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'records' && (
          <div className="space-y-4 animate-fade-in">
            {records.map(rec => {
              const emp = empMap[rec.employeeId];
              const isExpanded = expandedCard === rec.id;
              return (
                <div key={rec.id} className="card hover:shadow-card-hover transition-all">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="avatar" style={{ backgroundColor: emp?.avatarColor || '#7c3aed' }}>{emp?.avatar || '??'}</div>
                      <div>
                        <p className="font-bold text-gray-900 dark:text-white">{emp?.name || rec.employeeId}</p>
                        <p className="text-xs text-gray-400">{rec.period} · {rec.type}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right hidden sm:block">
                        <div className="text-xl font-bold text-purple-700 dark:text-purple-400">{rec.overallScore}%</div>
                        <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: `${RATING_COLORS[rec.rating]}20`, color: RATING_COLORS[rec.rating] }}>{rec.rating}</span>
                      </div>
                      <div className="flex gap-1">
                        {canWrite && <button onClick={() => openEdit(rec)} className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 text-blue-600"><Edit size={14} /></button>}
                        {canDelete && <button onClick={() => setDeleteRec(rec)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30 text-red-500"><Trash2 size={14} /></button>}
                        <button onClick={() => setExpandedCard(isExpanded ? null : rec.id)} className="p-1.5 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/30 text-purple-600">
                          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700 space-y-4 animate-fade-in">
                      <div>
                        <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">Objectives (OKRs)</p>
                        <div className="space-y-3">
                          {(rec.objectives || []).map(obj => (
                            <div key={obj.id} className="bg-purple-50/50 dark:bg-purple-900/20 rounded-xl p-3">
                              <div className="flex justify-between mb-1">
                                <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{obj.title}</span>
                                <span className="text-sm font-bold text-purple-700 dark:text-purple-400">{obj.progress}%</span>
                              </div>
                              <div className="progress-bar">
                                <div className="progress-fill" style={{ width: `${obj.progress}%`, background: 'linear-gradient(90deg, #7c3aed, #a855f7)' }}></div>
                              </div>
                              <p className="text-xs text-gray-400 mt-1">Weight: {obj.weight}%</p>
                              {(obj.keyResults || []).map(kr => (
                                <div key={kr.id} className="mt-2 pl-3 border-l-2 border-purple-200 dark:border-purple-800">
                                  <p className="text-xs text-gray-600 dark:text-gray-300">{kr.title}: <span className="font-semibold text-purple-600">{kr.actual}/{kr.target} {kr.unit}</span></p>
                                </div>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>
                      {(rec.kpis || []).length > 0 && (
                        <div>
                          <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">KPIs</p>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {rec.kpis.map(kpi => {
                              const pct = Math.min(100, (kpi.actual / kpi.target) * 100);
                              return (
                                <div key={kpi.id} className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3">
                                  <p className="text-xs text-gray-500 dark:text-gray-400">{kpi.name}</p>
                                  <p className="text-lg font-bold text-gray-900 dark:text-white mt-1">{kpi.actual}<span className="text-xs text-gray-400 font-normal">/{kpi.target} {kpi.unit}</span></p>
                                  <div className="progress-bar mt-1">
                                    <div className="progress-fill" style={{ width: `${pct}%`, backgroundColor: pct >= 100 ? '#16a34a' : '#7c3aed' }}></div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                      {rec.comments && <div className="bg-blue-50 dark:bg-blue-900/30 rounded-xl p-3"><p className="text-sm text-gray-700 dark:text-gray-300 italic">"{rec.comments}"</p><p className="text-xs text-gray-400 mt-1">-- Reviewed on {rec.reviewDate}</p></div>}
                    </div>
                  )}
                </div>
              );
            })}
            {records.length === 0 && (
              <div className="card text-center py-12 text-gray-400">
                <BarChart2 size={40} className="mx-auto mb-2 opacity-40" />
                <p>No records found</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'charts' && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 animate-fade-in">
            <div className="card">
              <h3 className="section-title">Performance by Department</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={deptChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="department" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="score" name="Avg Score" radius={[6, 6, 0, 0]}>
                    {deptChartData.map((_, i) => <Cell key={i} fill={['#7c3aed', '#2563eb', '#16a34a', '#d97706', '#dc2626', '#0891b2'][i % 6]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <h3 className="section-title">Score Distribution</h3>
              <div className="space-y-4 mt-2">
                {scoreDistribution.map((item, i) => (
                  <div key={i}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium text-gray-700 dark:text-gray-300">{item.range}%</span>
                      <span className="text-gray-500 dark:text-gray-400">{item.count} employees</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: overviewList.length ? `${(item.count / overviewList.length) * 100}%` : '0%', backgroundColor: item.color }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card xl:col-span-2">
              <h3 className="section-title">Individual Performance Scores</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={overviewList.map(o => ({ name: o.employeeName.split(' ')[0], score: o.overallScore, dept: o.department }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => [`${v}%`, 'Score']} />
                  <Bar dataKey="score" name="Score" radius={[6, 6, 0, 0]} fill="#7c3aed">
                    {overviewList.map((o, i) => <Cell key={i} fill={RATING_COLORS[o.rating] || '#7c3aed'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editRec ? 'Edit Performance Review' : 'New Performance Review'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <label className="form-label">Employee *</label>
              <select required value={form.employeeId} onChange={e => setForm({ ...form, employeeId: e.target.value })} className="input-field">
                <option value="">Select Employee</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Year</label>
              <select value={form.year} onChange={e => setForm({ ...form, year: Number(e.target.value) })} className="input-field">
                {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Quarter</label>
              <select value={form.quarter} onChange={e => setForm({ ...form, quarter: Number(e.target.value) })} className="input-field">
                {[1, 2, 3, 4].map(q => <option key={q} value={q}>Q{q}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label">Type</label>
              <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} className="input-field">
                <option value="OKR">OKR</option>
                <option value="KPI">KPI</option>
                <option value="360">360 Review</option>
              </select>
            </div>
            <div>
              <label className="form-label">Overall Score (0-100)</label>
              <input required type="number" min="0" max="100" value={form.overallScore} onChange={e => setForm({ ...form, overallScore: e.target.value })} className="input-field" placeholder="85" />
            </div>
            <div>
              <label className="form-label">Rating</label>
              <select value={form.rating} onChange={e => setForm({ ...form, rating: e.target.value })} className="input-field">
                <option>Outstanding</option>
                <option>Exceeds Expectations</option>
                <option>Meets Expectations</option>
                <option>Needs Improvement</option>
                <option>Unsatisfactory</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-bold text-purple-700 dark:text-purple-400">Objectives (OKRs)</label>
              <button type="button" onClick={() => setForm({ ...form, objectives: [...form.objectives, { id: `OBJ_${Date.now()}`, title: '', weight: 0, progress: 0, keyResults: [] }] })} className="text-xs text-purple-600 hover:text-purple-700 font-medium">+ Add Objective</button>
            </div>
            {form.objectives.map((obj, i) => (
              <div key={obj.id} className="bg-purple-50/50 dark:bg-purple-900/20 rounded-xl p-3 mb-2 space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <input placeholder="Objective title" value={obj.title} onChange={e => updateObjective(i, 'title', e.target.value)} className="input-field text-xs" />
                  </div>
                  <input placeholder="Progress %" type="number" min="0" max="100" value={obj.progress} onChange={e => updateObjective(i, 'progress', Number(e.target.value))} className="input-field text-xs" />
                </div>
                <input placeholder="Weight %" type="number" min="0" max="100" value={obj.weight} onChange={e => updateObjective(i, 'weight', Number(e.target.value))} className="input-field text-xs" />
              </div>
            ))}
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-bold text-purple-700 dark:text-purple-400">KPIs</label>
              <button type="button" onClick={() => setForm({ ...form, kpis: [...form.kpis, { id: `KPI_${Date.now()}`, name: '', target: 0, actual: 0, unit: 'score' }] })} className="text-xs text-purple-600 font-medium">+ Add KPI</button>
            </div>
            {form.kpis.map((kpi, i) => (
              <div key={kpi.id} className="grid grid-cols-4 gap-2 mb-2">
                <input placeholder="KPI name" value={kpi.name} onChange={e => updateKPI(i, 'name', e.target.value)} className="input-field text-xs col-span-2" />
                <input placeholder="Target" type="number" value={kpi.target} onChange={e => updateKPI(i, 'target', Number(e.target.value))} className="input-field text-xs" />
                <input placeholder="Actual" type="number" value={kpi.actual} onChange={e => updateKPI(i, 'actual', Number(e.target.value))} className="input-field text-xs" />
              </div>
            ))}
          </div>

          <div>
            <label className="form-label">Review Date</label>
            <input type="date" value={form.reviewDate} onChange={e => setForm({ ...form, reviewDate: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="form-label">Comments</label>
            <textarea value={form.comments} onChange={e => setForm({ ...form, comments: e.target.value })} className="input-field" rows={3} placeholder="Performance review comments..." />
          </div>

          <div className="flex gap-3">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" className="btn-primary flex-1 justify-center">{editRec ? 'Update Review' : 'Save Review'}</button>
          </div>
        </form>
      </Modal>

      <ExcelImportModal
        open={showExcelModal}
        onClose={() => setShowExcelModal(false)}
        onImported={fetchAll}
      />
      <ConfirmModal
        isOpen={!!deleteRec}
        onClose={() => setDeleteRec(null)}
        onConfirm={handleDelete}
        title="Delete Performance Record"
        message="Are you sure you want to delete this performance record?"
      />
    </div>
  );
}
