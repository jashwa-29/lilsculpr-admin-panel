// File: lilsculpr-admin-panel/src/pages/Payments/Payments.jsx

import React, { useEffect, useState, useMemo } from 'react';
import api from '../../api/axios';
import { Table, StatusPill, Modal, Button } from '../../components/common';

const MONTH_ORDER = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const formatINR = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;
const fmtDate = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
const safeText = (v) => {
  if (v == null) return '—';
  if (typeof v === 'string' || typeof v === 'number') return v;
  return v?._id || v?.id || String(v);
};

export const Payments = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Paid');
  const [monthFilter, setMonthFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/fee-payment/all');
      if (res.data?.success) setRecords(res.data.data || []);
      else setError(res.data?.error || 'Failed to load payments.');
    } catch (e) {
      console.error('Load payments error:', e);
      setError('Failed to load payments. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const months = useMemo(
    () => [...new Set(records.map((r) => r.month))].sort((a, b) => MONTH_ORDER.indexOf(a) - MONTH_ORDER.indexOf(b)),
    [records]
  );
  const years = useMemo(() => [...new Set(records.map((r) => String(r.year)))].sort((a, b) => b - a), [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (monthFilter !== 'all' && r.month !== monthFilter) return false;
      if (yearFilter !== 'all' && String(r.year) !== yearFilter) return false;
      if (q) {
        const haystack = [
          r.childName, r.parentName, r.enrollmentId, r.contact1, r.email,
          r.razorpayPaymentId, r.razorpayOrderId, r.notes
        ].filter(Boolean).join(' ').toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [records, search, statusFilter, monthFilter, yearFilter]);

  const stats = useMemo(() => {
    let collected = 0, pending = 0, paidCount = 0, pendingCount = 0;
    const studentSet = new Set();
    filtered.forEach((r) => {
      studentSet.add(safeText(r.studentId));
      const amt = Number(r.amount) || 0;
      if (r.status === 'Paid') { collected += amt; paidCount++; }
      else { pending += amt; pendingCount++; }
    });
    return { collected, pending, paidCount, pendingCount, students: studentSet.size };
  }, [filtered]);

  const handleDelete = async (record) => {
    if (!window.confirm(`Delete this payment record?\n${record.childName} · ${record.month} ${record.year} · ${formatINR(record.amount)}`)) return;
    setDeleting(true);
    try {
      await api.delete(`/fee-payment/${record._id}`);
      setSelected(null);
      await load();
    } catch (e) {
      console.error('Delete payment error:', e);
      alert('Failed to delete payment record.');
    } finally {
      setDeleting(false);
    }
  };

  const exportCSV = () => {
    const headers = ['Student', 'Parent', 'Enrollment ID', 'Contact', 'Email', 'Month', 'Year', 'Amount', 'Status', 'Payment Method', 'Paid On', 'Order ID', 'Payment ID', 'Notes', 'Created At'];
    const rows = filtered.map((r) => [
      r.childName, r.parentName, r.enrollmentId, r.contact1, r.email,
      r.month, r.year, r.amount, r.status, r.paymentMethod || '',
      r.paidAt || '', r.razorpayOrderId || '', r.razorpayPaymentId || '',
      (r.notes || '').replace(/\n/g, ' '), r.createdAt || ''
    ]);
    const csv = [headers, ...rows].map((row) => row.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payments_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectClass = (active) =>
    `px-4 py-2 rounded-full text-sm font-bold border-2 transition-colors ${
      active ? 'bg-secondary text-white border-secondary' : 'bg-white text-muted border-gray-200 hover:border-secondary hover:text-secondary'
    }`;

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* ─── HEADER ACTIONS ─────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-nunito text-xl font-extrabold text-secondary">All Payments</h3>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={exportCSV}>⬇ Export CSV</Button>
          <Button variant="primary" size="sm" onClick={load}>↻ Refresh</Button>
        </div>
      </div>

      {/* ─── STATS ───────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="text-xs font-bold text-muted uppercase tracking-wider">Payments</div>
          <div className="font-nunito text-2xl font-black text-secondary mt-1">{filtered.length}</div>
          <div className="text-xs text-muted mt-1">{stats.paidCount} paid · {stats.pendingCount} pending</div>
        </div>
        <div className="card p-4">
          <div className="text-xs font-bold text-muted uppercase tracking-wider">Collected</div>
          <div className="font-nunito text-2xl font-black text-green-700 mt-1">{formatINR(stats.collected)}</div>
          <div className="text-xs text-muted mt-1">{stats.paidCount} records</div>
        </div>
        <div className="card p-4">
          <div className="text-xs font-bold text-muted uppercase tracking-wider">Outstanding</div>
          <div className="font-nunito text-2xl font-black text-red-600 mt-1">{formatINR(stats.pending)}</div>
          <div className="text-xs text-muted mt-1">{stats.pendingCount} records</div>
        </div>
        <div className="card p-4">
          <div className="text-xs font-bold text-muted uppercase tracking-wider">Students</div>
          <div className="font-nunito text-2xl font-black text-purple-700 mt-1">{stats.students}</div>
          <div className="text-xs text-muted mt-1">across filtered records</div>
        </div>
      </div>

      {/* ─── FILTERS ─────────────────────────────────────── */}
      <div className="card p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 Search name, enrollment, contact, payment ID…"
            className="flex-1 min-w-[220px] border-2 border-gray-200 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-secondary transition-colors"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border-2 border-gray-200 rounded-lg px-3 py-2 text-sm font-semibold text-secondary focus:outline-none focus:border-secondary"
          >
            <option value="all">All Status</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
          </select>
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="border-2 border-gray-200 rounded-lg px-3 py-2 text-sm font-semibold text-secondary focus:outline-none focus:border-secondary"
          >
            <option value="all">All Months</option>
            {months.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="border-2 border-gray-200 rounded-lg px-3 py-2 text-sm font-semibold text-secondary focus:outline-none focus:border-secondary"
          >
            <option value="all">All Years</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="flex gap-2 flex-wrap">
          {[
            { key: 'all', label: `All (${records.length})` },
            { key: 'Paid', label: `Paid (${records.filter(r => r.status === 'Paid').length})` },
            { key: 'Pending', label: `Pending (${records.filter(r => r.status === 'Pending').length})` },
          ].map((f) => (
            <button key={f.key} onClick={() => setStatusFilter(f.key)} className={selectClass(statusFilter === f.key)}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* ─── TABLE ───────────────────────────────────────── */}
      {error && <div className="card p-4 text-red-600 text-sm font-semibold">{error}</div>}
      <div className="card overflow-hidden">
        <Table
          columns={[
            { key: 'student', title: 'Student' },
            { key: 'month', title: 'Month' },
            { key: 'amount', title: 'Amount' },
            { key: 'status', title: 'Status' },
            { key: 'method', title: 'Method' },
            { key: 'paidOn', title: 'Paid On' },
            { key: 'paymentId', title: 'Payment ID' },
            { key: 'action', title: 'Action' },
          ]}
          data={filtered}
          isLoading={loading}
          emptyMessage="No payment records found."
          renderRow={(r) => (
            <tr key={r._id} className="hover:bg-slate-50 border-b border-slate-50 last:border-b-0 transition-colors">
              <td className="px-4 py-3">
                <div className="font-semibold text-sm">{r.childName}</div>
                <div className="text-xs text-muted">{r.enrollmentId}</div>
              </td>
              <td className="px-4 py-3 text-sm whitespace-nowrap">
                <span className="font-semibold">{r.month}</span> {r.year}
              </td>
              <td className="px-4 py-3 text-sm font-bold">{formatINR(r.amount)}</td>
              <td className="px-4 py-3">
                <StatusPill variant={r.status === 'Paid' ? 'green' : 'red'}>{r.status}</StatusPill>
              </td>
              <td className="px-4 py-3 text-xs text-muted">{r.paymentMethod || '—'}</td>
              <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">{fmtDate(r.paidAt)}</td>
              <td className="px-4 py-3 text-xs font-mono">{r.razorpayPaymentId || '—'}</td>
              <td className="px-4 py-3 whitespace-nowrap">
                <button
                  onClick={() => setSelected(r)}
                  className="text-xs font-bold px-2.5 py-1.5 border-2 border-gray-200 text-muted hover:border-blue-500 hover:text-blue-600 rounded-lg transition-colors mr-1"
                >
                  👁 View
                </button>
                <button
                  onClick={() => handleDelete(r)}
                  disabled={deleting}
                  className="text-xs font-bold px-2.5 py-1.5 border-2 border-gray-200 text-muted hover:border-red-500 hover:text-red-600 rounded-lg transition-colors"
                >
                  🗑
                </button>
              </td>
            </tr>
          )}
        />
      </div>

      {/* ─── DETAIL MODAL ────────────────────────────────── */}
      <Modal
        isOpen={!!selected}
        onClose={() => setSelected(null)}
        title={`${selected?.childName || 'Payment'} — Details`}
        subtitle={selected ? `${selected.enrollmentId} · ${selected.month} ${selected.year}` : ''}
        maxWidth="max-w-2xl"
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Student Name" value={selected.childName} />
              <Field label="Parent / Guardian" value={selected.parentName} />
              <Field label="Enrollment ID" value={selected.enrollmentId} />
              <Field label="Contact" value={selected.contact1} />
              <Field label="Email" value={selected.email || '—'} />
              <Field label="Amount" value={formatINR(selected.amount)} />
              <Field label="Status" value={selected.status} badge />
              <Field label="Payment Method" value={selected.paymentMethod || '—'} />
              <Field label="Month / Year" value={`${selected.month} ${selected.year}`} />
              <Field label="Paid On" value={fmtDate(selected.paidAt)} />
              <Field label="Razorpay Order ID" value={selected.razorpayOrderId || '—'} mono />
              <Field label="Razorpay Payment ID" value={selected.razorpayPaymentId || '—'} mono />
            </div>
            <div>
              <div className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Notes</div>
              <div className="text-sm bg-gray-50 rounded-lg p-3">{selected.notes || '—'}</div>
            </div>
            <div className="flex justify-between items-center text-xs text-muted">
              <span>Record created: {fmtDate(selected.createdAt)}</span>
              <span>Student ID: {safeText(selected.studentId)}</span>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="danger" size="sm" onClick={() => handleDelete(selected)} disabled={deleting}>
                🗑 Delete Record
              </Button>
              <Button variant="outline" size="sm" onClick={() => setSelected(null)}>Close</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

const Field = ({ label, value, mono = false, badge = false }) => (
  <div>
    <div className="text-xs font-bold text-muted uppercase tracking-wider mb-1">{label}</div>
    {badge ? (
      <StatusPill variant={value === 'Paid' ? 'green' : 'red'}>{value}</StatusPill>
    ) : (
      <div className={`text-sm font-semibold break-all ${mono ? 'font-mono text-xs' : ''}`}>{safeText(value)}</div>
    )}
  </div>
);
