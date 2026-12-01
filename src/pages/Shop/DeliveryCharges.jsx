// File: lilsculpr-admin/src/pages/Shop/DeliveryCharges.jsx

import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button, Modal, StatusPill } from '../../components/common';
import {
  DEFAULT_DELIVERY_SETTINGS,
  clearDeliveryError,
  clearPreview,
  createDeliveryZone,
  deleteDeliveryZone,
  fetchDeliverySettings,
  fetchDeliveryZones,
  previewDeliveryQuote,
  resetDeliveryState,
  updateDeliverySettings,
  updateDeliveryZone,
} from '../../store/slices/deliverySlice';

const formatINR = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

const formatWeight = (grams) => {
  const n = Number(grams);
  if (!Number.isFinite(n)) return '—';
  if (n >= 1000) {
    const kg = n / 1000;
    return `${Number.isInteger(kg) ? kg : Number(kg.toFixed(2))} kg`;
  }
  return `${Math.round(n)} g`;
};

const gramsToKgInput = (grams) => {
  const n = Number(grams);
  if (!Number.isFinite(n)) return '';
  return String(Number((n / 1000).toFixed(3)));
};

const newSlab = (fromKg = '0', toKg = '', charge = '') => ({
  key: Math.random().toString(36).slice(2, 10),
  fromKg,
  toKg,
  charge,
});

const emptyZoneForm = () => ({
  name: '',
  country: 'India',
  state: '',
  cities: '',
  slabs: [newSlab()],
  freeShippingThreshold: '',
  priority: '0',
  isActive: true,
  notes: '',
});

const emptyPreviewForm = () => ({
  country: 'India',
  state: '',
  city: '',
  weightKg: '',
  subtotal: '',
});

const buildZonePayload = (form) => {
  if (!form.name.trim()) throw new Error('Please enter a zone name.');
  if (!form.slabs.length) throw new Error('Add at least one weight slab.');

  const slabs = form.slabs.map((row, index) => {
    const from = Number(row.fromKg);
    const to = row.toKg === '' ? null : Number(row.toKg);
    const charge = Number(row.charge);

    if (!Number.isFinite(from) || from < 0) {
      throw new Error(`Slab ${index + 1}: "From" weight must be 0 or more.`);
    }
    if (to !== null && (!Number.isFinite(to) || to <= from)) {
      throw new Error(`Slab ${index + 1}: "Up to" weight must be greater than the "From" weight.`);
    }
    if (!Number.isFinite(charge) || charge < 0) {
      throw new Error(`Slab ${index + 1}: charge must be 0 or more.`);
    }

    return {
      minWeight: Math.round(from * 1000),
      maxWeight: to === null ? null : Math.round(to * 1000),
      charge: Math.round(charge),
    };
  }).sort((a, b) => a.minWeight - b.minWeight);

  for (let i = 1; i < slabs.length; i += 1) {
    const previous = slabs[i - 1];
    if (previous.maxWeight === null) {
      throw new Error('Only the last weight slab can be open-ended (blank "Up to").');
    }
    if (slabs[i].minWeight < previous.maxWeight) {
      throw new Error(
        `Slabs overlap between ${formatWeight(previous.maxWeight)} and ${formatWeight(slabs[i].minWeight)}. Adjust the ranges.`
      );
    }
  }

  const cities = form.cities
    .split(',')
    .map((city) => city.trim())
    .filter(Boolean);

  if (cities.length && !form.state.trim()) {
    throw new Error('Choose a state before adding cities to a zone.');
  }

  let freeShippingThreshold = null;
  if (form.freeShippingThreshold !== '') {
    const threshold = Number(form.freeShippingThreshold);
    if (!Number.isFinite(threshold) || threshold < 0) {
      throw new Error('Free-shipping threshold must be 0 or more.');
    }
    freeShippingThreshold = Math.round(threshold);
  }

  return {
    name: form.name.trim(),
    country: form.country.trim() || 'India',
    state: form.state.trim(),
    cities,
    slabs,
    freeShippingThreshold,
    priority: Number(form.priority) || 0,
    isActive: form.isActive,
    notes: form.notes.trim(),
  };
};

const locationSummary = (zone) => {
  const country = zone.country || 'India';
  const state = zone.state ? ` › ${zone.state}` : '';
  const cities = (zone.cities || []).length ? ` › ${zone.cities.join(', ')}` : '';
  return `${country}${state}${cities}${!zone.state ? ' (all states)' : !(zone.cities || []).length ? ' (all cities)' : ''}`;
};

export const DeliveryCharges = () => {
  const dispatch = useDispatch();
  const {
    zones = [],
    settings = DEFAULT_DELIVERY_SETTINGS,
    states = [],
    isLoading,
    isSubmitting,
    isSavingSettings,
    isPreviewing,
    preview,
    error,
  } = useSelector((state) => state.delivery || {});

  const [settingsForm, setSettingsForm] = useState({ ...DEFAULT_DELIVERY_SETTINGS });
  const [isZoneModalOpen, setZoneModalOpen] = useState(false);
  const [editingZone, setEditingZone] = useState(null);
  const [zoneForm, setZoneForm] = useState(emptyZoneForm);
  const [previewForm, setPreviewForm] = useState(emptyPreviewForm);
  const [showPreview, setShowPreview] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    dispatch(fetchDeliveryZones());
    dispatch(fetchDeliverySettings());
    return () => {
      dispatch(resetDeliveryState());
    };
  }, [dispatch]);

  useEffect(() => {
    setSettingsForm({
      freeShippingThreshold: settings.freeShippingThreshold ?? 999,
      defaultCharge: settings.defaultCharge ?? 50,
      defaultWeightGrams: settings.defaultWeightGrams ?? 500,
      allowUnserviceableCheckout: settings.allowUnserviceableCheckout !== false,
    });
  }, [settings]);

  useEffect(() => {
    if (error) {
      alert('Error: ' + error);
      dispatch(clearDeliveryError());
    }
  }, [error, dispatch]);

  useEffect(() => {
    if (showSuccess) {
      const timer = setTimeout(() => setShowSuccess(false), 3200);
      return () => clearTimeout(timer);
    }
  }, [showSuccess]);

  const activeZones = useMemo(() => zones.filter((zone) => zone.isActive !== false), [zones]);
  const totalSlabs = useMemo(
    () => zones.reduce((sum, zone) => sum + (zone.slabs || []).length, 0),
    [zones]
  );

  const flashSuccess = (message) => {
    setSuccessMessage(message);
    setShowSuccess(true);
  };

  const refreshAll = () => {
    dispatch(fetchDeliveryZones());
    dispatch(fetchDeliverySettings());
  };

  // ─── settings ────────────────────────────────────────────────────────
  const handleSettingsChange = (event) => {
    const { name, value, type, checked } = event.target;
    setSettingsForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSaveSettings = async (event) => {
    event.preventDefault();

    const threshold = Number(settingsForm.freeShippingThreshold);
    const defaultCharge = Number(settingsForm.defaultCharge);
    const defaultWeightGrams = Number(settingsForm.defaultWeightGrams);

    if (!Number.isFinite(threshold) || threshold < 0) {
      alert('Free-shipping threshold must be 0 or more (0 disables free shipping).');
      return;
    }
    if (!Number.isFinite(defaultCharge) || defaultCharge < 0) {
      alert('Default delivery charge must be 0 or more.');
      return;
    }
    if (!Number.isFinite(defaultWeightGrams) || defaultWeightGrams <= 0) {
      alert('Fallback item weight must be greater than 0 grams.');
      return;
    }

    try {
      await dispatch(updateDeliverySettings({
        freeShippingThreshold: Math.round(threshold),
        defaultCharge: Math.round(defaultCharge),
        defaultWeightGrams: Math.round(defaultWeightGrams),
        allowUnserviceableCheckout: !!settingsForm.allowUnserviceableCheckout,
      })).unwrap();
      flashSuccess('✅ Delivery settings saved!');
    } catch (err) {
      alert('Failed to save settings: ' + (err || 'Unknown error'));
    }
  };

  // ─── zone modal ──────────────────────────────────────────────────────
  const handleOpenZoneModal = (zone = null) => {
    if (zone) {
      setEditingZone(zone);
      setZoneForm({
        name: zone.name || '',
        country: zone.country || 'India',
        state: zone.state || '',
        cities: (zone.cities || []).join(', '),
        slabs: (zone.slabs || []).length
          ? [...zone.slabs]
            .sort((a, b) => (a.minWeight || 0) - (b.minWeight || 0))
            .map((slab) => newSlab(
              gramsToKgInput(slab.minWeight),
              slab.maxWeight == null ? '' : gramsToKgInput(slab.maxWeight),
              String(slab.charge ?? '')
            ))
          : [newSlab()],
        freeShippingThreshold: zone.freeShippingThreshold == null ? '' : String(zone.freeShippingThreshold),
        priority: String(zone.priority || 0),
        isActive: zone.isActive !== false,
        notes: zone.notes || '',
      });
    } else {
      setEditingZone(null);
      setZoneForm(emptyZoneForm());
    }
    setZoneModalOpen(true);
  };

  const handleCloseZoneModal = () => {
    setZoneModalOpen(false);
    setEditingZone(null);
    setZoneForm(emptyZoneForm());
  };

  const handleZoneFieldChange = (event) => {
    const { name, value, type, checked } = event.target;
    setZoneForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSlabChange = (key, field, value) => {
    setZoneForm((prev) => ({
      ...prev,
      slabs: prev.slabs.map((slab) => (slab.key === key ? { ...slab, [field]: value } : slab)),
    }));
  };

  const handleAddSlab = () => {
    setZoneForm((prev) => {
      const last = prev.slabs[prev.slabs.length - 1];
      const from = last && last.toKg !== '' ? last.toKg : '';
      return { ...prev, slabs: [...prev.slabs, newSlab(from, '', '')] };
    });
  };

  const handleRemoveSlab = (key) => {
    setZoneForm((prev) => ({
      ...prev,
      slabs: prev.slabs.length <= 1 ? prev.slabs : prev.slabs.filter((slab) => slab.key !== key),
    }));
  };

  const handleSubmitZone = async (event) => {
    event.preventDefault();

    let payload;
    try {
      payload = buildZonePayload(zoneForm);
    } catch (err) {
      alert(err.message);
      return;
    }

    try {
      if (editingZone) {
        await dispatch(updateDeliveryZone({ id: editingZone._id, data: payload })).unwrap();
        flashSuccess(`✅ "${payload.name}" updated!`);
      } else {
        await dispatch(createDeliveryZone(payload)).unwrap();
        flashSuccess(`✅ "${payload.name}" created!`);
      }
      handleCloseZoneModal();
      dispatch(fetchDeliveryZones());
    } catch (err) {
      alert('Failed to save zone: ' + (err || 'Unknown error'));
    }
  };

  const handleDeleteZone = async (zone) => {
    if (!window.confirm(`Delete the delivery zone "${zone.name}"? Checkout will fall back to the default delivery charge.`)) {
      return;
    }
    try {
      await dispatch(deleteDeliveryZone(zone._id)).unwrap();
      flashSuccess(`✅ "${zone.name}" deleted!`);
    } catch (err) {
      alert('Failed to delete zone: ' + (err || 'Unknown error'));
    }
  };

  // ─── preview ─────────────────────────────────────────────────────────
  const handlePreviewChange = (event) => {
    const { name, value } = event.target;
    setPreviewForm((prev) => ({ ...prev, [name]: value }));
  };

  const handlePreview = async (event) => {
    event.preventDefault();
    const weightKg = previewForm.weightKg === '' ? undefined : Number(previewForm.weightKg);
    if (weightKg !== undefined && (!Number.isFinite(weightKg) || weightKg <= 0)) {
      alert('Enter a weight greater than 0 kg, or leave it blank to use the fallback item weight.');
      return;
    }
    const subtotal = previewForm.subtotal === '' ? 0 : Number(previewForm.subtotal);
    if (!Number.isFinite(subtotal) || subtotal < 0) {
      alert('Order subtotal must be 0 or more.');
      return;
    }

    try {
      await dispatch(previewDeliveryQuote({
        country: previewForm.country,
        state: previewForm.state.trim(),
        city: previewForm.city.trim(),
        weightKg,
        subtotal,
      })).unwrap();
    } catch (err) {
      alert('Failed to calculate: ' + (err || 'Unknown error'));
    }
  };

  const sortedZones = useMemo(() => [...zones].sort((a, b) => {
    const keyA = `${a.country || ''}|${a.state || ''}|${a.name || ''}`.toLowerCase();
    const keyB = `${b.country || ''}|${b.state || ''}|${b.name || ''}`.toLowerCase();
    return keyA.localeCompare(keyB);
  }), [zones]);

  return (
    <div className="space-y-6">
      {showSuccess && (
        <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-lg shadow-sm animate-fade-in">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-green-500" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-green-700 font-medium">{successMessage}</p>
            </div>
            <button onClick={() => setShowSuccess(false)} className="ml-auto text-green-700 hover:text-green-900">✕</button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="font-nunito font-extrabold">Delivery Charges</h3>
          <p className="text-sm text-muted">
            {zones.length} zone{zones.length !== 1 ? 's' : ''} · {activeZones.length} active · {totalSlabs} weight slab{totalSlabs !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={refreshAll}>🔄 Refresh</Button>
          <Button variant="primary" onClick={() => handleOpenZoneModal()}>➕ Add Delivery Zone</Button>
        </div>
      </div>

      {/* How it works */}
      <div className="card p-4 bg-gradient-to-r from-orange-50 to-indigo-50 border-orange-100">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <div>
            <p className="font-bold text-gray-800">1. Create zones</p>
            <p className="text-muted text-xs mt-0.5">All-India, a whole state, or specific cities. The most specific match wins.</p>
          </div>
          <div>
            <p className="font-bold text-gray-800">2. Set weight slabs</p>
            <p className="text-muted text-xs mt-0.5">Each zone has its own rate card, e.g. 0–0.5 kg = ₹40, 0.5–1 kg = ₹60.</p>
          </div>
          <div>
            <p className="font-bold text-gray-800">3. Checkout is automatic</p>
            <p className="text-muted text-xs mt-0.5">Product weights × quantity + delivery address = final delivery charge.</p>
          </div>
        </div>
      </div>

      {/* Global settings */}
      <div className="card p-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h4 className="font-bold">Global settings</h4>
            <p className="text-xs text-muted">Defaults used across the shop and when a location falls outside your zones.</p>
          </div>
          <StatusPill variant="blue">Applies to all orders</StatusPill>
        </div>

        <form onSubmit={handleSaveSettings} className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1">Free shipping above (₹)</label>
              <input
                type="number"
                name="freeShippingThreshold"
                value={settingsForm.freeShippingThreshold}
                onChange={handleSettingsChange}
                min="0"
                className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
              />
              <p className="text-xs text-muted mt-1">Set 0 to disable free shipping.</p>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Default delivery charge (₹)</label>
              <input
                type="number"
                name="defaultCharge"
                value={settingsForm.defaultCharge}
                onChange={handleSettingsChange}
                min="0"
                className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
              />
              <p className="text-xs text-muted mt-1">Used outside zones or above the highest slab.</p>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Fallback item weight (grams)</label>
              <input
                type="number"
                name="defaultWeightGrams"
                value={settingsForm.defaultWeightGrams}
                onChange={handleSettingsChange}
                min="1"
                className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
              />
              <p className="text-xs text-muted mt-1">Used for products without a weight.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-[#f0ecf8]">
            <label className="flex items-start gap-2 text-sm font-semibold cursor-pointer">
              <input
                type="checkbox"
                name="allowUnserviceableCheckout"
                checked={settingsForm.allowUnserviceableCheckout}
                onChange={handleSettingsChange}
                className="w-4 h-4 mt-0.5"
              />
              <span>
                Allow checkout outside defined zones
                <span className="block text-xs font-normal text-muted">
                  When off, customers in locations without a matching zone cannot place an order.
                </span>
              </span>
            </label>
            <Button type="submit" variant="primary" disabled={isSavingSettings}>
              {isSavingSettings ? 'Saving…' : '💾 Save Settings'}
            </Button>
          </div>
        </form>
      </div>

      {/* Quote tester */}
      <div className="card p-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h4 className="font-bold">🧮 Test a delivery quote</h4>
            <p className="text-xs text-muted">Check exactly what a customer at a location + weight will pay.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => {
            setShowPreview((prev) => !prev);
            if (showPreview) dispatch(clearPreview());
          }}>
            {showPreview ? 'Hide tester' : 'Open tester'}
          </Button>
        </div>

        {showPreview && (
          <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
            <form onSubmit={handlePreview} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1">Country</label>
                  <input
                    type="text"
                    name="country"
                    value={previewForm.country}
                    onChange={handlePreviewChange}
                    className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">State</label>
                  <input
                    type="text"
                    name="state"
                    list="ls-india-states"
                    value={previewForm.state}
                    onChange={handlePreviewChange}
                    placeholder="e.g., Kerala"
                    className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">City</label>
                  <input
                    type="text"
                    name="city"
                    value={previewForm.city}
                    onChange={handlePreviewChange}
                    placeholder="e.g., Kochi"
                    className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">Order weight (kg)</label>
                  <input
                    type="number"
                    name="weightKg"
                    value={previewForm.weightKg}
                    onChange={handlePreviewChange}
                    min="0"
                    step="0.001"
                    placeholder="Leave blank to use fallback"
                    className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold mb-1">Order subtotal (₹)</label>
                  <input
                    type="number"
                    name="subtotal"
                    value={previewForm.subtotal}
                    onChange={handlePreviewChange}
                    min="0"
                    placeholder="e.g., 1200"
                    className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
                  />
                </div>
              </div>
              <Button type="submit" variant="secondary" disabled={isPreviewing}>
                {isPreviewing ? 'Calculating…' : 'Calculate Delivery Charge'}
              </Button>
            </form>

            <div className="rounded-xl border border-[#e8e4f0] bg-gray-50 p-4">
              {!preview ? (
                <p className="text-sm text-muted">Enter an address and weight to preview the charge.</p>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <p className="text-xs uppercase tracking-wide text-muted font-bold">Delivery charge</p>
                      <p className={`text-2xl font-extrabold ${preview.freeShippingApplied ? 'text-green-600' : 'text-primary'}`}>
                        {preview.freeShippingApplied ? 'FREE' : formatINR(preview.shippingFee)}
                      </p>
                    </div>
                    <StatusPill variant={preview.serviceable ? 'green' : 'red'}>
                      {preview.serviceable ? 'Serviceable' : 'Not serviceable'}
                    </StatusPill>
                  </div>

                  <div className="text-sm text-gray-700 space-y-1">
                    <p><span className="font-semibold">Zone:</span> {preview.zone ? preview.zone.name : 'Default rate (no zone matched)'}</p>
                    <p><span className="font-semibold">Chargeable weight:</span> {formatWeight(preview.totalWeightGrams)}</p>
                    <p><span className="font-semibold">Slab:</span> {preview.slab ? preview.slab.label : '—'}</p>
                    <p><span className="font-semibold">Free shipping above:</span> {preview.freeShippingThreshold > 0 ? formatINR(preview.freeShippingThreshold) : 'Disabled'}</p>
                  </div>

                  {preview.note && (
                    <p className={`text-xs rounded-lg px-3 py-2 ${preview.freeShippingApplied ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                      {preview.note}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        <datalist id="ls-india-states">
          {states.map((state) => <option key={state} value={state} />)}
        </datalist>
      </div>

      {/* Zones */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h4 className="font-bold">Delivery zones &amp; rate cards</h4>
          <span className="text-xs text-muted">
            Most specific zone wins: city → state → country · higher priority breaks ties
          </span>
        </div>

        {isLoading ? (
          <div className="card p-10 flex justify-center">
            <div className="w-7 h-7 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : sortedZones.length === 0 ? (
          <div className="card p-8 text-center">
            <p className="text-4xl mb-2">🚚</p>
            <p className="font-bold">No delivery zones yet</p>
            <p className="text-sm text-muted mt-1">
              Orders currently use the default charge above. Add a zone to charge by state/city + weight.
            </p>
            <div className="mt-4">
              <Button variant="primary" onClick={() => handleOpenZoneModal()}>➕ Add Your First Zone</Button>
            </div>
          </div>
        ) : (
          sortedZones.map((zone) => {
            const slabs = [...(zone.slabs || [])].sort((a, b) => (a.minWeight || 0) - (b.minWeight || 0));
            return (
              <div key={zone._id} className="card p-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-lg">📍</span>
                      <h5 className="font-bold">{zone.name}</h5>
                      <StatusPill variant={zone.isActive !== false ? 'green' : 'red'}>
                        {zone.isActive !== false ? 'Active' : 'Inactive'}
                      </StatusPill>
                      {zone.priority ? <StatusPill variant="blue">Priority {zone.priority}</StatusPill> : null}
                      {zone.freeShippingThreshold != null && (
                        zone.freeShippingThreshold > 0 ? (
                          <StatusPill variant="orange">
                            Free above {formatINR(zone.freeShippingThreshold)}
                          </StatusPill>
                        ) : (
                          <StatusPill variant="gray">No free shipping</StatusPill>
                        )
                      )}
                    </div>
                    <p className="text-xs text-muted mt-1">{locationSummary(zone)}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => handleOpenZoneModal(zone)}>✏️ Edit</Button>
                    <Button size="sm" variant="danger" onClick={() => handleDeleteZone(zone)} disabled={isSubmitting}>🗑️ Delete</Button>
                  </div>
                </div>

                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[420px] text-sm">
                    <thead>
                      <tr className="text-left text-xs uppercase tracking-wide text-muted">
                        <th className="py-1.5 pr-3 font-bold">Weight range</th>
                        <th className="py-1.5 px-3 font-bold">Delivery charge</th>
                      </tr>
                    </thead>
                    <tbody>
                      {slabs.length === 0 ? (
                        <tr>
                          <td colSpan="2" className="py-2 text-muted text-xs">No slabs — default charge applies.</td>
                        </tr>
                      ) : (
                        slabs.map((slab) => (
                          <tr key={slab._id || `${slab.minWeight}-${slab.maxWeight}`} className="border-t border-slate-100">
                            <td className="py-2 pr-3 font-medium">
                              {formatWeight(slab.minWeight)} – {slab.maxWeight == null ? '∞' : formatWeight(slab.maxWeight)}
                            </td>
                            <td className="py-2 px-3 font-bold text-primary">{formatINR(slab.charge)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {zone.notes && (
                  <p className="text-xs text-muted mt-2">📝 {zone.notes}</p>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Zone modal */}
      <Modal
        isOpen={isZoneModalOpen}
        onClose={handleCloseZoneModal}
        title={editingZone ? '✏️ Edit Delivery Zone' : '🚚 Add Delivery Zone'}
        subtitle={editingZone ? 'Update the location and weight rate card' : 'Choose where this rate card applies and how much each weight slab costs'}
        headerGradient="from-secondary to-indigo-600"
        maxWidth="max-w-3xl"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={handleCloseZoneModal} disabled={isSubmitting}>Cancel</Button>
            <Button variant="primary" onClick={handleSubmitZone} disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : editingZone ? '💾 Save Zone' : '➕ Create Zone'}
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSubmitZone} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Zone name <span className="text-red-500">*</span></label>
            <input
              type="text"
              name="name"
              value={zoneForm.name}
              onChange={handleZoneFieldChange}
              placeholder="e.g., Kerala Standard, Metro Cities Express"
              className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1">Country</label>
              <input
                type="text"
                name="country"
                value={zoneForm.country}
                onChange={handleZoneFieldChange}
                placeholder="India"
                className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
              />
              <p className="text-xs text-muted mt-1">Use "India" unless you ship internationally.</p>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">State / region</label>
              <input
                type="text"
                name="state"
                list="ls-india-states"
                value={zoneForm.state}
                onChange={handleZoneFieldChange}
                placeholder="Leave empty for all states"
                className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
              />
              <p className="text-xs text-muted mt-1">Empty = a country-wide rate card.</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">Cities (optional)</label>
            <input
              type="text"
              name="cities"
              value={zoneForm.cities}
              onChange={handleZoneFieldChange}
              placeholder="e.g., Kochi, Thrissur, Kozhikode"
              className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
            />
            <p className="text-xs text-muted mt-1">
              Comma separated. Leave empty to apply to the whole state. City zones beat state zones automatically.
            </p>
          </div>

          <div className="rounded-xl border border-[#e8e4f0] p-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="font-bold text-sm">Weight slabs <span className="text-red-500">*</span></p>
                <p className="text-xs text-muted">Weights are per order (all item weights × quantities added together).</p>
              </div>
              <Button size="sm" variant="outline" onClick={handleAddSlab}>➕ Add Slab</Button>
            </div>

            <div className="space-y-3 mt-4">
              {zoneForm.slabs.map((slab, index) => (
                <div key={slab.key} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-semibold mb-1 text-muted">
                      {index === 0 ? 'From (kg)' : `From (kg) — slab ${index + 1}`}
                    </label>
                    <input
                      type="number"
                      value={slab.fromKg}
                      onChange={(event) => handleSlabChange(slab.key, 'fromKg', event.target.value)}
                      min="0"
                      step="0.001"
                      placeholder="0"
                      className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-semibold mb-1 text-muted">Up to (kg)</label>
                    <input
                      type="number"
                      value={slab.toKg}
                      onChange={(event) => handleSlabChange(slab.key, 'toKg', event.target.value)}
                      min="0"
                      step="0.001"
                      placeholder="Blank = no limit"
                      className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-semibold mb-1 text-muted">Charge (₹)</label>
                    <input
                      type="number"
                      value={slab.charge}
                      onChange={(event) => handleSlabChange(slab.key, 'charge', event.target.value)}
                      min="0"
                      step="1"
                      placeholder="50"
                      className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
                    />
                  </div>
                  <div className="sm:col-span-1 flex sm:justify-end">
                    <button
                      type="button"
                      onClick={() => handleRemoveSlab(slab.key)}
                      disabled={zoneForm.slabs.length <= 1}
                      title="Remove slab"
                      className="px-2.5 py-2 rounded-lg text-red-600 bg-red-50 hover:bg-red-100 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <p className="text-xs text-muted mt-3">
              Tip: leave the last slab's "Up to" blank so any weight is covered. Orders above every slab use the default charge.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1">Free-shipping threshold override (₹)</label>
              <input
                type="number"
                name="freeShippingThreshold"
                value={zoneForm.freeShippingThreshold}
                onChange={handleZoneFieldChange}
                min="0"
                placeholder={`Inherit global (${formatINR(settings.freeShippingThreshold)})`}
                className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
              />
              <p className="text-xs text-muted mt-1">Blank = use global. 0 = never free in this zone.</p>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Priority</label>
              <input
                type="number"
                name="priority"
                value={zoneForm.priority}
                onChange={handleZoneFieldChange}
                className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
              />
              <p className="text-xs text-muted mt-1">Higher wins when two equally specific zones match.</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1">Internal notes (optional)</label>
            <textarea
              name="notes"
              value={zoneForm.notes}
              onChange={handleZoneFieldChange}
              rows="2"
              placeholder="e.g., Courier: Delhivery · Metro same-day"
              className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary resize-y"
            />
          </div>

          <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
            <input
              type="checkbox"
              name="isActive"
              checked={zoneForm.isActive}
              onChange={handleZoneFieldChange}
              className="w-4 h-4"
            />
            Active (used at checkout)
          </label>
        </form>
      </Modal>
    </div>
  );
};

export default DeliveryCharges;
