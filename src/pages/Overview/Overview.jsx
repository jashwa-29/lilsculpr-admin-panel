// File: lilsculpr-admin-panel/src/pages/Overview/Overview.jsx

import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { StatsCard, Button } from '../../components/common';
import { BatchSummary } from './BatchSummary';
import { fetchStudents } from '../../store/slices/studentSlice';
import { fetchBatches } from '../../store/slices/batchSlice';
import { fetchFeesOverview } from '../../store/slices/feeSlice';
import { FEES_MONTHLY } from '../../utils/constants';

const formatINR = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

export const Overview = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { list: students, isLoading: studentsLoading } = useSelector((state) => state.students);
  const { batches, isLoading: batchesLoading } = useSelector((state) => state.batches);
  const { overview: feesOverview, isLoading: feesLoading } = useSelector((state) => state.fees);

  useEffect(() => {
    dispatch(fetchStudents());
    dispatch(fetchBatches());
    dispatch(fetchFeesOverview());
  }, [dispatch]);

  const isLoading = studentsLoading || batchesLoading || feesLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // Only count active and paused students
  const validStudents = students.filter(s => s.status === 'active' || s.status === 'paused');
  const offline = validStudents.filter(s => s.classType === 'offline');
  const online = validStudents.filter(s => s.classType === 'online');

  // ─── Fee data from the fees overview endpoint ───────────
  const month = feesOverview?.currentMonth || {};
  const allTimePaid = feesOverview?.paid || { total: 0, count: 0 };
  const allTimePending = feesOverview?.pending || { total: 0, count: 0 };

  const monthRevenue = month.revenue || 0;
  const monthPendingAmount = month.pendingAmount || 0;
  const monthTotal = month.totalStudents || 0;
  const monthPaid = month.paid || 0;
  const monthPending = month.pending || 0;
  const collectionRate = Math.min(month.collectionRate || 0, 100);

  const totalMonthlyFee = monthRevenue + monthPendingAmount;
  const progressColor =
    collectionRate >= 80 ? 'bg-green-500' : collectionRate >= 50 ? 'bg-yellow-500' : 'bg-red-500';

  // Expected fees for the current month based on active students only (paused excluded)
  const currentMonthExpected = validStudents
    .filter(s => s.status === 'active' && s.enrollmentStatus !== 'paused')
    .reduce((sum, s) => {
      const monthlyFee = FEES_MONTHLY[s.classType] || 2500;
      return sum + monthlyFee;
    }, 0);

  return (
    <div className="space-y-8">

      {/* ─── REVENUE & FEE COLLECTION ─────────────────────── */}
      <div className="card p-6 bg-white shadow-sm border border-gray-100 rounded-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h3 className="font-nunito text-xl font-extrabold text-secondary flex items-center gap-2">
            <span className="text-2xl">💰</span> Fee Collection
          </h3>
          <span className="inline-flex items-center gap-2 bg-purple-100 text-purple-700 px-4 py-1.5 rounded-full font-semibold text-xs">
            📅 {month.month} {month.year}
          </span>
        </div>

        {/* ── This month's three key numbers ──────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          {/* Collected — the headline metric */}
          <div className="bg-gradient-to-br from-orange-500 to-amber-500 text-white rounded-xl p-6 shadow-md">
            <div className="text-xs font-bold text-orange-100 uppercase tracking-wider">Collected</div>
            <div className="font-nunito text-3xl font-black mt-1">{formatINR(monthRevenue)}</div>
            <div className="text-xs text-orange-100 mt-1">
              from {monthPaid} of {monthTotal} students
            </div>
            <div className="mt-3 w-full h-1.5 bg-orange-400/30 rounded-full overflow-hidden">
              <div className="h-full bg-white rounded-full" style={{ width: `${collectionRate}%` }} />
            </div>
          </div>

          {/* To Be Collected */}
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">To Be Collected</div>
              <div className="font-nunito text-3xl font-black text-gray-800 mt-1">{formatINR(monthPendingAmount)}</div>
            </div>
            <div className="text-xs text-gray-500 mt-2">
              {monthPending} students have not paid yet.
            </div>
            <Button
              variant="outline"
              size="sm"
              className="mt-3 text-xs w-full justify-center border-orange-200 text-orange-600 hover:bg-orange-50"
              onClick={() => navigate('/fees')}
            >
              📋 View Pending Students
            </Button>
          </div>

          {/* Total Monthly Fee */}
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Total Monthly Fee</div>
              <div className="font-nunito text-3xl font-black text-secondary mt-1">{formatINR(totalMonthlyFee)}</div>
            </div>
            <div className="text-xs text-gray-500 mt-2">
              {monthTotal} students billed this month
            </div>
            <div className="w-full h-1.5 bg-gray-100 rounded-full mt-3 overflow-hidden">
              <div className={`h-full rounded-full ${progressColor}`} style={{ width: `${collectionRate}%` }} />
            </div>
          </div>
        </div>

        {/* ── Collection progress + actions ───────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm font-semibold text-gray-700">Collection Progress</span>
              <span className="font-nunito font-extrabold text-lg text-secondary">{collectionRate}%</span>
            </div>
            <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${progressColor} transition-all duration-700`}
                style={{ width: `${collectionRate}%` }}
              >
                <span className="flex items-center justify-end h-full pr-2 text-[10px] font-bold text-white leading-none">
                  {monthPaid}/{monthTotal}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap justify-between mt-2 text-xs text-muted">
              <span className="text-yellow-600 font-semibold">⚠️ {monthPending} students yet to pay</span>
              <span className="text-gray-500">Expected: {formatINR(currentMonthExpected)}</span>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate('/revenue')}>
              📊 Detailed Report
            </Button>
          </div>
        </div>
      </div>

      {/* ─── ALL-TIME SNAPSHOT ────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard
          label="Total Students"
          value={validStudents.length}
          subLabel="Active & Paused"
          color="text-secondary"
        />
        <StatsCard
          label="Offline / Online"
          value={`${offline.length} / ${online.length}`}
          subLabel="Chennai / live sessions"
          color="text-blue-500"
        />
        <StatsCard
          label="All-Time Revenue"
          value={formatINR(allTimePaid.total)}
          subLabel={`${allTimePaid.count} paid records`}
          color="text-purple-600"
        />
        <StatsCard
          label="All-Time Pending"
          value={formatINR(allTimePending.total)}
          subLabel={`${allTimePending.count} pending records`}
          color="text-red-500"
        />
      </div>

      {/* ─── BATCH SUMMARY ───────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-nunito font-extrabold text-lg flex items-center gap-2">
            <span className="text-2xl">📅</span> Batch Seat Summary
          </h3>
          <Button variant="outline" size="sm" onClick={() => navigate('/batches')}>
            View All
          </Button>
        </div>
        <BatchSummary batches={batches} students={students} />
      </div>
    </div>
  );
};
