import React, { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button, StatusPill, Modal, Table } from '../../components/common';
import {
  fetchFlexiBatches,
  updateFlexiBatchStatus,
  deleteFlexiBatch,
  saveFlexiSchedule,
  clearError,
} from '../../store/slices/flexiBatchSlice';

const FLEXI_DAY_OPTIONS = [
  { id: 'Monday', label: 'Monday' },
  { id: 'Tuesday', label: 'Tuesday' },
  { id: 'Wednesday', label: 'Wednesday' },
  { id: 'Thursday', label: 'Thursday' },
  { id: 'Friday', label: 'Friday' },
  { id: 'Saturday', label: 'Saturday' },
  { id: 'Sunday', label: 'Sunday' },
];
const FLEXI_TIME_OPTIONS = [
  { value: '11:00 AM', label: '11:00 AM – 12:00 PM', start: '11:00 AM', end: '12:00 PM' },
  { value: '12:00 PM', label: '12:00 PM – 1:00 PM', start: '12:00 PM', end: '1:00 PM' },
  { value: '2:00 PM', label: '2:00 PM – 3:00 PM', start: '2:00 PM', end: '3:00 PM' },
  { value: '3:00 PM', label: '3:00 PM – 4:00 PM', start: '3:00 PM', end: '4:00 PM' },
  { value: '4:00 PM', label: '4:00 PM – 5:00 PM', start: '4:00 PM', end: '5:00 PM' },
  { value: '5:00 PM', label: '5:00 PM – 6:00 PM', start: '5:00 PM', end: '6:00 PM' },
  { value: '6:00 PM', label: '6:00 PM – 7:00 PM', start: '6:00 PM', end: '7:00 PM' },
];

const statusVariant = {
  active: 'green',
  paused: 'yellow',
  completed: 'blue',
  cancelled: 'red',
};

const getScheduleSummary = (flexi) => {
  if (!flexi.schedule || !flexi.schedule.length) return '—';
  const days = flexi.schedule.map(s => s.day).join(' & ');
  const time = flexi.schedule[0]?.time || '';
  return `${days} · ${time}`;
};

export const FlexiBatches = () => {
  const dispatch = useDispatch();
  const { list, pagination, isLoading, error } = useSelector((state) => state.flexiBatches);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterClassType, setFilterClassType] = useState('all');

  // ─── EDIT MODAL STATE ──────────────────────────────────────────────
  const [selected, setSelected] = useState(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ schedule: [], classType: 'offline', notes: '', status: 'active' });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const params = {};
    if (filterStatus !== 'all') params.status = filterStatus;
    if (filterClassType !== 'all') params.classType = filterClassType;
    dispatch(fetchFlexiBatches(params));
  }, [dispatch, filterStatus, filterClassType]);

  useEffect(() => {
    if (error) {
      alert('Error: ' + error);
      dispatch(clearError());
    }
  }, [error, dispatch]);

  const filtered = useMemo(() => {
    if (!searchQuery) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(f => {
      const s = f.studentId || {};
      return (s.childName || '').toLowerCase().includes(q) ||
        (s.parentName || '').toLowerCase().includes(q) ||
        (s.enrollmentId || '').toLowerCase().includes(q);
    });
  }, [list, searchQuery]);

  const openEdit = (flexi) => {
    setSelected(flexi);
    setEditForm({
      schedule: (flexi.schedule || []).map(s => ({ ...s })),
      classType: flexi.classType || 'offline',
      notes: flexi.notes || '',
      status: flexi.status || 'active',
    });
    setIsEditOpen(true);
  };

  const handleToggleDay = (day) => {
    setEditForm(prev => {
      const exists = prev.schedule.some(s => s.day === day.id);
      let schedule;
      if (exists) {
        schedule = prev.schedule.filter(s => s.day !== day.id);
      } else {
        if (prev.schedule.length >= 2) {
          alert('You can select a maximum of 2 flexi days.');
          return prev;
        }
        const slot = FLEXI_TIME_OPTIONS.find(t => t.value === (prev.schedule[0]?.timeStart || FLEXI_TIME_OPTIONS[0].value)) || FLEXI_TIME_OPTIONS[0];
        schedule = [
          ...prev.schedule,
          { day: day.id, time: slot.label, timeStart: slot.start, timeEnd: slot.end },
        ];
      }
      // Keep time consistent across selected days
      const slot = FLEXI_TIME_OPTIONS.find(t => t.value === schedule[0]?.timeStart) || FLEXI_TIME_OPTIONS[0];
      return {
        ...prev,
        schedule: schedule.map(s => ({ ...s, time: slot.label, timeStart: slot.start, timeEnd: slot.end })),
      };
    });
  };

  const handleSelectTime = (time) => {
    const slot = FLEXI_TIME_OPTIONS.find(t => t.value === time);
    if (!slot) return;
    setEditForm(prev => ({
      ...prev,
      schedule: prev.schedule.map(s => ({ ...s, time: slot.label, timeStart: slot.start, timeEnd: slot.end })),
    }));
  };

  const handleSave = async () => {
    if (editForm.schedule.length < 2) {
      alert('Please select at least 2 days.');
      return;
    }
    if (!selected) return;
    setIsSaving(true);
    try {
      const studentId = selected.studentId?._id || selected.studentId;
      await dispatch(saveFlexiSchedule({
        studentId,
        schedule: editForm.schedule,
        classType: editForm.classType,
        notes: editForm.notes,
      })).unwrap();
      if (editForm.status && editForm.status !== (selected.status || 'active')) {
        await dispatch(updateFlexiBatchStatus({ id: selected._id, status: editForm.status })).unwrap();
      }
      alert('✅ Flexi-batch updated successfully!');
      setIsEditOpen(false);
      const params = {};
      if (filterStatus !== 'all') params.status = filterStatus;
      if (filterClassType !== 'all') params.classType = filterClassType;
      dispatch(fetchFlexiBatches(params));
    } catch (err) {
      alert('Failed to save: ' + (err.message || err));
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (flexi) => {
    const next = flexi.status === 'active' ? 'paused'
      : flexi.status === 'paused' ? 'completed'
      : flexi.status === 'completed' ? 'cancelled'
      : 'active';
    if (!window.confirm(`Change status from ${flexi.status} to ${next}?`)) return;
    try {
      await dispatch(updateFlexiBatchStatus({ id: flexi._id, status: next })).unwrap();
      const params = {};
      if (filterStatus !== 'all') params.status = filterStatus;
      if (filterClassType !== 'all') params.classType = filterClassType;
      dispatch(fetchFlexiBatches(params));
    } catch (err) {
      alert('Failed to update status: ' + (err.message || err));
    }
  };

  const handleDelete = async (flexi) => {
    if (!window.confirm(`Delete flexi-batch for ${flexi.studentId?.childName || 'student'}? This will unmark them as flexi.`)) return;
    try {
      await dispatch(deleteFlexiBatch(flexi._id)).unwrap();
      const params = {};
      if (filterStatus !== 'all') params.status = filterStatus;
      if (filterClassType !== 'all') params.classType = filterClassType;
      dispatch(fetchFlexiBatches(params));
    } catch (err) {
      alert('Failed to delete: ' + (err.message || err));
    }
  };

  const columns = [
    { key: 'student', title: 'Student' },
    { key: 'schedule', title: 'Flexi Schedule' },
    { key: 'classType', title: 'Class Type' },
    { key: 'status', title: 'Status' },
    { key: 'notes', title: 'Notes' },
    { key: 'action', title: 'Actions' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="font-nunito font-extrabold">Flexi-Batch Management</h3>
          <p className="text-sm text-muted mt-0.5">
            Students enrolled with flexible schedules (any 2 days + 1 time slot)
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-[#e8e4f0] rounded-lg text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-secondary"
          >
            <option value="all">All Statuses</option>
            <option value="active">✅ Active</option>
            <option value="paused">⏸️ Paused</option>
            <option value="completed">✅ Completed</option>
            <option value="cancelled">❌ Cancelled</option>
          </select>
          <select
            value={filterClassType}
            onChange={(e) => setFilterClassType(e.target.value)}
            className="px-3 py-2 border border-[#e8e4f0] rounded-lg text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-secondary"
          >
            <option value="all">All Class Types</option>
            <option value="offline">🏫 Offline</option>
            <option value="online">💻 Online</option>
          </select>
          <Button variant="outline" onClick={() => {
            const params = {};
            if (filterStatus !== 'all') params.status = filterStatus;
            if (filterClassType !== 'all') params.classType = filterClassType;
            dispatch(fetchFlexiBatches(params));
          }}>
            🔄 Refresh
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex-1 max-w-sm">
          <input
            type="text"
            placeholder="🔍 Search student…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-secondary"
          />
        </div>
        <div className="text-sm text-muted font-semibold">
          {pagination?.total || 0} flexi students
        </div>
      </div>

      <Table
        columns={columns}
        data={filtered}
        isLoading={isLoading}
        emptyMessage="No flexi-batch students found"
        renderRow={(flexi) => {
          const student = flexi.studentId || {};
          return (
            <tr key={flexi._id} className="hover:bg-gray-50 transition-colors">
              <td className="px-4 py-3">
                <div className="font-bold">{student.childName || 'Unknown'}</div>
                <div className="text-xs text-muted">
                  {student.enrollmentId} · {student.parentName}
                </div>
                <div className="text-xs text-muted">{student.contact1}</div>
              </td>
              <td className="px-4 py-3 text-sm">{getScheduleSummary(flexi)}</td>
              <td className="px-4 py-3">
                <StatusPill variant={flexi.classType === 'offline' ? 'blue' : 'purple'}>
                  {flexi.classType === 'offline' ? '🏫 Offline' : '💻 Online'}
                </StatusPill>
              </td>
              <td className="px-4 py-3">
                <StatusPill variant={statusVariant[flexi.status] || 'gray'}>{flexi.status}</StatusPill>
              </td>
              <td className="px-4 py-3 text-xs text-muted max-w-[180px] truncate">{flexi.notes || '—'}</td>
              <td className="px-4 py-3">
                <div className="flex gap-2 flex-wrap">
                  <Button variant="outline" size="sm" onClick={() => openEdit(flexi)}>✏️ Edit</Button>
                  <Button variant="outline" size="sm" onClick={() => handleStatusChange(flexi)}>🔁 Status</Button>
                  <Button variant="outline" size="sm" className="text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleDelete(flexi)}>🗑️</Button>
                </div>
              </td>
            </tr>
          );
        }}
      />

      {/* ═══ EDIT MODAL ═══ */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="✏️ Edit Flexi-Batch"
        subtitle={selected?.studentId?.childName ? `${selected.studentId.childName} (${selected.studentId.enrollmentId})` : 'Flexi-batch schedule'}
        headerGradient="from-purple-600 to-indigo-600"
        maxWidth="max-w-2xl"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleSave} disabled={isSaving}>
              {isSaving ? '⏳ Saving…' : '💾 Save Schedule'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Class Type</label>
            <select
              value={editForm.classType}
              onChange={(e) => setEditForm(prev => ({ ...prev, classType: e.target.value }))}
              className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary bg-white"
            >
              <option value="offline">🏫 Offline (Chennai)</option>
              <option value="online">💻 Online (Live)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">Flexi Days (select 2)</label>
            <div className="flex gap-2 flex-wrap">
              {FLEXI_DAY_OPTIONS.map(day => {
                const active = editForm.schedule.some(s => s.day === day.id);
                return (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => handleToggleDay(day)}
                    className={`px-3 py-2 rounded-lg text-xs font-bold border-2 transition-all ${
                      active
                        ? 'border-primary bg-primary-light text-primary-dark'
                        : 'border-[#e8e4f0] bg-white text-muted hover:border-primary'
                    }`}
                  >
                    📅 {day.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">Time Slot</label>
            <div className="flex gap-2 flex-wrap">
              {FLEXI_TIME_OPTIONS.map(time => {
                const active = editForm.schedule.some(s => s.timeStart === time.value);
                return (
                  <button
                    key={time.value}
                    type="button"
                    onClick={() => handleSelectTime(time.value)}
                    className={`px-3 py-2 rounded-lg text-xs font-bold border-2 transition-all ${
                      active
                        ? 'border-primary bg-primary-light text-primary-dark'
                        : 'border-[#e8e4f0] bg-white text-muted hover:border-primary'
                    }`}
                  >
                    ⏰ {time.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">Status</label>
            <select
              value={editForm.status}
              onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value }))}
              className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary bg-white"
            >
              <option value="active">✅ Active</option>
              <option value="paused">⏸️ Paused</option>
              <option value="completed">✅ Completed</option>
              <option value="cancelled">❌ Cancelled</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">Notes</label>
            <textarea
              value={editForm.notes}
              onChange={(e) => setEditForm(prev => ({ ...prev, notes: e.target.value }))}
              rows="3"
              className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
              placeholder="Any notes for this flexi-batch..."
            />
          </div>

          {editForm.schedule.length >= 2 && (
            <div className="p-3 rounded-lg text-sm" style={{ background: '#e8f4fd', border: '1px solid #b8d4e8', color: '#1a5276' }}>
              <strong>Summary:</strong> {editForm.schedule.map(s => s.day).join(' & ')} at {editForm.schedule[0]?.time}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
