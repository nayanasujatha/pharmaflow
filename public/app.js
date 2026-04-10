// public/app.js
// PharmaFlow — React Frontend Application
// Uses React via CDN (no build step required)

const { useState, useEffect, useCallback, useRef } = React;

// ─── Constants ────────────────────────────────────────────────────────────────
const STORAGE_KEY = 'pharmaflow_medicines_v2';
const API_BASE    = window.location.origin + '/api';

const CATEGORIES = [
  'Analgesics', 'Antibiotics', 'Antifungals', 'Antivirals',
  'Cardiac', 'Diabetes', 'Gastro', 'Hypertension',
  'Neurology', 'Respiratory', 'Vitamins & Supplements', 'Other',
];

const UNITS = ['Tablets', 'Capsules', 'Vials', 'Bottles', 'Strips', 'Sachets', 'Syrup (ml)', 'Units'];

const STATUS_CONFIG = {
  'In Stock': { bg: 'bg-emerald-100', text: 'text-emerald-800', dot: 'bg-emerald-500', border: 'border-emerald-200' },
  'Low':      { bg: 'bg-yellow-100',  text: 'text-yellow-800',  dot: 'bg-yellow-500',  border: 'border-yellow-200' },
  'Critical': { bg: 'bg-orange-100',  text: 'text-orange-800',  dot: 'bg-orange-500',  border: 'border-orange-200' },
  'Expired':  { bg: 'bg-red-100',     text: 'text-red-800',     dot: 'bg-red-500',      border: 'border-red-200' },
};

const SEED_DATA = [
  { id: uid(), name: 'Paracetamol 500mg',    category: 'Analgesics',    quantity: 8,   minThreshold: 30, unit: 'Tablets',  expiryDate: '2026-06-10', supplier: 'MedSupply Co',   addedDate: today() },
  { id: uid(), name: 'Metformin 500mg',       category: 'Diabetes',      quantity: 45,  minThreshold: 50, unit: 'Tablets',  expiryDate: '2025-11-20', supplier: 'PharmaDist',     addedDate: today() },
  { id: uid(), name: 'Amoxicillin 250mg',     category: 'Antibiotics',   quantity: 120, minThreshold: 40, unit: 'Capsules', expiryDate: '2027-03-15', supplier: 'GenericRx',      addedDate: today() },
  { id: uid(), name: 'Atorvastatin 10mg',     category: 'Cardiac',       quantity: 3,   minThreshold: 25, unit: 'Tablets',  expiryDate: '2026-12-01', supplier: 'CardioMed',      addedDate: today() },
  { id: uid(), name: 'Salbutamol Inhaler',    category: 'Respiratory',   quantity: 6,   minThreshold: 10, unit: 'Units',    expiryDate: '2024-08-01', supplier: 'RespiCare',      addedDate: today() },
  { id: uid(), name: 'Amlodipine 5mg',        category: 'Hypertension',  quantity: 200, minThreshold: 60, unit: 'Tablets',  expiryDate: '2027-09-30', supplier: 'PharmaDist',     addedDate: today() },
  { id: uid(), name: 'Omeprazole 20mg',       category: 'Gastro',        quantity: 22,  minThreshold: 30, unit: 'Capsules', expiryDate: '2026-04-15', supplier: '',               addedDate: today() },
  { id: uid(), name: 'Vitamin D3 1000IU',     category: 'Vitamins & Supplements', quantity: 80, minThreshold: 50, unit: 'Tablets', expiryDate: '2027-01-01', supplier: 'NutriPlus', addedDate: today() },
];

// ─── Utility helpers ──────────────────────────────────────────────────────────
function uid() { return Math.random().toString(36).slice(2, 9); }
function today() { return new Date().toISOString().slice(0, 10); }

function daysUntilExpiry(expiryDate) {
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDate); exp.setHours(0, 0, 0, 0);
  return Math.ceil((exp - now) / 86400000);
}

function getMedicineStatus(med) {
  const days = daysUntilExpiry(med.expiryDate);
  if (days <= 0) return 'Expired';
  if (med.quantity === 0 || med.quantity < med.minThreshold * 0.5) return 'Critical';
  if (med.quantity < med.minThreshold) return 'Low';
  return 'In Stock';
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ─── localStorage helpers ─────────────────────────────────────────────────────
function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : SEED_DATA;
  } catch { return SEED_DATA; }
}

function saveToStorage(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {}
}

// ─── Toast component ──────────────────────────────────────────────────────────
function Toast({ toasts, removeToast }) {
  return React.createElement('div', { className: 'fixed top-4 right-4 z-50 flex flex-col gap-2 min-w-72' },
    toasts.map(t =>
      React.createElement('div', {
        key: t.id,
        className: `flex items-start gap-3 p-4 rounded-xl shadow-lg border text-sm font-medium transition-all
          ${t.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' :
            t.type === 'error'   ? 'bg-red-50 border-red-200 text-red-800' :
            'bg-blue-50 border-blue-200 text-blue-800'}`,
      },
        React.createElement('span', { className: 'text-base leading-none mt-0.5' },
          t.type === 'success' ? '✓' : t.type === 'error' ? '✕' : 'ℹ'),
        React.createElement('span', { className: 'flex-1' }, t.message),
        React.createElement('button', { onClick: () => removeToast(t.id), className: 'opacity-50 hover:opacity-100 leading-none' }, '×'),
      )
    )
  );
}

// ─── StatusBadge component ────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG['In Stock'];
  return React.createElement('span', {
    className: `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.bg} ${cfg.text} ${cfg.border} border`,
  },
    React.createElement('span', { className: `w-1.5 h-1.5 rounded-full ${cfg.dot}` }),
    status,
  );
}

// ─── ExpiryBadge component ────────────────────────────────────────────────────
function ExpiryBadge({ expiryDate }) {
  const days = daysUntilExpiry(expiryDate);
  let cls = 'text-gray-500';
  let label = `${days}d`;
  if (days <= 0)  { cls = 'text-red-600 font-semibold';    label = 'Expired'; }
  else if (days <= 30)  { cls = 'text-red-500 font-semibold'; }
  else if (days <= 90)  { cls = 'text-orange-500 font-medium'; }
  else if (days <= 180) { cls = 'text-yellow-600'; }
  else                  { cls = 'text-emerald-600'; }
  return React.createElement('span', { className: `text-xs ${cls}` }, days > 0 ? `${days}d` : 'Expired');
}

// ─── MetricCard component ─────────────────────────────────────────────────────
function MetricCard({ label, value, icon, color }) {
  const colorMap = {
    blue:   'bg-blue-50 text-blue-700 border-blue-100',
    green:  'bg-emerald-50 text-emerald-700 border-emerald-100',
    yellow: 'bg-yellow-50 text-yellow-700 border-yellow-100',
    orange: 'bg-orange-50 text-orange-700 border-orange-100',
    red:    'bg-red-50 text-red-700 border-red-100',
  };
  return React.createElement('div', {
    className: `rounded-2xl border p-5 flex items-center gap-4 ${colorMap[color] || colorMap.blue}`,
  },
    React.createElement('div', { className: 'text-2xl leading-none' }, icon),
    React.createElement('div', null,
      React.createElement('p', { className: 'text-xs font-medium uppercase tracking-wide opacity-70' }, label),
      React.createElement('p', { className: 'text-3xl font-bold mt-0.5' }, value),
    ),
  );
}

// ─── MedicineForm component ───────────────────────────────────────────────────
function MedicineForm({ editData, onSave, onCancel }) {
  const empty = { name: '', category: 'Analgesics', quantity: '', minThreshold: '', unit: 'Tablets', expiryDate: '', supplier: '' };
  const [form, setForm]     = useState(editData || empty);
  const [errors, setErrors] = useState({});

  useEffect(() => { setForm(editData || empty); setErrors({}); }, [editData]);

  function validate() {
    const e = {};
    if (!form.name.trim())                    e.name = 'Medicine name is required.';
    if (form.quantity === '' || isNaN(Number(form.quantity)) || Number(form.quantity) < 0)
      e.quantity = 'Quantity must be a non-negative number.';
    if (form.minThreshold === '' || isNaN(Number(form.minThreshold)) || Number(form.minThreshold) < 0)
      e.minThreshold = 'Minimum stock must be a non-negative number.';
    if (!form.expiryDate)                     e.expiryDate = 'Expiry date is required.';
    return e;
  }

  function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    onSave({
      ...form,
      id: editData?.id || uid(),
      quantity: Number(form.quantity),
      minThreshold: Number(form.minThreshold),
      addedDate: editData?.addedDate || today(),
    });
  }

  function field(label, key, type = 'text', extra = {}) {
    const isError = !!errors[key];
    return React.createElement('div', { className: 'flex flex-col gap-1' },
      React.createElement('label', { className: 'text-xs font-semibold text-gray-600 uppercase tracking-wide' }, label),
      React.createElement('input', {
        type,
        value: form[key],
        onChange: ev => { setForm(f => ({ ...f, [key]: ev.target.value })); setErrors(er => ({ ...er, [key]: '' })); },
        className: `border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 
          ${isError ? 'border-red-400 bg-red-50' : 'border-gray-200 bg-white'}`,
        ...extra,
      }),
      isError && React.createElement('p', { className: 'text-xs text-red-500 mt-0.5' }, errors[key]),
    );
  }

  function selectField(label, key, options) {
    return React.createElement('div', { className: 'flex flex-col gap-1' },
      React.createElement('label', { className: 'text-xs font-semibold text-gray-600 uppercase tracking-wide' }, label),
      React.createElement('select', {
        value: form[key],
        onChange: ev => setForm(f => ({ ...f, [key]: ev.target.value })),
        className: 'border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400',
      }, options.map(opt => React.createElement('option', { key: opt, value: opt }, opt))),
    );
  }

  return React.createElement('div', { className: 'bg-white rounded-2xl border border-gray-100 shadow-sm p-6' },
    React.createElement('h2', { className: 'text-base font-semibold text-gray-800 mb-5 flex items-center gap-2' },
      React.createElement('span', { className: 'text-lg' }, editData ? '✏️' : '➕'),
      editData ? 'Edit Medicine' : 'Register New Medicine',
    ),
    React.createElement('form', { onSubmit: handleSubmit, noValidate: true },
      React.createElement('div', { className: 'grid grid-cols-1 sm:grid-cols-2 gap-4' },
        field('Medicine Name', 'name', 'text', { placeholder: 'e.g. Paracetamol 500mg' }),
        selectField('Category', 'category', CATEGORIES),
        field('Quantity', 'quantity', 'number', { placeholder: '0', min: 0 }),
        field('Min Stock Threshold', 'minThreshold', 'number', { placeholder: '0', min: 0 }),
        selectField('Unit', 'unit', UNITS),
        field('Expiry Date', 'expiryDate', 'date'),
        field('Supplier (optional)', 'supplier', 'text', { placeholder: 'Supplier name' }),
      ),
      React.createElement('div', { className: 'flex gap-3 mt-5' },
        React.createElement('button', {
          type: 'submit',
          className: 'flex-1 sm:flex-none px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl transition-colors',
        }, editData ? 'Update Medicine' : 'Add Medicine'),
        editData && React.createElement('button', {
          type: 'button', onClick: onCancel,
          className: 'px-6 py-2.5 border border-gray-200 text-gray-600 text-sm font-medium rounded-xl hover:bg-gray-50 transition-colors',
        }, 'Cancel'),
      ),
    ),
  );
}

// ─── ReorderList component ────────────────────────────────────────────────────
function ReorderList({ medicines, onSendAlert, alertLoading }) {
  const items = medicines.filter(m => ['Critical', 'Expired'].includes(getMedicineStatus(m)));

  function copyList() {
    const text = 'PHARMAFLOW REORDER LIST\n' + new Date().toLocaleDateString() + '\n\n' +
      items.map(m => {
        const s = getMedicineStatus(m);
        const need = Math.max(m.minThreshold * 2 - m.quantity, m.minThreshold);
        return `• ${m.name} (${m.category}) — ${s} — Qty: ${m.quantity} — Need: ${need}+ ${m.unit}${m.supplier ? ' — ' + m.supplier : ''}`;
      }).join('\n');
    navigator.clipboard.writeText(text).catch(() => {});
  }

  if (!items.length) {
    return React.createElement('div', { className: 'bg-white rounded-2xl border border-gray-100 p-8 text-center' },
      React.createElement('div', { className: 'text-4xl mb-3' }, '✅'),
      React.createElement('p', { className: 'text-gray-500 text-sm' }, 'No items need reordering right now.'),
    );
  }

  return React.createElement('div', { className: 'bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden' },
    React.createElement('div', { className: 'flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50' },
      React.createElement('h3', { className: 'text-sm font-semibold text-gray-700 flex items-center gap-2' },
        '🔁 Reorder List',
        React.createElement('span', { className: 'bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded-full font-bold' }, items.length),
      ),
      React.createElement('div', { className: 'flex gap-2' },
        React.createElement('button', { onClick: copyList, className: 'text-xs px-3 py-1.5 border border-gray-200 rounded-lg text-gray-600 hover:bg-white transition-colors' }, '📋 Copy'),
        React.createElement('button', {
          onClick: () => onSendAlert(items), disabled: alertLoading,
          className: 'text-xs px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white rounded-lg font-semibold transition-colors disabled:opacity-60',
        }, alertLoading ? 'Sending…' : '📧 Email Alert'),
      ),
    ),
    React.createElement('div', { className: 'divide-y divide-gray-100' },
      items.map(m => {
        const s = getMedicineStatus(m);
        const need = Math.max(m.minThreshold * 2 - m.quantity, m.minThreshold);
        const cfg = STATUS_CONFIG[s];
        return React.createElement('div', {
          key: m.id,
          className: 'flex items-center gap-4 px-5 py-3.5',
        },
          React.createElement('div', { className: `w-2 h-2 rounded-full flex-shrink-0 ${cfg.dot}` }),
          React.createElement('div', { className: 'flex-1 min-w-0' },
            React.createElement('p', { className: 'text-sm font-semibold text-gray-800 truncate' }, m.name),
            React.createElement('p', { className: 'text-xs text-gray-400' }, `${m.category} · ${m.quantity} ${m.unit} remaining`),
          ),
          React.createElement('div', { className: 'text-right flex-shrink-0' },
            React.createElement(StatusBadge, { status: s }),
            React.createElement('p', { className: 'text-xs text-gray-400 mt-1' }, `Order ${need}+ ${m.unit}`),
          ),
        );
      }),
    ),
  );
}

// ─── MedicineTable component ──────────────────────────────────────────────────
function MedicineTable({ medicines, onEdit, onDelete }) {
  if (!medicines.length) {
    return React.createElement('div', { className: 'bg-white rounded-2xl border border-gray-100 p-10 text-center' },
      React.createElement('div', { className: 'text-5xl mb-4' }, '💊'),
      React.createElement('p', { className: 'text-gray-500 text-sm' }, 'No medicines found. Try adjusting your filters or add a new medicine.'),
    );
  }

  return React.createElement('div', { className: 'bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden' },
    React.createElement('div', { className: 'overflow-x-auto' },
      React.createElement('table', { className: 'w-full text-sm' },
        React.createElement('thead', null,
          React.createElement('tr', { className: 'bg-gray-50 border-b border-gray-100' },
            ['Medicine', 'Category', 'Qty / Min', 'Unit', 'Status', 'Expiry', 'Days Left', 'Supplier', ''].map(h =>
              React.createElement('th', { key: h, className: 'px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap' }, h)
            ),
          ),
        ),
        React.createElement('tbody', { className: 'divide-y divide-gray-100' },
          medicines.map(m => {
            const status = getMedicineStatus(m);
            const rowCls = status === 'Expired' ? 'bg-red-50/40' : status === 'Critical' ? 'bg-orange-50/40' : '';
            return React.createElement('tr', { key: m.id, className: `hover:bg-gray-50 transition-colors ${rowCls}` },
              React.createElement('td', { className: 'px-4 py-3 font-semibold text-gray-800' }, m.name),
              React.createElement('td', { className: 'px-4 py-3 text-gray-500' }, m.category),
              React.createElement('td', { className: 'px-4 py-3' },
                React.createElement('span', { className: 'font-semibold text-gray-800' }, m.quantity),
                React.createElement('span', { className: 'text-gray-400 text-xs' }, ` / ${m.minThreshold} min`),
              ),
              React.createElement('td', { className: 'px-4 py-3 text-gray-500 text-xs' }, m.unit),
              React.createElement('td', { className: 'px-4 py-3' }, React.createElement(StatusBadge, { status })),
              React.createElement('td', { className: 'px-4 py-3 text-gray-500 whitespace-nowrap' }, formatDate(m.expiryDate)),
              React.createElement('td', { className: 'px-4 py-3' }, React.createElement(ExpiryBadge, { expiryDate: m.expiryDate })),
              React.createElement('td', { className: 'px-4 py-3 text-gray-400 text-xs' }, m.supplier || '—'),
              React.createElement('td', { className: 'px-4 py-3 whitespace-nowrap' },
                React.createElement('button', { onClick: () => onEdit(m), className: 'text-xs text-blue-600 hover:text-blue-800 font-medium mr-3' }, 'Edit'),
                React.createElement('button', { onClick: () => onDelete(m.id), className: 'text-xs text-red-500 hover:text-red-700 font-medium' }, 'Delete'),
              ),
            );
          }),
        ),
      ),
    ),
  );
}

// ─── ExpiryAlerts component ───────────────────────────────────────────────────
function ExpiryAlerts({ medicines }) {
  const alerts = medicines
    .map(m => ({ ...m, days: daysUntilExpiry(m.expiryDate) }))
    .filter(m => m.days <= 30)
    .sort((a, b) => a.days - b.days);

  if (!alerts.length) return null;

  return React.createElement('div', { className: 'bg-white rounded-2xl border border-red-100 shadow-sm overflow-hidden mb-5' },
    React.createElement('div', { className: 'px-5 py-3 bg-red-50 border-b border-red-100' },
      React.createElement('h3', { className: 'text-sm font-semibold text-red-700 flex items-center gap-2' },
        '⚠️ Expiry Alerts',
        React.createElement('span', { className: 'bg-red-600 text-white text-xs px-2 py-0.5 rounded-full' }, alerts.length),
      ),
    ),
    React.createElement('div', { className: 'divide-y divide-red-50' },
      alerts.map(m => {
        const msg = m.days <= 0
          ? `${m.name} has expired.`
          : `${m.name} will expire in ${m.days} day${m.days !== 1 ? 's' : ''}.`;
        return React.createElement('div', { key: m.id, className: 'flex items-center gap-3 px-5 py-3' },
          React.createElement('span', { className: 'text-base' }, m.days <= 0 ? '🔴' : m.days <= 7 ? '🟠' : '🟡'),
          React.createElement('p', { className: 'text-sm text-red-700' }, msg),
          React.createElement('span', { className: 'ml-auto text-xs text-gray-400' }, formatDate(m.expiryDate)),
        );
      }),
    ),
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
function App() {
  const [medicines,    setMedicines]    = useState(loadFromStorage);
  const [editData,     setEditData]     = useState(null);
  const [activeTab,    setActiveTab]    = useState('dashboard');
  const [search,       setSearch]       = useState('');
  const [filterCat,    setFilterCat]    = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [toasts,       setToasts]       = useState([]);
  const [alertLoading, setAlertLoading] = useState(false);
  const [lastChecked,  setLastChecked]  = useState(null);
  const toastIdRef = useRef(0);

  // Persist on every change
  useEffect(() => { saveToStorage(medicines); }, [medicines]);

  // Daily check on mount + every hour
  useEffect(() => {
    runDailyCheck();
    const interval = setInterval(runDailyCheck, 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  function runDailyCheck() {
    setLastChecked(new Date().toLocaleTimeString());
    // Auto-check happens silently; alerts are shown via the ExpiryAlerts component
  }

  function addToast(message, type = 'info') {
    const id = ++toastIdRef.current;
    setToasts(t => [...t, { id, message, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 5000);
  }

  function removeToast(id) { setToasts(t => t.filter(x => x.id !== id)); }

  function handleSave(med) {
    setMedicines(ms => {
      const idx = ms.findIndex(m => m.id === med.id);
      if (idx > -1) { const next = [...ms]; next[idx] = med; return next; }
      return [...ms, med];
    });
    setEditData(null);
    addToast(editData ? `${med.name} updated.` : `${med.name} added to inventory.`, 'success');
  }

  function handleDelete(id) {
    const med = medicines.find(m => m.id === id);
    if (!confirm(`Delete ${med?.name}?`)) return;
    setMedicines(ms => ms.filter(m => m.id !== id));
    addToast(`${med?.name} removed.`, 'info');
  }

  async function handleSendAlert(items) {
    setAlertLoading(true);
    try {
      const payload = items.map(m => ({
        name: m.name, category: m.category,
        status: getMedicineStatus(m),
        quantity: m.quantity,
        expiryDate: formatDate(m.expiryDate),
      }));
      const res = await fetch(`${API_BASE}/send-alert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ medicines: payload, clinicName: 'PharmaFlow Clinic' }),
      });
      const data = await res.json();
      if (data.success) addToast('Alert email sent successfully!', 'success');
      else addToast(data.error || 'Failed to send email.', 'error');
    } catch {
      addToast('Cannot reach server. Make sure server.js is running.', 'error');
    } finally {
      setAlertLoading(false);
    }
  }

  // Computed stats
  const stats = {
    total:    medicines.length,
    inStock:  medicines.filter(m => getMedicineStatus(m) === 'In Stock').length,
    low:      medicines.filter(m => getMedicineStatus(m) === 'Low').length,
    critical: medicines.filter(m => getMedicineStatus(m) === 'Critical').length,
    expired:  medicines.filter(m => getMedicineStatus(m) === 'Expired').length,
  };

  // Filtered list
  const filtered = medicines.filter(m => {
    const q = search.toLowerCase();
    if (q && !m.name.toLowerCase().includes(q) && !m.category.toLowerCase().includes(q)) return false;
    if (filterCat && m.category !== filterCat) return false;
    if (filterStatus && getMedicineStatus(m) !== filterStatus) return false;
    return true;
  }).sort((a, b) => {
    const order = { Expired: 0, Critical: 1, Low: 2, 'In Stock': 3 };
    return order[getMedicineStatus(a)] - order[getMedicineStatus(b)];
  });

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'inventory', label: 'Inventory', icon: '💊' },
    { id: 'reorder',   label: 'Reorder List', icon: '🔁' },
    { id: 'add',       label: 'Add Medicine', icon: '➕' },
  ];

  return React.createElement('div', { className: 'min-h-screen bg-gray-50 text-gray-900' },
    React.createElement(Toast, { toasts, removeToast }),

    // ── Sidebar ──
    React.createElement('div', { className: 'fixed inset-y-0 left-0 w-56 bg-white border-r border-gray-100 flex flex-col z-20 shadow-sm' },
      React.createElement('div', { className: 'px-5 py-5 border-b border-gray-100' },
        React.createElement('div', { className: 'flex items-center gap-2' },
          React.createElement('span', { className: 'text-2xl' }, '💊'),
          React.createElement('div', null,
            React.createElement('p', { className: 'font-bold text-gray-900 leading-none text-sm' }, 'PharmaFlow'),
            React.createElement('p', { className: 'text-xs text-gray-400 mt-0.5' }, 'Inventory System'),
          ),
        ),
      ),
      React.createElement('nav', { className: 'flex-1 px-3 py-4 space-y-1' },
        navItems.map(item =>
          React.createElement('button', {
            key: item.id,
            onClick: () => { setActiveTab(item.id); if (item.id !== 'add') setEditData(null); },
            className: `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors
              ${activeTab === item.id
                ? 'bg-emerald-50 text-emerald-700 font-semibold'
                : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'}`,
          },
            React.createElement('span', { className: 'text-base' }, item.icon),
            item.label,
            item.id === 'reorder' && stats.critical + stats.expired > 0 &&
              React.createElement('span', { className: 'ml-auto bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold' },
                stats.critical + stats.expired),
          )
        ),
      ),
      React.createElement('div', { className: 'px-4 py-4 border-t border-gray-100' },
        React.createElement('p', { className: 'text-xs text-gray-400' }, 'Last check:'),
        React.createElement('p', { className: 'text-xs text-gray-500 font-medium' }, lastChecked || 'Checking…'),
      ),
    ),

    // ── Main content ──
    React.createElement('div', { className: 'ml-56 p-6' },

      // Header
      React.createElement('div', { className: 'flex items-center justify-between mb-6' },
        React.createElement('div', null,
          React.createElement('h1', { className: 'text-xl font-bold text-gray-900' },
            navItems.find(n => n.id === activeTab)?.icon + ' ' +
            navItems.find(n => n.id === activeTab)?.label),
          React.createElement('p', { className: 'text-xs text-gray-400 mt-0.5' },
            new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })),
        ),
        React.createElement('button', {
          onClick: () => setActiveTab('add'),
          className: 'flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl transition-colors',
        }, '➕ Add Medicine'),
      ),

      // ── Dashboard tab ──
      activeTab === 'dashboard' && React.createElement('div', null,
        React.createElement('div', { className: 'grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6' },
          React.createElement(MetricCard, { label: 'Total Medicines', value: stats.total,    icon: '💊', color: 'blue' }),
          React.createElement(MetricCard, { label: 'In Stock',        value: stats.inStock,  icon: '✅', color: 'green' }),
          React.createElement(MetricCard, { label: 'Low Stock',       value: stats.low,      icon: '⚡', color: 'yellow' }),
          React.createElement(MetricCard, { label: 'Critical',        value: stats.critical, icon: '⚠️', color: 'orange' }),
          React.createElement(MetricCard, { label: 'Expired',         value: stats.expired,  icon: '🔴', color: 'red' }),
        ),
        React.createElement(ExpiryAlerts, { medicines }),
        React.createElement('h2', { className: 'text-sm font-semibold text-gray-700 mb-3' }, 'Recent inventory (all items)'),
        React.createElement(MedicineTable, { medicines: filtered.slice(0, 10), onEdit: m => { setEditData(m); setActiveTab('add'); }, onDelete: handleDelete }),
      ),

      // ── Inventory tab ──
      activeTab === 'inventory' && React.createElement('div', null,
        React.createElement('div', { className: 'flex flex-wrap gap-3 mb-4' },
          React.createElement('input', {
            type: 'text', value: search, placeholder: 'Search medicines…',
            onChange: e => setSearch(e.target.value),
            className: 'border border-gray-200 rounded-xl px-4 py-2 text-sm flex-1 min-w-48 focus:outline-none focus:ring-2 focus:ring-emerald-400',
          }),
          React.createElement('select', {
            value: filterCat, onChange: e => setFilterCat(e.target.value),
            className: 'border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400',
          },
            React.createElement('option', { value: '' }, 'All categories'),
            CATEGORIES.map(c => React.createElement('option', { key: c, value: c }, c)),
          ),
          React.createElement('select', {
            value: filterStatus, onChange: e => setFilterStatus(e.target.value),
            className: 'border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400',
          },
            React.createElement('option', { value: '' }, 'All statuses'),
            ['In Stock', 'Low', 'Critical', 'Expired'].map(s =>
              React.createElement('option', { key: s, value: s }, s)),
          ),
          React.createElement('button', {
            onClick: () => { setSearch(''); setFilterCat(''); setFilterStatus(''); },
            className: 'px-3 py-2 text-sm text-gray-500 border border-gray-200 rounded-xl hover:bg-gray-50',
          }, '✕ Clear'),
        ),
        React.createElement('p', { className: 'text-xs text-gray-400 mb-3' }, `Showing ${filtered.length} of ${medicines.length} medicines`),
        React.createElement(MedicineTable, { medicines: filtered, onEdit: m => { setEditData(m); setActiveTab('add'); }, onDelete: handleDelete }),
      ),

      // ── Reorder tab ──
      activeTab === 'reorder' && React.createElement('div', null,
        React.createElement('p', { className: 'text-sm text-gray-500 mb-4' },
          'Auto-generated list of medicines with Critical or Expired status. Review and place orders with your supplier.'),
        React.createElement(ReorderList, { medicines, onSendAlert: handleSendAlert, alertLoading }),
      ),

      // ── Add / Edit tab ──
      activeTab === 'add' && React.createElement('div', { className: 'max-w-2xl' },
        React.createElement(MedicineForm, {
          editData,
          onSave: handleSave,
          onCancel: () => { setEditData(null); setActiveTab('inventory'); },
        }),
      ),
    ),
  );
}

// ─── LoginPage component ──────────────────────────────────────────────────────
const AUTH_KEY = 'pharmaflow_auth';
const DEMO_USERS = [
  { username: 'admin', password: 'admin123', role: 'Admin', name: 'Admin User' },
  { username: 'pharmacist', password: 'pharma123', role: 'Pharmacist', name: 'Dr. Priya Sharma' },
];

function LoginPage({ onLogin }) {
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [showPass, setShowPass] = React.useState(false);
  const [error, setError]       = React.useState('');
  const [loading, setLoading]   = React.useState(false);
  const [shake, setShake]       = React.useState(false);

  function handleSubmit(e) {
    if (e && e.preventDefault) e.preventDefault();
    setError('');
    setLoading(true);
    setTimeout(() => {
      const user = DEMO_USERS.find(u => u.username === username.trim() && u.password === password);
      if (user) {
        localStorage.setItem(AUTH_KEY, JSON.stringify({ ...user, loginTime: Date.now() }));
        onLogin(user);
      } else {
        setError('Invalid username or password. Please try again.');
        setShake(true);
        setTimeout(() => setShake(false), 500);
      }
      setLoading(false);
    }, 700);
  }

  return React.createElement('div', {
    style: {
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #064e3b 0%, #065f46 40%, #047857 70%, #059669 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: "'Segoe UI', system-ui, sans-serif",
      padding: '24px',
      position: 'relative',
      overflow: 'hidden',
    }
  },
    // Background decorative circles
    React.createElement('div', { style: { position: 'absolute', top: '-80px', right: '-80px', width: '320px', height: '320px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)', pointerEvents: 'none' } }),
    React.createElement('div', { style: { position: 'absolute', bottom: '-100px', left: '-60px', width: '400px', height: '400px', borderRadius: '50%', background: 'rgba(255,255,255,0.04)', pointerEvents: 'none' } }),
    React.createElement('div', { style: { position: 'absolute', top: '50%', left: '-120px', width: '250px', height: '250px', borderRadius: '50%', background: 'rgba(255,255,255,0.03)', pointerEvents: 'none' } }),

    // Card
    React.createElement('div', {
      style: {
        background: 'white',
        borderRadius: '24px',
        boxShadow: '0 25px 60px rgba(0,0,0,0.3)',
        width: '100%',
        maxWidth: '420px',
        padding: '48px 40px',
        animation: shake ? 'shake 0.4s ease' : 'slideUp 0.4s ease',
        position: 'relative',
        zIndex: 1,
      }
    },
      // Logo & title
      React.createElement('div', { style: { textAlign: 'center', marginBottom: '36px' } },
        React.createElement('div', {
          style: {
            width: '72px', height: '72px', borderRadius: '20px',
            background: 'linear-gradient(135deg, #059669, #047857)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '32px', margin: '0 auto 16px', boxShadow: '0 8px 24px rgba(5,150,105,0.35)',
          }
        }, '💊'),
        React.createElement('h1', { style: { fontSize: '26px', fontWeight: '800', color: '#064e3b', margin: '0 0 6px', letterSpacing: '-0.5px' } }, 'PharmaFlow'),
        React.createElement('p', { style: { fontSize: '14px', color: '#6b7280', margin: 0 } }, 'Medicine Inventory Alert System'),
      ),

      // Error message
      error && React.createElement('div', {
        style: {
          background: '#fef2f2', border: '1px solid #fca5a5', color: '#b91c1c',
          borderRadius: '10px', padding: '10px 14px', fontSize: '13px',
          marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px',
        }
      }, React.createElement('span', null, '⚠️'), error),

      // Username field
      React.createElement('div', { style: { marginBottom: '16px' } },
        React.createElement('label', { style: { display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' } }, 'Username'),
        React.createElement('input', {
          type: 'text',
          value: username,
          onChange: e => { setUsername(e.target.value); setError(''); },
          onKeyDown: e => e.key === 'Enter' && handleSubmit(),
          placeholder: 'Enter your username',
          autoFocus: true,
          style: {
            width: '100%', padding: '11px 14px', border: '1.5px solid #d1d5db',
            borderRadius: '10px', fontSize: '14px', color: '#111827',
            outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.2s',
            background: '#f9fafb',
          },
          onFocus: e => e.target.style.borderColor = '#059669',
          onBlur: e => e.target.style.borderColor = '#d1d5db',
        }),
      ),

      // Password field
      React.createElement('div', { style: { marginBottom: '24px' } },
        React.createElement('label', { style: { display: 'block', fontSize: '13px', fontWeight: '600', color: '#374151', marginBottom: '6px' } }, 'Password'),
        React.createElement('div', { style: { position: 'relative' } },
          React.createElement('input', {
            type: showPass ? 'text' : 'password',
            value: password,
            onChange: e => { setPassword(e.target.value); setError(''); },
            onKeyDown: e => e.key === 'Enter' && handleSubmit(),
            placeholder: 'Enter your password',
            style: {
              width: '100%', padding: '11px 44px 11px 14px', border: '1.5px solid #d1d5db',
              borderRadius: '10px', fontSize: '14px', color: '#111827',
              outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.2s',
              background: '#f9fafb',
            },
            onFocus: e => e.target.style.borderColor = '#059669',
            onBlur: e => e.target.style.borderColor = '#d1d5db',
          }),
          React.createElement('button', {
            onClick: () => setShowPass(!showPass),
            type: 'button',
            style: {
              position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
              background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af',
              fontSize: '16px', padding: '4px', lineHeight: 1,
            }
          }, showPass ? '🙈' : '👁️'),
        ),
      ),

      // Login button
      React.createElement('button', {
        onClick: handleSubmit,
        disabled: loading || !username || !password,
        style: {
          width: '100%', padding: '13px',
          background: loading || !username || !password
            ? '#d1d5db'
            : 'linear-gradient(135deg, #059669, #047857)',
          color: loading || !username || !password ? '#9ca3af' : 'white',
          border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: '700',
          cursor: loading || !username || !password ? 'not-allowed' : 'pointer',
          transition: 'all 0.2s', letterSpacing: '0.3px',
          boxShadow: loading || !username || !password ? 'none' : '0 4px 14px rgba(5,150,105,0.4)',
        }
      }, loading
        ? React.createElement('span', { style: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' } },
            React.createElement('span', { style: { width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.7s linear infinite' } }),
            'Signing in…'
          )
        : 'Sign In →'
      ),

      // Demo credentials hint
      React.createElement('div', { style: { marginTop: '28px', padding: '14px', background: '#f0fdf4', borderRadius: '10px', border: '1px solid #bbf7d0' } },
        React.createElement('p', { style: { fontSize: '11px', fontWeight: '700', color: '#065f46', margin: '0 0 8px', textTransform: 'uppercase', letterSpacing: '0.5px' } }, '🔑 Demo Credentials'),
        React.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
          DEMO_USERS.map(u =>
            React.createElement('button', {
              key: u.username,
              onClick: () => { setUsername(u.username); setPassword(u.password); setError(''); },
              style: {
                textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer',
                fontSize: '12px', color: '#047857', padding: '2px 0', fontFamily: 'monospace',
              }
            }, `${u.role}: ${u.username} / ${u.password}`)
          )
        ),
      ),

      React.createElement('p', { style: { textAlign: 'center', fontSize: '12px', color: '#9ca3af', margin: '20px 0 0' } },
        'PharmaFlow v1.0 — Secure Inventory Management'),
    ),

    // CSS animations
    React.createElement('style', null, `
      @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
      @keyframes shake { 0%,100%{transform:translateX(0)} 20%,60%{transform:translateX(-8px)} 40%,80%{transform:translateX(8px)} }
      @keyframes spin { to { transform: rotate(360deg); } }
    `),
  );
}

// ─── Mount ────────────────────────────────────────────────────────────────────
function AppWithAuth() {
  const stored = (() => { try { return JSON.parse(localStorage.getItem(AUTH_KEY)); } catch { return null; } })();
  const [currentUser, setCurrentUser] = React.useState(stored);

  function handleLogin(user) { setCurrentUser(user); }
  function handleLogout() { localStorage.removeItem(AUTH_KEY); setCurrentUser(null); }

  if (!currentUser) return React.createElement(LoginPage, { onLogin: handleLogin });

  // Inject user info + logout into App by wrapping it
  return React.createElement(AppWithUser, { user: currentUser, onLogout: handleLogout });
}

// Thin wrapper that passes user/logout context into the existing App
function AppWithUser({ user, onLogout }) {
  // Re-use existing App but overlay a user badge in the header
  // We do this by rendering App and appending a fixed top-right user bar
  return React.createElement(React.Fragment, null,
    React.createElement(App),
    React.createElement('div', {
      style: {
        position: 'fixed', top: '14px', right: '80px', zIndex: 100,
        display: 'flex', alignItems: 'center', gap: '10px',
        background: 'white', borderRadius: '12px', boxShadow: '0 2px 12px rgba(0,0,0,0.1)',
        padding: '7px 14px', border: '1px solid #e5e7eb',
      }
    },
      React.createElement('div', {
        style: {
          width: '30px', height: '30px', borderRadius: '50%',
          background: 'linear-gradient(135deg, #059669, #047857)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'white', fontSize: '13px', fontWeight: '700', flexShrink: 0,
        }
      }, user.name.charAt(0)),
      React.createElement('div', null,
        React.createElement('p', { style: { margin: 0, fontSize: '12px', fontWeight: '600', color: '#111827', lineHeight: 1.2 } }, user.name),
        React.createElement('p', { style: { margin: 0, fontSize: '11px', color: '#6b7280', lineHeight: 1.2 } }, user.role),
      ),
      React.createElement('button', {
        onClick: onLogout,
        title: 'Sign out',
        style: {
          background: '#fef2f2', border: '1px solid #fca5a5', color: '#b91c1c',
          borderRadius: '8px', padding: '4px 10px', fontSize: '11px', fontWeight: '600',
          cursor: 'pointer', marginLeft: '4px',
        }
      }, 'Sign out'),
    ),
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(React.createElement(AppWithAuth));
