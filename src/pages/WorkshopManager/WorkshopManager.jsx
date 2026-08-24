import React, { useState, useEffect, useCallback } from 'react';
import { endpoints } from '../../api/endpoints';
import { Button, Modal } from '../../components/common';

const statusVariant = (status) => {
  if (status === 'active') return 'green';
  if (status === 'over') return 'red';
  if (status === 'cancelled') return 'gray';
  return 'gray';
};

const statusLabel = (status) => {
  if (status === 'active') return 'Active';
  if (status === 'over') return 'Over';
  if (status === 'cancelled') return 'Cancelled';
  return status || 'N/A';
};

const slugify = (str) =>
  String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

export const WorkshopManager = () => {
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [form, setForm] = useState({
    name: '', slug: '', shortDescription: '', description: '',
    price: 0, date: '', timeStart: '11:00 AM', timeEnd: '1:00 PM',
    duration: '2 Hours', capacity: 30, ageMin: 5, ageMax: 14,
    badge: 'New', badgeColor: '#9c29b2', backgroundColor: '#f5f0ff',
    emoji: '', image: '',
    highlights: [], featuresText: '',
    status: 'active'
  });

  const loadWorkshops = useCallback(async () => {
    setLoading(true);
    try {
      const res = await endpoints.workshopManager.getAll();
      if (res.success) setWorkshops(res.data);
    } catch (err) {
      console.error('Failed to load workshops', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadWorkshops(); }, [loadWorkshops]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '', slug: '', shortDescription: '', description: '',
      price: 0, date: '', timeStart: '11:00 AM', timeEnd: '1:00 PM',
      duration: '2 Hours', capacity: 30, ageMin: 5, ageMax: 14,
      badge: 'New', badgeColor: '#9c29b2', backgroundColor: '#f5f0ff',
      emoji: '', image: '',
      highlights: [], featuresText: '',
      status: 'active'
    });
    setShowModal(true);
  };

  const openEdit = (w) => {
    setEditing(w._id);
    setForm({
      name: w.name || '',
      slug: w.slug || '',
      shortDescription: w.shortDescription || '',
      description: w.description || '',
      price: w.price || 0,
      date: w.date ? w.date.split('T')[0] : '',
      timeStart: w.timeStart || '11:00 AM',
      timeEnd: w.timeEnd || '1:00 PM',
      duration: w.duration || '2 Hours',
      capacity: w.capacity || 30,
      ageMin: w.ageMin || 5,
      ageMax: w.ageMax || 14,
      badge: w.badge || 'New',
      badgeColor: w.badgeColor || '#9c29b2',
      backgroundColor: w.backgroundColor || '#f5f0ff',
      emoji: w.emoji || '',
      image: w.image || '',
      highlights: Array.isArray(w.highlights) ? w.highlights : [],
      featuresText: Array.isArray(w.features) ? w.features.join('\n') : '',
      status: w.status || 'active'
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const features = form.featuresText
        .split(/\n|,/)
        .map((f) => f.trim())
        .filter(Boolean);
      const data = {
        ...form,
        features,
        price: Number(form.price),
        capacity: Number(form.capacity),
        ageMin: Number(form.ageMin),
        ageMax: Number(form.ageMax)
      };
      if (editing) {
        await endpoints.workshopManager.update(editing, data);
      } else {
        await endpoints.workshopManager.create(data);
      }
      setShowModal(false);
      loadWorkshops();
    } catch (err) {
      console.error('Save failed', err);
    } finally {
      setSaving(false);
    }
  };

  const updateHighlight = (idx, field, value) => {
    const highlights = form.highlights.map((h, i) => (i === idx ? { ...h, [field]: value } : h));
    setForm({ ...form, highlights });
  };

  const handleNameChange = (e) => {
    const name = e.target.value;
    setForm({ ...form, name, slug: slugify(name) });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await endpoints.workshopManager.uploadImage(fd);
      if (res.success) {
        setForm({ ...form, image: res.data.imageUrl });
      } else {
        console.error('Image upload failed:', res.message || res.error);
      }
    } catch (err) {
      console.error('Image upload failed', err);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (id) => {
    if (busyId) return;
    if (!window.confirm('Delete this workshop? This also removes its registration page from the live site.')) return;
    setBusyId(id);
    try {
      await endpoints.workshopManager.delete(id);
      loadWorkshops();
    } catch (err) {
      console.error('Delete failed', err);
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    if (busyId) return;
    setBusyId(id);
    try {
      await endpoints.workshopManager.update(id, { status: newStatus });
      loadWorkshops();
    } catch (err) {
      console.error('Status change failed', err);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-nunito font-extrabold">Manage Workshops</h3>
        <Button variant="primary" onClick={openCreate}>+ New Workshop</Button>
      </div>

      {loading ? (
        <div className="text-center py-8 text-muted flex items-center justify-center gap-2">
          <span className="w-5 h-5 border-2 border-violet-200 border-t-violet-500 rounded-full animate-spin" />
          Loading workshops...
        </div>
      ) : workshops.length === 0 ? (
        <div className="card p-6 text-center text-muted">No workshops found. Create one!</div>
      ) : (
        <div className="grid gap-4">
          {workshops.map((w) => (
            <div key={w._id} className="card p-4 flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{w.emoji || '🎨'}</span>
                  <div>
                    <div className="font-bold text-sm">{w.name}</div>
                    <div className="text-xs text-muted">
                      ₹{w.price} &middot; {w.capacity} slots &middot; {new Date(w.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={w.status}
                  onChange={(e) => handleStatusChange(w._id, e.target.value)}
                  disabled={!!busyId}
                  className={`px-2 py-1 text-xs font-bold rounded-full border-0 cursor-pointer ${
                    w.status === 'active' ? 'bg-green-100 text-green-700' :
                    w.status === 'over' ? 'bg-red-100 text-red-700' :
                    'bg-gray-100 text-gray-600'
                  } ${busyId ? 'opacity-50' : ''}`}
                >
                  <option value="active">Active</option>
                  <option value="over">Over</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <Button size="sm" variant="outline" onClick={() => openEdit(w)} disabled={!!busyId}>Edit</Button>
                <Button size="sm" variant="danger" onClick={() => handleDelete(w._id)} disabled={!!busyId}>
                  {busyId === w._id ? 'Deleting...' : 'Del'}
                </Button>
                {busyId === w._id && (
                  <span className="w-4 h-4 border-2 border-violet-200 border-t-violet-500 rounded-full animate-spin" />
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editing ? 'Edit Workshop' : 'New Workshop'}
        maxWidth="max-w-3xl"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowModal(false)} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={handleSave} disabled={saving}>
              {saving ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  {editing ? 'Updating…' : 'Creating…'}
                </span>
              ) : (editing ? 'Update' : 'Create')}
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-muted uppercase mb-1">Name</label>
            <input className="w-full px-3 py-2 border border-border rounded-lg text-sm" value={form.name} onChange={handleNameChange} />
          </div>
          <div>
            <label className="block text-xs font-bold text-muted uppercase mb-1">Slug</label>
            <input className="w-full px-3 py-2 border border-border rounded-lg text-sm" value={form.slug} onChange={(e) => setForm({...form, slug: slugify(e.target.value)})} />
            <p className="text-[10px] text-muted mt-1">Auto-generated from the name. Changes whenever the name changes.</p>
          </div>
          <div>
            <label className="block text-xs font-bold text-muted uppercase mb-1">Price (₹)</label>
            <input className="w-full px-3 py-2 border border-border rounded-lg text-sm" type="number" value={form.price} onChange={(e) => setForm({...form, price: e.target.value})} />
          </div>
          <div>
            <label className="block text-xs font-bold text-muted uppercase mb-1">Capacity</label>
            <input className="w-full px-3 py-2 border border-border rounded-lg text-sm" type="number" value={form.capacity} onChange={(e) => setForm({...form, capacity: e.target.value})} />
          </div>
          <div>
            <label className="block text-xs font-bold text-muted uppercase mb-1">Date</label>
            <input className="w-full px-3 py-2 border border-border rounded-lg text-sm" type="date" value={form.date} onChange={(e) => setForm({...form, date: e.target.value})} />
          </div>
          <div>
            <label className="block text-xs font-bold text-muted uppercase mb-1">Status</label>
            <select className="w-full px-3 py-2 border border-border rounded-lg text-sm" value={form.status} onChange={(e) => setForm({...form, status: e.target.value})}>
              <option value="active">Active</option>
              <option value="over">Over</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-muted uppercase mb-1">Time Start</label>
            <input className="w-full px-3 py-2 border border-border rounded-lg text-sm" value={form.timeStart} onChange={(e) => setForm({...form, timeStart: e.target.value})} />
          </div>
          <div>
            <label className="block text-xs font-bold text-muted uppercase mb-1">Time End</label>
            <input className="w-full px-3 py-2 border border-border rounded-lg text-sm" value={form.timeEnd} onChange={(e) => setForm({...form, timeEnd: e.target.value})} />
          </div>
          <div>
            <label className="block text-xs font-bold text-muted uppercase mb-1">Age Min</label>
            <input className="w-full px-3 py-2 border border-border rounded-lg text-sm" type="number" value={form.ageMin} onChange={(e) => setForm({...form, ageMin: e.target.value})} />
          </div>
          <div>
            <label className="block text-xs font-bold text-muted uppercase mb-1">Age Max</label>
            <input className="w-full px-3 py-2 border border-border rounded-lg text-sm" type="number" value={form.ageMax} onChange={(e) => setForm({...form, ageMax: e.target.value})} />
          </div>
          <div>
            <label className="block text-xs font-bold text-muted uppercase mb-1">Badge</label>
            <input className="w-full px-3 py-2 border border-border rounded-lg text-sm" value={form.badge} onChange={(e) => setForm({...form, badge: e.target.value})} />
          </div>
          <div>
            <label className="block text-xs font-bold text-muted uppercase mb-1">Badge Color</label>
            <input className="w-full px-3 py-2 border border-border rounded-lg text-sm" type="color" value={form.badgeColor} onChange={(e) => setForm({...form, badgeColor: e.target.value})} />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-bold text-muted uppercase mb-1">Short Description</label>
            <textarea className="w-full px-3 py-2 border border-border rounded-lg text-sm" rows="2" value={form.shortDescription} onChange={(e) => setForm({...form, shortDescription: e.target.value})} />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-bold text-muted uppercase mb-1">Full Description</label>
            <textarea className="w-full px-3 py-2 border border-border rounded-lg text-sm" rows="3" value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-bold text-muted uppercase mb-1">Highlights (shown on registration page)</label>
            {form.highlights.map((h, idx) => (
              <div key={idx} className="flex gap-2 mb-2 items-start">
                <input
                  className="w-14 px-2 py-2 border border-border rounded-lg text-sm"
                  placeholder="Icon/emoji"
                  value={h.icon || ''}
                  onChange={(e) => updateHighlight(idx, 'icon', e.target.value)}
                />
                <input
                  className="flex-1 px-3 py-2 border border-border rounded-lg text-sm"
                  placeholder="Title"
                  value={h.title || ''}
                  onChange={(e) => updateHighlight(idx, 'title', e.target.value)}
                />
                <input
                  className="flex-1 px-3 py-2 border border-border rounded-lg text-sm"
                  placeholder="Description"
                  value={h.description || ''}
                  onChange={(e) => updateHighlight(idx, 'description', e.target.value)}
                />
                <Button size="sm" variant="danger" onClick={() => setForm({ ...form, highlights: form.highlights.filter((_, i) => i !== idx) })}>✕</Button>
              </div>
            ))}
            <Button
              size="sm"
              variant="outline"
              onClick={() => setForm({ ...form, highlights: [...form.highlights, { icon: '🎨', title: '', description: '' }] })}
            >
              + Add Highlight
            </Button>
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-bold text-muted uppercase mb-1">Features / What to Expect (one per line)</label>
            <textarea className="w-full px-3 py-2 border border-border rounded-lg text-sm" rows="4" value={form.featuresText} onChange={(e) => setForm({...form, featuresText: e.target.value})} />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-bold text-muted uppercase mb-1">Registration Page URL (auto-generated)</label>
            <div className="px-3 py-2 border border-border rounded-lg text-sm bg-gray-50 text-muted break-all">
              {(form.slug || 'my-workshop').replace(/-workshop$/i, '')}-register.html
            </div>
            <p className="text-[10px] text-muted mt-1">Derived from the slug. The HTML + JS files are created and uploaded to the live site on save.</p>
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-bold text-muted uppercase mb-1">Workshop Image</label>
            <div className="flex items-center gap-3">
              <input
                type="file"
                accept="image/*"
                className="text-sm"
                onChange={handleImageUpload}
                disabled={uploading}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => setForm({ ...form, image: '' })}
                disabled={uploading}
              >
                Remove
              </Button>
            </div>
            {uploading && (
              <p className="text-xs text-muted mt-2 flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-violet-200 border-t-violet-500 rounded-full animate-spin" />
                Uploading image...
              </p>
            )}
            {form.image && (
              <img
                src={form.image}
                alt="Workshop preview"
                className="mt-3 h-36 w-full max-w-xs object-cover rounded-lg border border-border"
              />
            )}
            <p className="text-[10px] text-muted mt-1">Uploads are stored in the backend and served via the API. The workshops.html page loads them automatically.</p>
          </div>
        </div>
      </Modal>
    </div>
  );
};