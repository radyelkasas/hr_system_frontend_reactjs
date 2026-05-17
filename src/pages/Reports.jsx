import React, { useEffect, useState } from 'react';
import { BarChart2, TrendingUp, Users, Clock, DollarSign, Download, RefreshCw } from 'lucide-react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import Header from '../components/Header';
import { employeesAPI, attendanceAPI, payrollAPI, performanceAPI } from '../api/api';
import toast from 'react-hot-toast';

const COLORS = ['#7c3aed', '#2563eb', '#16a34a', '#d97706', '#dc2626', '#0891b2'];

export default function Reports() {
  const [data, setData] = useState({ employees: [], payroll: [], performance: [] });
  const [loading, setLoading] = useState(true);
  const [activeReport, setActiveReport] = useState('headcount');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      employeesAPI.getAll(),
      payrollAPI.getAll({}),
      performanceAPI.getAll({})
    ]).then(([e, p, perf]) => {
      setData({ employees: e.data || [], payroll: p.data || [], performance: perf.data || [] });
    }).finally(() => setLoading(false));
  }, []);

  const { employees, payroll, performance } = data;

  const deptDist = {};
  employees.forEach(e => { deptDist[e.department] = (deptDist[e.department] || 0) + 1; });
  const deptChartData = Object.entries(deptDist).map(([name, value]) => ({ name, value }));

  const salaryByDept = {};
  employees.forEach(e => {
    if (!salaryByDept[e.department]) salaryByDept[e.department] = { total: 0, count: 0 };
    salaryByDept[e.department].total += Number(e.salary) || 0;
    salaryByDept[e.department].count++;
  });
  const salaryChartData = Object.entries(salaryByDept).map(([dept, d]) => ({
    dept: dept.length > 12 ? dept.substring(0, 12) + '..' : dept,
    avg: Math.round(d.total / d.count),
    total: d.total
  }));

  const payrollByMonth = {};
  payroll.forEach(p => {
    const key = `${p.year}-${String(p.month).padStart(2, '0')}`;
    if (!payrollByMonth[key]) payrollByMonth[key] = 0;
    payrollByMonth[key] += p.netSalary || 0;
  });
  const payrollTrend = Object.entries(payrollByMonth).sort().map(([period, total]) => ({ period, total }));

  const genderDist = { male: 0, female: 0 };
  employees.forEach(e => { if (e.gender) genderDist[e.gender]++; });
  const genderData = [
    { name: 'Male', value: genderDist.male, color: '#7c3aed' },
    { name: 'Female', value: genderDist.female, color: '#ec4899' }
  ];

  const contractDist = {};
  employees.forEach(e => { contractDist[e.contractType || 'full-time'] = (contractDist[e.contractType || 'full-time'] || 0) + 1; });
  const contractData = Object.entries(contractDist).map(([name, value]) => ({ name, value }));

  const locationDist = {};
  employees.forEach(e => { locationDist[e.workLocation || 'office'] = (locationDist[e.workLocation || 'office'] || 0) + 1; });
  const locationData = Object.entries(locationDist).map(([name, value]) => ({ name, value }));

  const avgSalary = employees.length ? Math.round(employees.reduce((s, e) => s + Number(e.salary || 0), 0) / employees.length) : 0;
  const totalPayrollMonth = payroll.filter(p => {
    const now = new Date(); return p.month === now.getMonth() + 1 && p.year === now.getFullYear();
  }).reduce((s, p) => s + (p.netSalary || 0), 0);

  const reports = [
    { id: 'headcount', label: 'Headcount Report', icon: Users },
    { id: 'payroll', label: 'Payroll Report', icon: DollarSign },
    { id: 'performance', label: 'Performance Report', icon: TrendingUp },
    { id: 'workforce', label: 'Workforce Analytics', icon: BarChart2 },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Header title="Reports" subtitle="HR Analytics & Reports" />
      <div className="p-6 space-y-5">

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Employees', value: employees.length, icon: Users, color: 'gradient-purple' },
            { label: 'Avg Salary', value: `${avgSalary.toLocaleString()} EGP`, icon: DollarSign, color: 'gradient-green' },
            { label: 'Monthly Payroll', value: `${totalPayrollMonth.toLocaleString()} EGP`, icon: TrendingUp, color: 'gradient-blue' },
            { label: 'Departments', value: Object.keys(deptDist).length, icon: BarChart2, color: 'gradient-orange' },
          ].map((item, i) => (
            <div key={i} className="stat-card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{item.label}</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{item.value}</p>
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.color}`}>
                  <item.icon size={18} className="text-white" />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-2 flex-wrap">
          {reports.map(r => (
            <button key={r.id} onClick={() => setActiveReport(r.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${activeReport === r.id ? 'bg-purple-700 text-white' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:bg-purple-50 dark:hover:bg-gray-700'}`}>
              <r.icon size={15} /> {r.label}
            </button>
          ))}
        </div>

        {activeReport === 'headcount' && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 animate-fade-in">
            <div className="card">
              <h3 className="section-title">Employees by Department</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={deptChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" name="Employees" radius={[6, 6, 0, 0]}>
                    {deptChartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <h3 className="section-title">Gender Distribution</h3>
              <div className="flex items-center justify-center">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={genderData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                      {genderData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="card">
              <h3 className="section-title">Contract Types</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={contractData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={80} />
                  <Tooltip />
                  <Bar dataKey="value" name="Count" radius={[0, 6, 6, 0]}>
                    {contractData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <h3 className="section-title">Work Location</h3>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={locationData} cx="50%" cy="50%" innerRadius={50} outerRadius={85} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {locationData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {activeReport === 'payroll' && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 animate-fade-in">
            <div className="card xl:col-span-2">
              <h3 className="section-title">Payroll Trend by Month</h3>
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={payrollTrend}>
                  <defs>
                    <linearGradient id="payGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                  <YAxis tickFormatter={v => `${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={v => [`${v.toLocaleString()} EGP`, 'Total Payroll']} />
                  <Area type="monotone" dataKey="total" stroke="#7c3aed" fill="url(#payGrad)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <h3 className="section-title">Average Salary by Department</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={salaryChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="dept" tick={{ fontSize: 10 }} />
                  <YAxis tickFormatter={v => `${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={v => [`${v.toLocaleString()} EGP`]} />
                  <Bar dataKey="avg" name="Avg Salary" radius={[6, 6, 0, 0]}>
                    {salaryChartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <h3 className="section-title">Payroll Summary Table</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-purple-50/50 dark:bg-purple-900/20">
                    <tr>
                      <th className="table-header">Department</th>
                      <th className="table-header">Employees</th>
                      <th className="table-header">Avg Salary</th>
                      <th className="table-header">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                    {salaryChartData.map((row, i) => (
                      <tr key={i} className="hover:bg-purple-50/30 dark:hover:bg-purple-900/30">
                        <td className="table-cell font-medium">{row.dept}</td>
                        <td className="table-cell">{salaryByDept[Object.keys(salaryByDept)[i]]?.count || 0}</td>
                        <td className="table-cell">{row.avg?.toLocaleString()} EGP</td>
                        <td className="table-cell font-bold text-purple-700 dark:text-purple-400">{row.total?.toLocaleString()} EGP</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeReport === 'performance' && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 animate-fade-in">
            <div className="card xl:col-span-2">
              <h3 className="section-title">Performance Score Overview</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={performance.map(p => {
                  const emp = employees.find(e => e.id === p.employeeId);
                  return { name: emp?.name?.split(' ')[0] || p.employeeId, score: p.overallScore, period: p.period };
                })}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v, n, props) => [`${v}% (${props.payload.period})`, 'Score']} />
                  <Bar dataKey="score" name="Score" radius={[6, 6, 0, 0]}>
                    {performance.map((p, i) => (
                      <Cell key={i} fill={p.overallScore >= 90 ? '#16a34a' : p.overallScore >= 75 ? '#7c3aed' : p.overallScore >= 60 ? '#2563eb' : '#dc2626'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {activeReport === 'workforce' && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 animate-fade-in">
            <div className="card">
              <h3 className="section-title">Hire Trend by Year</h3>
              {(() => {
                const hireByYear = {};
                employees.forEach(e => {
                  const y = new Date(e.hireDate).getFullYear();
                  hireByYear[y] = (hireByYear[y] || 0) + 1;
                });
                const hireData = Object.entries(hireByYear).sort().map(([year, count]) => ({ year, count }));
                return (
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={hireData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="count" stroke="#7c3aed" strokeWidth={3} dot={{ fill: '#7c3aed', r: 5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                );
              })()}
            </div>
            <div className="card">
              <h3 className="section-title">Employee Status Overview</h3>
              {(() => {
                const statusDist = { active: 0, 'on-leave': 0, inactive: 0 };
                employees.forEach(e => { statusDist[e.status] = (statusDist[e.status] || 0) + 1; });
                const statusData = [
                  { name: 'Active', value: statusDist.active, color: '#16a34a' },
                  { name: 'On Leave', value: statusDist['on-leave'], color: '#d97706' },
                  { name: 'Inactive', value: statusDist.inactive, color: '#6b7280' },
                ].filter(d => d.value > 0);
                return (
                  <>
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie data={statusData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                          {statusData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex gap-4 justify-center flex-wrap mt-2">
                      {statusData.map((item, i) => (
                        <div key={i} className="flex items-center gap-1.5">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                          <span className="text-xs text-gray-600 dark:text-gray-400">{item.name}: <strong>{item.value}</strong></span>
                        </div>
                      ))}
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
