// File: lilsculpr-admin/src/store/slices/shopSlice.js

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { endpoints } from '../../api/endpoints';

// ─── PRODUCTS ─────────────────────────────────────────────────────────

export const fetchProductsAdmin = createAsyncThunk(
  'shop/fetchProductsAdmin',
  async (_, { rejectWithValue }) => {
    try {
      const response = await endpoints.shop.getAllAdmin();
      if (response && response.success) {
        return { data: response.data || [] };
      }
      return rejectWithValue(response?.error || 'Failed to fetch products');
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch products');
    }
  }
);

export const createProduct = createAsyncThunk(
  'shop/createProduct',
  async (formData, { rejectWithValue }) => {
    try {
      const response = await endpoints.shop.create(formData);
      if (response && response.success) {
        return { data: response.data };
      }
      return rejectWithValue(response?.error || 'Failed to create product');
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to create product');
    }
  }
);

export const updateProduct = createAsyncThunk(
  'shop/updateProduct',
  async ({ id, formData }, { rejectWithValue }) => {
    try {
      const response = await endpoints.shop.update(id, formData);
      if (response && response.success) {
        return { data: response.data };
      }
      return rejectWithValue(response?.error || 'Failed to update product');
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to update product');
    }
  }
);

export const deleteProduct = createAsyncThunk(
  'shop/deleteProduct',
  async (id, { rejectWithValue }) => {
    try {
      await endpoints.shop.delete(id);
      return id;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to delete product');
    }
  }
);

// ─── CATEGORIES (for products) ────────────────────────────────────────

export const fetchShopCategories = createAsyncThunk(
  'shop/fetchCategories',
  async (_, { rejectWithValue }) => {
    try {
      const response = await endpoints.shop.getCategoriesAdmin();
      if (response && response.success) {
        return { data: response.data || [] };
      }
      return rejectWithValue(response?.error || 'Failed to fetch categories');
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch categories');
    }
  }
);

export const createShopCategory = createAsyncThunk(
  'shop/createCategory',
  async (data, { rejectWithValue }) => {
    try {
      const response = await endpoints.shop.createCategory(data);
      if (response && response.success) {
        return response.data;
      }
      return rejectWithValue(response?.error || 'Failed to create category');
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || error.message);
    }
  }
);

export const updateShopCategory = createAsyncThunk(
  'shop/updateCategory',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const response = await endpoints.shop.updateCategory(id, data);
      if (response && response.success) {
        return response.data;
      }
      return rejectWithValue(response?.error || 'Failed to update category');
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || error.message);
    }
  }
);

export const deleteShopCategory = createAsyncThunk(
  'shop/deleteCategory',
  async (id, { rejectWithValue }) => {
    try {
      const response = await endpoints.shop.deleteCategory(id);
      if (response && response.success) {
        return id;
      }
      return rejectWithValue(response?.error || 'Failed to delete category');
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || error.message);
    }
  }
);

const initialState = {
  products: [],
  categories: [],
  isLoading: false,
  isSubmitting: false,
  error: null,
  lastUpdated: null,
};

const shopSlice = createSlice({
  name: 'shop',
  initialState,
  reducers: {
    clearShopError: (state) => {
      state.error = null;
    },
    resetShopState: (state) => {
      state.products = [];
      state.categories = [];
      state.error = null;
      state.isLoading = false;
      state.isSubmitting = false;
    },
  },
  extraReducers: (builder) => {
    builder
      // ─── FETCH PRODUCTS (ADMIN) ────────────────────────────────────
      .addCase(fetchProductsAdmin.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchProductsAdmin.fulfilled, (state, action) => {
        state.isLoading = false;
        state.products = Array.isArray(action.payload?.data) ? action.payload.data : [];
        state.lastUpdated = new Date().toISOString();
      })
      .addCase(fetchProductsAdmin.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || action.error?.message || 'Failed to fetch products';
        state.products = [];
      })

      // ─── CREATE PRODUCT ────────────────────────────────────────────
      .addCase(createProduct.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(createProduct.fulfilled, (state, action) => {
        state.isSubmitting = false;
        if (action.payload?.data) {
          state.products.unshift(action.payload.data);
        }
        state.lastUpdated = new Date().toISOString();
      })
      .addCase(createProduct.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || action.error?.message || 'Failed to create product';
      })

      // ─── UPDATE PRODUCT ────────────────────────────────────────────
      .addCase(updateProduct.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(updateProduct.fulfilled, (state, action) => {
        state.isSubmitting = false;
        const updated = action.payload?.data;
        if (updated) {
          const index = state.products.findIndex(p => p._id === updated._id);
          if (index !== -1) state.products[index] = updated;
        }
        state.lastUpdated = new Date().toISOString();
      })
      .addCase(updateProduct.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || action.error?.message || 'Failed to update product';
      })

      // ─── DELETE PRODUCT ────────────────────────────────────────────
      .addCase(deleteProduct.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(deleteProduct.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.products = state.products.filter(p => p._id !== action.payload);
        state.lastUpdated = new Date().toISOString();
      })
      .addCase(deleteProduct.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || action.error?.message || 'Failed to delete product';
      })

      // ─── FETCH CATEGORIES ──────────────────────────────────────────
      .addCase(fetchShopCategories.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchShopCategories.fulfilled, (state, action) => {
        state.isLoading = false;
        state.categories = Array.isArray(action.payload?.data) ? action.payload.data : [];
      })
      .addCase(fetchShopCategories.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload || action.error?.message || 'Failed to fetch categories';
        state.categories = [];
      })

      // ─── CREATE CATEGORY ───────────────────────────────────────────
      .addCase(createShopCategory.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(createShopCategory.fulfilled, (state, action) => {
        state.isSubmitting = false;
        if (action.payload) {
          state.categories.push(action.payload);
        }
        state.lastUpdated = new Date().toISOString();
      })
      .addCase(createShopCategory.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || action.error?.message || 'Failed to create category';
      })

      // ─── UPDATE CATEGORY ───────────────────────────────────────────
      .addCase(updateShopCategory.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(updateShopCategory.fulfilled, (state, action) => {
        state.isSubmitting = false;
        const updated = action.payload;
        if (updated) {
          const index = state.categories.findIndex(c => c._id === updated._id);
          if (index !== -1) state.categories[index] = updated;
        }
        state.lastUpdated = new Date().toISOString();
      })
      .addCase(updateShopCategory.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || action.error?.message || 'Failed to update category';
      })

      // ─── DELETE CATEGORY ───────────────────────────────────────────
      .addCase(deleteShopCategory.pending, (state) => {
        state.isSubmitting = true;
        state.error = null;
      })
      .addCase(deleteShopCategory.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.categories = state.categories.filter(c => c._id !== action.payload);
        state.lastUpdated = new Date().toISOString();
      })
      .addCase(deleteShopCategory.rejected, (state, action) => {
        state.isSubmitting = false;
        state.error = action.payload || action.error?.message || 'Failed to delete category';
      });
  },
});

export const { clearShopError, resetShopState } = shopSlice.actions;
export default shopSlice.reducer;
