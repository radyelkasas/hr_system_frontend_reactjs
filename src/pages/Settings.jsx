import { useState, useEffect } from 'react';
import {
  Palette, Building2, Clock, DollarSign,
  Bell, Sun, Moon, RotateCcw, Save,
  CalendarDays, MapPin, CheckCircle2
} from 'lucide-react';
import toast from 'react-hot-toast';
import Header from '../components/Header';
import { useSettings, THEME_COLORS } from '../context/SettingsContext';
import { settingsAPI } from '../api/api';

const SECTIONS = [
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'company', label: 'Company', icon: Building2 },
  { id: 'work', label: 'Work Hours', icon: Clock },
  { id: 'geofence', label: 'Geofencing', icon: MapPin },
  { id: 'payroll', label: 'Payroll', icon: DollarSign },
  { id: 'leave', label: 'Leave Policy', icon: CalendarDays },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

const WORK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function Settings() {
  const { settings: themeSettings, updateSettings: updateThemeSettings, resetSettings, theme } = useSettings();
  const [activeSection, setActiveSection] = useState('appearance');
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    settingsAPI.get().then(res => {
      setForm(res.data || {});
    }).finally(() => setLoading(false));
  }, []);

  const set = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    setSaving(true);
    try {
      await settingsAPI.update(form);
      updateThemeSettings({
        companyName: form.companyName,
        theme: form.theme || themeSettings.theme,
        darkMode: form.darkMode ?? themeSettings.darkMode,
        language: form.language || themeSettings.language,
        compactMode: form.compactMode ?? themeSettings.compactMode,
        fontSize: form.fontSize || themeSettings.fontSize,
      });
      toast.success('Settings saved successfully');
    } catch (err) {
      toast.error(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    resetSettings();
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith('hr_') && key !== 'hr_token' && key !== 'hr_user') {
        localStorage.removeItem(key);
      }
    });
    toast.success('Settings reset to defaults. Reloading...');
    setTimeout(() => window.location.reload(), 1000);
  };

  const toggleWorkDay = (day) => {
    const days = form.workDays || ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'];
    set('workDays', days.includes(day) ? days.filter(d => d !== day) : [...days, day]);
  };

  if (loading) return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Header title="Settings" subtitle="System Configuration" />
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-4 border-gray-200 dark:border-gray-700 rounded-full animate-spin" style={{ borderTopColor: theme.primary }}></div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Header title="Settings" subtitle="System Configuration" />

      <div className="p-4 sm:p-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Configure appearance, company info, and policies.
            </p>
            <div className="flex gap-2">
              <button onClick={handleReset} className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-all border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800">
                <RotateCcw size={14} /> Reset All
              </button>
              <button onClick={handleSave} disabled={saving} className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-60" style={{ backgroundColor: theme.primary }}>
                <Save size={14} /> {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-3">
              <div className="rounded-2xl border p-2 space-y-0.5 bg-white border-gray-200 dark:bg-gray-900 dark:border-gray-800">
                {SECTIONS.map(s => (
                  <button key={s.id} onClick={() => setActiveSection(s.id)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all text-left ${
                      activeSection === s.id ? 'text-white' : 'text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-800'
                    }`}
                    style={activeSection === s.id ? { backgroundColor: theme.primary } : {}}>
                    <s.icon size={16} /> {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-9 space-y-5">

              {activeSection === 'appearance' && (
                <div className="space-y-5 animate-fade-in">
                  <Card title="Theme Color" desc="Choose your primary brand color">
                    <div className="grid grid-cols-3 sm:grid-cols-7 gap-3">
                      {Object.entries(THEME_COLORS).map(([key, val]) => (
                        <button key={key} onClick={() => { set('theme', key); updateThemeSettings({ theme: key }); }}
                          className={`flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all ${
                            (form.theme || themeSettings.theme) === key ? 'border-gray-800 dark:border-gray-200 scale-105' : 'border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600'
                          }`}>
                          <div className="w-10 h-10 rounded-xl relative" style={{ backgroundColor: val.primary }}>
                            {(form.theme || themeSettings.theme) === key && <CheckCircle2 size={14} className="absolute -top-1 -right-1 text-white bg-gray-800 rounded-full" />}
                          </div>
                          <span className="text-[10px] font-medium capitalize text-gray-600 dark:text-gray-400">{key}</span>
                        </button>
                      ))}
                    </div>
                  </Card>

                  <Card title="Display Mode" desc="Switch between light and dark interface">
                    <div className="grid grid-cols-2 gap-3">
                      {[{ mode: false, label: 'Light', icon: Sun, desc: 'Clean & bright' }, { mode: true, label: 'Dark', icon: Moon, desc: 'Easy on eyes' }].map(item => (
                        <button key={String(item.mode)} onClick={() => { set('darkMode', item.mode); updateThemeSettings({ darkMode: item.mode }); }}
                          className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all bg-gray-50 dark:bg-gray-800 ${
                            (form.darkMode ?? themeSettings.darkMode) === item.mode ? 'border-gray-800 dark:border-gray-200' : 'border-gray-200 dark:border-gray-700'
                          }`}>
                          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: (form.darkMode ?? themeSettings.darkMode) === item.mode ? theme.primary : '#9ca3af' }}>
                            <item.icon size={18} className="text-white" />
                          </div>
                          <div className="text-left">
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">{item.label}</p>
                            <p className="text-[10px] text-gray-500 dark:text-gray-400">{item.desc}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </Card>

                  <Card title="Font Size" desc="Adjust text size across the application">
                    <div className="grid grid-cols-3 gap-3">
                      {['small', 'medium', 'large'].map(size => (
                        <button key={size} onClick={() => { set('fontSize', size); updateThemeSettings({ fontSize: size }); }}
                          className={`p-3 rounded-xl border-2 text-center transition-all ${
                            (form.fontSize || 'medium') === size ? 'border-gray-800 dark:border-gray-200' : 'border-gray-200 dark:border-gray-700'
                          }`}>
                          <span className={`font-semibold capitalize text-gray-900 dark:text-white ${size === 'small' ? 'text-xs' : size === 'large' ? 'text-lg' : 'text-sm'}`}>{size}</span>
                        </button>
                      ))}
                    </div>
                  </Card>

                  <Card title="Compact Mode" desc="Reduce spacing for denser information display">
                    <Toggle value={form.compactMode ?? false} onChange={v => { set('compactMode', v); updateThemeSettings({ compactMode: v }); }} color={theme.primary} />
                  </Card>

                  <Card title="Live Preview" desc="See how your theme looks">
                    <div className="rounded-2xl border p-4 space-y-3 bg-gray-50 border-gray-200 dark:bg-gray-800 dark:border-gray-700">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-bold" style={{ backgroundColor: theme.primary }}>HR</div>
                        <div>
                          <p className="text-sm font-bold text-gray-900 dark:text-white">{form.companyName || 'Company Name'}</p>
                          <p className="text-[10px] text-gray-500 dark:text-gray-400">HR Management System</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <span className="px-3 py-1 rounded-full text-xs font-medium text-white" style={{ backgroundColor: theme.primary }}>Active</span>
                        <span className="px-3 py-1 rounded-full text-xs font-medium bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300">Pending</span>
                      </div>
                      <div className="h-2 rounded-full" style={{ backgroundColor: theme.light }}>
                        <div className="h-full w-3/4 rounded-full" style={{ backgroundColor: theme.primary }}></div>
                      </div>
                      <button className="px-4 py-2 rounded-xl text-xs font-semibold text-white" style={{ backgroundColor: theme.primary }}>Sample Button</button>
                    </div>
                  </Card>
                </div>
              )}

              {activeSection === 'company' && (
                <div className="space-y-5 animate-fade-in">
                  <Card title="Company Information" desc="Basic company details">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <InputField label="Company Name" value={form.companyName || ''} onChange={v => set('companyName', v)} />
                    </div>
                  </Card>
                </div>
              )}

              {activeSection === 'work' && (
                <div className="space-y-5 animate-fade-in">
                  <Card title="Working Hours" desc="Set standard work schedule">
                    <div className="grid grid-cols-2 gap-4">
                      <InputField label="Start Time" type="time" value={form.workHoursStart || '09:00'} onChange={v => set('workHoursStart', v)} />
                      <InputField label="End Time" type="time" value={form.workHoursEnd || '17:00'} onChange={v => set('workHoursEnd', v)} />
                    </div>
                  </Card>
                  <Card title="Working Days" desc="Select which days are working days">
                    <div className="flex gap-2 flex-wrap">
                      {WORK_DAYS.map(day => {
                        const isActive = (form.workDays || ['Sun', 'Mon', 'Tue', 'Wed', 'Thu']).includes(day);
                        return (
                          <button key={day} onClick={() => toggleWorkDay(day)}
                            className={`w-12 h-12 rounded-xl text-sm font-semibold transition-all ${
                              isActive ? 'text-white' : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400 dark:border dark:border-gray-700'
                            }`}
                            style={isActive ? { backgroundColor: theme.primary } : {}}>
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </Card>
                </div>
              )}

              {activeSection === 'geofence' && (
                <div className="space-y-5 animate-fade-in">
                  <Card title="Office Location" desc="Set GPS coordinates for geofence attendance">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <InputField label="Latitude" type="number" value={form.officeLat || '30.0444'} onChange={v => set('officeLat', v)} />
                      <InputField label="Longitude" type="number" value={form.officeLng || '31.2357'} onChange={v => set('officeLng', v)} />
                      <InputField label="Radius (meters)" type="number" value={form.geofenceRadius || 500} onChange={v => set('geofenceRadius', Number(v))} />
                    </div>
                    <div className="mt-4 p-4 rounded-xl bg-blue-50 dark:bg-gray-800">
                      <p className="text-xs text-blue-600 dark:text-gray-400">
                        <MapPin size={12} className="inline mr-1" />
                        Employees within {form.geofenceRadius || 500}m of the office can check in via geofence.
                      </p>
                    </div>
                  </Card>
                </div>
              )}

              {activeSection === 'payroll' && (
                <div className="space-y-5 animate-fade-in">
                  <Card title="Payroll Configuration" desc="Currency, tax, and insurance settings">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wide text-gray-600 dark:text-gray-400">Currency</label>
                        <select value={form.currency || 'EGP'} onChange={e => set('currency', e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl border text-sm bg-white border-gray-200 text-gray-900 dark:bg-gray-800 dark:border-gray-700 dark:text-white">
                          <option value="EGP">EGP - Egyptian Pound</option>
                          <option value="USD">USD - US Dollar</option>
                          <option value="EUR">EUR - Euro</option>
                          <option value="SAR">SAR - Saudi Riyal</option>
                          <option value="AED">AED - UAE Dirham</option>
                        </select>
                      </div>
                      <InputField label="Tax Rate (%)" type="number" value={form.taxRate ?? 10} onChange={v => set('taxRate', Number(v))} />
                      <InputField label="Social Insurance (%)" type="number" value={form.socialInsurance ?? 11} onChange={v => set('socialInsurance', Number(v))} />
                    </div>
                  </Card>
                </div>
              )}

              {activeSection === 'leave' && (
                <div className="space-y-5 animate-fade-in">
                  <Card title="Leave Allowances" desc="Annual leave days per employee per year">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <InputField label="Annual Leave (days)" type="number" value={form.annualLeave ?? 21} onChange={v => set('annualLeave', Number(v))} />
                      <InputField label="Sick Leave (days)" type="number" value={form.sickLeave ?? 10} onChange={v => set('sickLeave', Number(v))} />
                      <InputField label="Emergency Leave (days)" type="number" value={form.emergencyLeave ?? 5} onChange={v => set('emergencyLeave', Number(v))} />
                    </div>
                  </Card>
                </div>
              )}

              {activeSection === 'notifications' && (
                <div className="space-y-5 animate-fade-in">
                  <Card title="Notification Preferences" desc="Control which notifications you receive">
                    <div className="space-y-4">
                      {[
                        { key: 'emailNotifications', label: 'Email Notifications', desc: 'Receive email for important events' },
                        { key: 'leaveApprovalNotif', label: 'Leave Approval Alerts', desc: 'Notify when leaves are approved or rejected' },
                        { key: 'payrollNotif', label: 'Payroll Notifications', desc: 'Notify when payroll is generated' },
                        { key: 'performanceNotif', label: 'Performance Alerts', desc: 'Notify on performance review deadlines' },
                      ].map(item => (
                        <div key={item.key} className="flex items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-gray-800">
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">{item.label}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{item.desc}</p>
                          </div>
                          <Toggle value={form[item.key] ?? true} onChange={v => set(item.key, v)} color={theme.primary} />
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Card({ title, desc, children }) {
  return (
    <div className="rounded-2xl border p-5 bg-white border-gray-200 dark:bg-gray-900 dark:border-gray-800">
      <h3 className="text-sm font-bold mb-0.5 text-gray-900 dark:text-white">{title}</h3>
      {desc && <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">{desc}</p>}
      {children}
    </div>
  );
}

function InputField({ label, value, onChange, type = 'text', dir }) {
  return (
    <div>
      <label className="block text-xs font-semibold mb-1.5 uppercase tracking-wide text-gray-600 dark:text-gray-400">{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} dir={dir}
        className="w-full px-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 transition-all bg-white border-gray-200 text-gray-900 focus:ring-purple-300 dark:bg-gray-800 dark:border-gray-700 dark:text-white dark:focus:ring-gray-600" />
    </div>
  );
}

function Toggle({ value, onChange, color }) {
  return (
    <button onClick={() => onChange(!value)}
      className={`relative w-12 h-6 rounded-full transition-all flex-shrink-0 ${value ? '' : 'bg-gray-300 dark:bg-gray-600'}`}
      style={value ? { backgroundColor: color } : {}}>
      <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${value ? 'translate-x-6' : 'translate-x-0.5'}`} />
    </button>
  );
}
