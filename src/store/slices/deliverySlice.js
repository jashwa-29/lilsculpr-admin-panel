// File: lilsculpr-admin/src/store/slices/deliverySlice.js
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { endpoints } from '../../api/endpoints';

export const DEFAULT_DELIVERY_SETTINGS = {
  freeShippingThreshold: 999,
  defaultCharge: 50,
  defaultWeightGrams: 500,
  allowUnserviceableCheckout: true,
};

export const fetchDeliverySettings = createAsyncThunk(
  'delivery/fetchSettings',
  async (_, { rejectWithValue }) => {
    try {
      const response = await endpoints.delivery.getSettings();
      if (response && response.success) {
        return {
          settings: response.settings || DEFAULT_DELIVERY_SETTINGS,
          states: response.states || [],
          countries: response.countries || [],
        };
      }
      return rejectWithValue(response?.error || 'Failed to load delivery settings');
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || error.message || 'Failed to load delivery settings');
    }
  }
);

export const updateDeliverySettings = createAsyncThunk(
  'delivery/updateSettings',
  async (data, { rejectWithValue }) => {
    try {
      const response = await endpoints.delivery.updateSettings(data);
      if (response && response.success) {
        return response.settings;
      }
      return rejectWithValue(response?.error || 'Failed to save delivery settings');
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || error.message || 'Failed to save delivery settings');
    }
  }
);

export const fetchDeliveryZones = createAsyncThunk(
  'delivery/fetchZones',
  async (_, { rejectWithValue }) => {
    try {
      const response = await endpoints.delivery.getZones();
      if (response && response.success) {
        return response.data || [];
      }
      return rejectWithValue(response?.error || 'Failed to fetch delivery zones');
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || error.message || 'Failed to fetch delivery zones');
    }
  }
);

export const createDeliveryZone = createAsyncThunk(
  'delivery/createZone',
  async (data, { rejectWithValue }) => {
    try {
      const response = await endpoints.delivery.createZone(data);
      if (response && response.success) {
        return response.data;
      }
      return rejectWithValue(response?.error || 'Failed to create delivery zone');
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || error.message || 'Failed to create delivery zone');
    }
  }
);

export const updateDeliveryZone = createAsyncThunk(
  'delivery/updateZone',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const response = await endpoints.delivery.updateZone(id, data);
      if (response && response.success) {
        return response.data;
      }
      return rejectWithValue(response?.error || 'Failed to update delivery zone');
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || error.message || 'Failed to update delivery zone');
    }
  }
);

export const deleteDeliveryZone = createAsyncThunk(
  'delivery/deleteZone',
  async (id, { rejectWithValue }) => {
    try {
      const response = await endpoints.delivery.deleteZone(id);
      if (response && response.success) {
        return id;
      }
      return rejectWithValue(response?.error || 'Failed to delete delivery zone');
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || error.message || 'Failed to delete delivery zone');
    }
  }
);

export const previewDeliveryQuote = createAsyncThunk(
  'delivery/preview',
  async (data, { rejectWithValue }) => {
    try {
      const response = await endpoints.delivery.preview(data);
      if (response && response.success) {
        return response.quote;
      }
      return rejectWithValue(response?.error || 'Failed to calculate delivery quote');
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || error.message || 'Failed to calculate delivery quote');
    }
  }
);

const initialState = {
  zones: [],
  settings: { ...DEFAULT_DELIVERY_SETTINGS },
  states: [],
  countries: [],
  isLoading: false,
  isSubmitting: false,
  isSavingSettings: false,
  isPreviewing: false,
  preview: null,
  error: null,
  lastUpdated: null,
};

const deliverySlice = createSlice({
  name: 'delivery',
  initialState,
  reducers: {
    clearDeliveryError: (state) => {
      state.error = null;
    },
    clearPreview: (state) => {
      state.preview = null;
    },
    resetDeliveryState: (state) => {
      state.zones = [];
      state.preview = null;
      state.error = null;
      state.isLoading = false;
      state.isSubmitting = false;
      state.isSavingSettings = false;
      state.isPreviewing = false;
    },
  },
  extraReducers: (builder) => {
    builder
      // ─── FETCH SETTINGS ─────────────────────────────────────────────
      .addCase(fetchDeliverySettings.fulfilled, (state, action) => {
        state.settings = { ...DEFAULT_DELIVERY_SETTINGS, ...(action.payload?.settings || {}) };
        state.states = action.payload?.states || [];
        state.countries = action.payload?.countries || [];
      })
      .addCase(fetchDeliverySettings.rejected, (state, action) => {
        state.error = action.payload || action.error?.message || 'Failed to load delivery settings';
      })

      // ─── SAVE SETTINGS ──────────────────────────────────────────────
      .addCase(updateDeliverySettings.pending, (state) => {
        state.isSavingSettings = true;
        state.error = null;
      })
      .addCase(updateDeliverySettings.fulfilled, (state, action) => {
        state.isSavingSettings = false;
        state.settings = { ...DEFAULT_DELIVERY_SETTINGS, ...(action.payload || {}) };
        state.lastUpdated = new Date().toISOString();
      })
      .addCase(updateDeliverySettings.rejected, (state, action) => {
        state.isSavingSettings = false;
        state.error = action.payload || action.error?.message || 'Failed to save delivery settings';
      })

      // ─── FETCH ZONES ────────────────────────────────────────────────
      .addCase(fetchDeliveryZones.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchDeliveryZones.fulfilled, (state, action) => {
        state.isLoading = false;
        state.zones = Array.isArray(action.payload) ? action.payload : [];
        state.lastUpdated = new Date().toISOString();
      })
      .addCase(fetchDeliveryZones.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || action.error?.message || 'Failed to fetch delivery zones';
      })

      // ─── CREATE ZONE ────────────────────────────────────────────────
      .addCase(createDeliveryZone.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(createDeliveryZone.fulfilled, (state, action) => {
        state.isSubmitting = false;
        if (action.payload) state.zones.unshift(action.payload);
        state.lastUpdated = new Date().toISOString();
      })
      .addCase(createDeliveryZone.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || action.error?.message || 'Failed to create delivery zone';
      })

      // ─── UPDATE ZONE ────────────────────────────────────────────────
      .addCase(updateDeliveryZone.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(updateDeliveryZone.fulfilled, (state, action) => {
        state.isSubmitting = false;
        const updated = action.payload;
        if (updated) {
          const index = state.zones.findIndex((zone) => zone._id === updated._id);
          if (index !== -1) state.zones[index] = updated;
        }
        state.lastUpdated = new Date().toISOString();
      })
      .addCase(updateDeliveryZone.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || action.error?.message || 'Failed to update delivery zone';
      })

      // ─── DELETE ZONE ────────────────────────────────────────────────
      .addCase(deleteDeliveryZone.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(deleteDeliveryZone.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.zones = state.zones.filter((zone) => zone._id !== action.payload);
        state.lastUpdated = new Date().toISOString();
      })
      .addCase(deleteDeliveryZone.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || action.error?.message || 'Failed to delete delivery zone';
      })

      // ─── PREVIEW QUOTE ──────────────────────────────────────────────
      .addCase(previewDeliveryQuote.pending, (state) => {
        state.isPreviewing = true;
        state.preview = null;
        state.error = null;
      })
      .addCase(previewDeliveryQuote.fulfilled, (state, action) => {
        state.isPreviewing = false;
        state.preview = action.payload;
      })
      .addCase(previewDeliveryQuote.rejected, (state, action) => {
        state.isPreviewing = false;
        state.error = action.payload || action.error?.message || 'Failed to calculate delivery quote';
      });
  },
});

export const { clearDeliveryError, clearPreview, resetDeliveryState } = deliverySlice.actions;
export default deliverySlice.reducer;
