import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api/axios';

export const fetchFlexiBatches = createAsyncThunk(
  'flexiBatches/fetchAll',
  async (params = {}) => {
    const { status, classType, page = 1, limit = 50 } = params;
    const url = `/flexi-batches?page=${page}&limit=${limit}${status ? `&status=${status}` : ''}${classType ? `&classType=${classType}` : ''}`;
    const response = await api.get(url);
    const data = response.data;
    if (data.success) {
      return { data: data.data || [], pagination: data.pagination };
    }
    throw new Error('Failed to fetch flexi-batches');
  }
);

export const fetchFlexiByStudent = createAsyncThunk(
  'flexiBatches/fetchByStudent',
  async (studentId) => {
    const response = await api.get(`/flexi-batches/student/${studentId}`);
    if (response.data.success) {
      return response.data.data;
    }
    throw new Error(response.data.error || 'Failed to fetch flexi schedule');
  }
);

export const saveFlexiSchedule = createAsyncThunk(
  'flexiBatches/save',
  async ({ studentId, schedule, classType, notes }, { rejectWithValue }) => {
    try {
      const response = await api.post(`/flexi-batches/student/${studentId}`, {
        schedule,
        classType,
        notes,
      });
      if (response.data.success) {
        return response.data.data;
      }
      return rejectWithValue(response.data.error || 'Failed to save flexi-batch');
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || error.message);
    }
  }
);

export const updateFlexiBatchStatus = createAsyncThunk(
  'flexiBatches/updateStatus',
  async ({ id, status, notes }, { rejectWithValue }) => {
    try {
      const response = await api.put(`/flexi-batches/${id}`, { status, notes });
      if (response.data.success) {
        return response.data.data;
      }
      return rejectWithValue(response.data.error || 'Failed to update flexi-batch');
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || error.message);
    }
  }
);

export const deleteFlexiBatch = createAsyncThunk(
  'flexiBatches/delete',
  async (id, { rejectWithValue }) => {
    try {
      const response = await api.delete(`/flexi-batches/${id}`);
      if (response.data.success) {
        return id;
      }
      return rejectWithValue(response.data.error || 'Failed to delete flexi-batch');
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || error.message);
    }
  }
);

const initialState = {
  list: [],
  pagination: { total: 0, page: 1, pages: 1 },
  isLoading: false,
  error: null,
};

const flexiBatchSlice = createSlice({
  name: 'flexiBatches',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFlexiBatches.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchFlexiBatches.fulfilled, (state, action) => {
        state.isLoading = false;
        state.list = action.payload.data;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchFlexiBatches.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message;
      })
      .addCase(saveFlexiSchedule.fulfilled, (state, action) => {
        const saved = action.payload;
        const idx = state.list.findIndex(f => f._id === saved._id);
        if (idx >= 0) {
          state.list[idx] = saved;
        } else {
          state.list.unshift(saved);
        }
      })
      .addCase(updateFlexiBatchStatus.fulfilled, (state, action) => {
        const updated = action.payload;
        const idx = state.list.findIndex(f => f._id === updated._id);
        if (idx >= 0) state.list[idx] = updated;
      })
      .addCase(deleteFlexiBatch.fulfilled, (state, action) => {
        state.list = state.list.filter(f => f._id !== action.payload);
      });
  },
});

export const { clearError } = flexiBatchSlice.actions;
export default flexiBatchSlice.reducer;
