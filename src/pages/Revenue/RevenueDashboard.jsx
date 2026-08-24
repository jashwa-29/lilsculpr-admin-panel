import React, { useEffect, useState, useCallback } from 'react';
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend
} from 'recharts';
import api from '../../api/axios';
import { MONTHS } from '../../utils/constants';

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = [CURRENT_YEAR - 2, CURRENT_YEAR - 1, CURRENT_YEAR, CURRENT_YEAR + 1];

const formatINR = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

const TABS = [
  { key: 'overview', label: '📊 Monthly Overview' },
  { key: 'trends', label: '📈 Trends' },
  { key: 'monthly', label: '📋 Detailed Breakdown' },
];

const Card = ({ title, right, children, className = '' }) => (
  <div className={`card p-5 ${className}`}>
    <div className="flex items-center justify-between mb-4">
      <h4 className="font-nunito font-bold text-secondary text-sm">{title}</h4>
      {right}
    </div>
    {children}
  </div>
);

export const RevenueDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedMonth, setSelectedMonth] = useState(MONTHS[new Date().getMonth()]);
  const [selectedYear, setSelectedYear] = useState(CURRENT_YEAR);

  const fetchRevenueData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(
        `/fee-payment/revenue/detailed?month=${encodeURIComponent(selectedMonth)}&year=${selectedYear}`
      );
      if (response.data?.success) {
        setData(response.data.data);
      } else {
        setError(response.data?.error || 'Failed to load revenue data');
      }
    } catch (err) {
      console.error('Revenue fetch error:', err);
      setError(err.response?.data?.error || 'Failed to load revenue data');
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    fetchRevenueData();
  }, [fetchRevenueData]);

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ['Month', 'Year', 'Total', 'Paid', 'Pending', 'Collection Rate', 'Revenue'],
      ...data.monthlyTrends.map((t) => [
        t.month, t.year, t.total, t.paid, t.pending, `${t.collectionRate}%`, t.revenue,
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `revenue-report-${selectedMonth}-${selectedYear}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted">Loading revenue data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card p-10 text-center">
        <div className="text-4xl mb-3">⚠️</div>
        <p className="text-red-600 font-semibold mb-4">{error}</p>
        <button
          onClick={fetchRevenueData}
          className="px-4 py-2 bg-primary hover:bg-primary-dark text-white font-bold rounded-lg transition-colors"
        >
          🔄 Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { selectedMonth: monthData, allTime, students, monthlyTrends } = data;

  const collectionRate = Math.min(monthData.collectionRate, 100);
  const progressColor =
    collectionRate >= 80 ? 'bg-green-500' : collectionRate >= 50 ? 'bg-yellow-500' : 'bg-red-500';

  const overviewCards = [
    { label: 'Total Students', value: monthData.totalStudents, sub: 'This month', color: 'text-secondary', icon: '👥', accent: 'border-l-indigo-400' },
    { label: 'Paid', value: monthData.paid, sub: `${monthData.collectionRate}% collection rate`, color: 'text-green-600', icon: '✅', accent: 'border-l-green-500' },
    { label: 'Pending', value: monthData.pending, sub: 'Need to follow up', color: 'text-yellow-600', icon: '⏳', accent: 'border-l-yellow-500' },
    { label: 'Revenue Collected', value: formatINR(monthData.revenue), sub: 'Total collected', color: 'text-primary', icon: '💰', accent: 'border-l-purple-500' },
    { label: 'To Be Collected', value: formatINR(monthData.pendingAmount), sub: `From ${monthData.pending} pending students`, color: 'text-red-600', icon: '📥', accent: 'border-l-red-500' },
  ];

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* ─── HEADER ─────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-nunito font-extrabold text-xl text-secondary">💰 Revenue & Fee Collection</h2>
          <p className="text-xs text-muted">Track your monthly fee collections and revenue</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-white border-2 border-border rounded-lg overflow-hidden">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-2 text-sm font-semibold text-secondary bg-white focus:outline-none"
            >
              {MONTHS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="px-3 py-2 text-sm font-semibold text-secondary bg-white focus:outline-none border-l-2 border-border"
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <button
            onClick={fetchRevenueData}
            title="Refresh data"
            className="w-10 h-10 flex items-center justify-center bg-white border-2 border-border rounded-lg text-muted hover:text-primary hover:border-primary transition-colors"
          >
            🔄
          </button>
        </div>
      </div>

      {/* ─── MONTH OVERVIEW CARDS ───────────────────────── */}
      <div className="card p-5">
        <span className="inline-flex items-center gap-2 bg-purple-100 text-purple-700 px-4 py-1.5 rounded-full font-semibold text-xs mb-4">
          📅 {monthData.month} {monthData.year}
        </span>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
          {overviewCards.map((card) => (
            <div key={card.label} className={`bg-gray-50 border border-gray-100 border-l-4 ${card.accent} rounded-lg p-4`}>
              <div className="flex items-center gap-3">
                <span className="text-xl">{card.icon}</span>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-muted uppercase tracking-wider">{card.label}</div>
                  <div className={`font-nunito text-lg font-extrabold leading-tight truncate ${card.color}`}>{card.value}</div>
                  <div className="text-[11px] text-muted truncate">{card.sub}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ─── PROGRESS BAR ──────────────────────────────── */}
        <div className="mt-5">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-semibold text-secondary">Collection Progress</span>
            <span className="font-nunito font-extrabold text-base">{monthData.collectionRate}%</span>
          </div>
          <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${progressColor} transition-all duration-700`}
              style={{ width: `${collectionRate}%` }}
            >
              <span className="flex items-center justify-end h-full pr-2 text-[10px] font-bold text-white leading-none">
                {monthData.paid}/{monthData.totalStudents}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap justify-between mt-1.5 text-xs text-muted">
            <span className="text-yellow-600 font-semibold">⚠️ {monthData.pending} students yet to pay</span>
            <span className="font-semibold">{formatINR(monthData.pendingAmount)} pending collection</span>
          </div>
        </div>
      </div>

      {/* ─── TABS ───────────────────────────────────────── */}
      <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-xl border border-border w-fit">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              activeTab === tab.key
                ? 'bg-primary text-white shadow-sm'
                : 'text-muted hover:bg-orange-50 hover:text-primary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ─── OVERVIEW TAB ───────────────────────────────── */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="card p-5">
              <h4 className="font-nunito font-bold text-secondary text-sm mb-3">Fee Status</h4>
              {[
                { label: 'Paid', value: monthData.paid, color: 'bg-green-500', pct: monthData.totalStudents ? (monthData.paid / monthData.totalStudents) * 100 : 0 },
                { label: 'Pending', value: monthData.pending, color: 'bg-yellow-500', pct: monthData.totalStudents ? (monthData.pending / monthData.totalStudents) * 100 : 0 },
              ].map((b) => (
                <div key={b.label} className="mb-3 last:mb-0">
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="font-semibold text-secondary">
                      <span className={`inline-block w-2.5 h-2.5 rounded-full ${b.color} mr-2`} />{b.label}
                    </span>
                    <span className="font-nunito font-extrabold text-lg">{b.value}</span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${b.color}`} style={{ width: `${Math.min(b.pct, 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>

            <div className="card p-5">
              <h4 className="font-nunito font-bold text-secondary text-sm mb-3">Amount Summary</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { label: 'Collected', value: formatINR(monthData.revenue), sub: `from ${monthData.paid} students`, cls: 'border-t-green-500' },
                  { label: 'Pending Collection', value: formatINR(monthData.pendingAmount), sub: `from ${monthData.pending} students`, cls: 'border-t-red-500' },
                  { label: 'Total Monthly Fee', value: formatINR(monthData.revenue + monthData.pendingAmount), sub: `${monthData.totalStudents} students`, cls: 'border-t-purple-500' },
                ].map((c) => (
                  <div key={c.label} className={`bg-gray-50 border-t-4 ${c.cls} rounded-lg p-3 text-center`}>
                    <div className="text-[11px] font-bold text-muted uppercase tracking-wider">{c.label}</div>
                    <div className="font-nunito font-extrabold text-lg mt-0.5">{c.value}</div>
                    <div className="text-[11px] text-muted">{c.sub}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ─── QUICK ACTIONS ───────────────────────────── */}
          <div className="card p-4 flex flex-wrap gap-3">
            <button
              onClick={() => (window.location.href = '/fees')}
              className="px-4 py-2.5 bg-primary hover:bg-primary-dark text-white text-sm font-bold rounded-lg transition-colors shadow-sm"
            >
              📲 Send Reminders to {monthData.pending} Pending Students
            </button>
            <button
              onClick={exportCsv}
              className="px-4 py-2.5 bg-white border-2 border-border text-secondary text-sm font-bold rounded-lg hover:border-primary hover:text-primary transition-colors"
            >
              📥 Export Report (CSV)
            </button>
          </div>
        </div>
      )}

      {/* ─── TRENDS TAB ─────────────────────────────────── */}
      {activeTab === 'trends' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card title="Monthly Revenue Trend" className="lg:col-span-2">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e8e4f0" />
                  <XAxis dataKey="shortMonth" />
                  <YAxis tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                  <Tooltip formatter={(value) => formatINR(value)} />
                  <Legend />
                  <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#f97316" fill="#f97316" fillOpacity={0.25} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card title="Paid vs Pending">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e8e4f0" />
                  <XAxis dataKey="shortMonth" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="paid" name="Paid" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="pending" name="Pending" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card title="Collection Rate Trend">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e8e4f0" />
                  <XAxis dataKey="shortMonth" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip formatter={(value) => `${value}%`} />
                  <Legend />
                  <Line type="monotone" dataKey="collectionRate" name="Collection Rate" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* ─── DETAILED BREAKDOWN TAB ─────────────────────── */}
      {activeTab === 'monthly' && (
        <Card
          title="Monthly Fee Collection Breakdown"
          right={
            <button
              onClick={exportCsv}
              className="text-xs font-bold px-3 py-1.5 bg-white border-2 border-border rounded-lg text-muted hover:border-primary hover:text-primary transition-colors"
            >
              📥 Export CSV
            </button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] font-bold text-muted uppercase tracking-wider border-b border-gray-100">
                  <th className="px-4 py-3">Month</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Paid</th>
                  <th className="px-4 py-3">Pending</th>
                  <th className="px-4 py-3">Collection Rate</th>
                  <th className="px-4 py-3">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {monthlyTrends.map((m, i) => (
                  <tr key={i} className="hover:bg-orange-50/40 border-b border-gray-50 transition-colors">
                    <td className="px-4 py-3 font-semibold">{m.month} {m.year}</td>
                    <td className="px-4 py-3">{m.total}</td>
                    <td className="px-4 py-3 text-green-600 font-medium">{m.paid}</td>
                    <td className="px-4 py-3 text-yellow-600 font-medium">{m.pending}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                        m.collectionRate >= 80 ? 'bg-green-100 text-green-700'
                        : m.collectionRate >= 50 ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-red-100 text-red-700'
                      }`}>
                        {m.collectionRate}%
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-primary">{formatINR(m.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
};