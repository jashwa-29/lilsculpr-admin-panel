// File: lilsculpr-admin/src/pages/Shop/ShopCategories.jsx

import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button, Modal, StatusPill } from '../../components/common';
import {
  fetchProductsAdmin,
  fetchShopCategories,
  createShopCategory,
  updateShopCategory,
  deleteShopCategory,
  clearShopError,
  resetShopState,
} from '../../store/slices/shopSlice';

const emptyCategory = { name: '', icon: '📁', isActive: true, displayOrder: '0' };

export const ShopCategories = () => {
  const dispatch = useDispatch();
  const { products = [], categories = [], isSubmitting, error } =
    useSelector((state) => state.shop || { products: [], categories: [] });

  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState(emptyCategory);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    dispatch(fetchShopCategories());
    dispatch(fetchProductsAdmin());
    return () => {
      dispatch(resetShopState());
    };
  }, [dispatch]);

  useEffect(() => {
    if (error) {
      alert('Error: ' + error);
      dispatch(clearShopError());
    }
  }, [error, dispatch]);

  useEffect(() => {
    if (showSuccess) {
      const timer = setTimeout(() => setShowSuccess(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [showSuccess]);

  const productCountFor = (catId) =>
    (products || []).filter((p) => {
      const pid = p.category?._id || p.category;
      return String(pid) === String(catId);
    }).length;

  const handleOpenModal = (category = null) => {
    if (category) {
      setEditingCategory(category);
      setFormData({
        name: category.name || '',
        icon: category.icon || '📁',
        isActive: category.isActive !== false,
        displayOrder: category.displayOrder != null ? category.displayOrder : '0',
      });
    } else {
      setEditingCategory(null);
      setFormData(emptyCategory);
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingCategory(null);
    setFormData(emptyCategory);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const getCategoryColor = (name) => {
    const colors = {
      'Beginner Kits': 'bg-orange-100 text-orange-800',
      'Sculpting Tools': 'bg-blue-100 text-blue-800',
      'Project Kits': 'bg-green-100 text-green-800',
      'Gift Sets': 'bg-purple-100 text-purple-800',
      'Polymer Clay & Supplies': 'bg-yellow-100 text-yellow-800',
      'Polymer Clay': 'bg-yellow-100 text-yellow-800',
    };
    return colors[name] || 'bg-gray-100 text-gray-800';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert('Please enter a category name.');
      return;
    }

    try {
      if (editingCategory) {
        await dispatch(updateShopCategory({
          id: editingCategory._id,
          data: {
            name: formData.name.trim(),
            icon: formData.icon,
            isActive: formData.isActive,
            displayOrder: formData.displayOrder || 0,
          },
        })).unwrap();
        setSuccessMessage(`✅ Category "${formData.name}" updated!`);
      } else {
        await dispatch(createShopCategory({
          name: formData.name.trim(),
          icon: formData.icon,
          isActive: formData.isActive,
          displayOrder: formData.displayOrder || 0,
        })).unwrap();
        setSuccessMessage(`✅ Category "${formData.name}" created!`);
      }
      setShowSuccess(true);
      handleCloseModal();
      await dispatch(fetchShopCategories());
      await dispatch(fetchProductsAdmin());
    } catch (err) {
      alert('Failed to save category: ' + (err || 'Unknown error'));
    }
  };

  const handleDelete = async (categoryId) => {
    const usedCount = productCountFor(categoryId);

    if (usedCount > 0) {
      alert(`Cannot delete this category. It is used by ${usedCount} product(s). Please reassign or delete those products first.`);
      return;
    }

    const category = (categories || []).find((c) => c._id === categoryId);
    if (!window.confirm(`Are you sure you want to delete the category "${category?.name}"?`)) {
      return;
    }

    try {
      await dispatch(deleteShopCategory(categoryId)).unwrap();
      setSuccessMessage(`✅ Category "${category?.name}" deleted!`);
      setShowSuccess(true);
      await dispatch(fetchShopCategories());
      await dispatch(fetchProductsAdmin());
    } catch (err) {
      alert('Failed to delete category: ' + (err || 'Unknown error'));
    }
  };

  const sortedCategories = [...(categories || [])].sort((a, b) =>
    (a.displayOrder || 0) - (b.displayOrder || 0)
  );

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

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="font-nunito font-extrabold">Manage Shop Categories</h3>
          <p className="text-sm text-muted">
            {sortedCategories.length} categor{ sortedCategories.length !== 1 ? 'ies' : 'y' } · used by {products.length} products
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => {
            dispatch(fetchShopCategories());
            dispatch(fetchProductsAdmin());
          }}>
            🔄 Refresh
          </Button>
          <Button variant="primary" onClick={() => handleOpenModal()}>
            ➕ Add New Category
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sortedCategories.length === 0 ? (
          <p className="text-sm text-muted">No categories created yet.</p>
        ) : (
          sortedCategories.map((cat) => {
            const used = productCountFor(cat._id);
            return (
              <div key={cat._id} className="card p-4 flex flex-col gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center text-2xl">
                    {cat.icon || '📁'}
                  </div>
                  <div className="flex-1">
                    <div className="font-bold">{cat.name}</div>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${getCategoryColor(cat.name)}`}>
                      {used} product{used !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <StatusPill variant={cat.isActive !== false ? 'green' : 'red'}>
                    {cat.isActive !== false ? 'Active' : 'Inactive'}
                  </StatusPill>
                </div>
                <div className="flex gap-2 mt-2">
                  <Button size="sm" variant="outline" onClick={() => handleOpenModal(cat)} className="flex-1">
                    ✏️ Edit
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => handleDelete(cat._id)} disabled={used > 0} className="flex-1" title={used > 0 ? `Used by ${used} product(s)` : ''}>
                    🗑️ Delete
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <Modal
        isOpen={showModal}
        onClose={handleCloseModal}
        title={editingCategory ? '✏️ Edit Category' : '📁 Add New Category'}
        subtitle={editingCategory ? 'Update the category details' : 'Create a new category for the shop'}
        headerGradient="from-secondary to-indigo-600"
        maxWidth="max-w-md"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={handleCloseModal} disabled={isSubmitting}>Cancel</Button>
            <Button variant="primary" onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Saving...
                </>
              ) : (
                editingCategory ? '💾 Update Category' : '➕ Create Category'
              )}
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1">
              Category Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="e.g., Beginner Kits, Gift Sets"
              className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Icon (Emoji)</label>
            <input
              type="text"
              name="icon"
              value={formData.icon}
              onChange={handleInputChange}
              placeholder="e.g., 🎨, 🛠️, 🎁"
              className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
              maxLength="4"
            />
            <p className="text-xs text-muted mt-1">Enter an emoji for the category icon.</p>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Display Order</label>
            <input
              type="number"
              name="displayOrder"
              value={formData.displayOrder}
              onChange={handleInputChange}
              placeholder="0"
              className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
            />
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
            <input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleInputChange} className="w-4 h-4" />
            Active (visible on shop)
          </label>
        </form>
      </Modal>
    </div>
  );
};

export default ShopCategories;
