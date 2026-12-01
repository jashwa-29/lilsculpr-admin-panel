// File: lilsculpr-admin/src/pages/Shop/ShopProducts.jsx

import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button, Modal, SearchBar, Table, StatusPill } from '../../components/common';
import {
  fetchProductsAdmin,
  createProduct,
  updateProduct,
  deleteProduct,
  fetchShopCategories,
  clearShopError,
  resetShopState,
} from '../../store/slices/shopSlice';

const BACKEND_ORIGIN = 'https://backend.lilsculpr.com';

const emptyForm = {
  name: '',
  description: '',
  price: '',
  oldPrice: '',
  weight: '',
  weightUnit: 'g',
  category: '',
  badge: '',
  rating: '4.5',
  reviews: '0',
  specsText: '',
  isActive: true,
  inStock: true,
  featured: false,
  displayOrder: '0',
};

export const ShopProducts = () => {
  const dispatch = useDispatch();
  const { products = [], categories = [], isLoading, isSubmitting, error, lastUpdated } =
    useSelector((state) => state.shop || { products: [], categories: [] });

  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    dispatch(fetchProductsAdmin());
    dispatch(fetchShopCategories());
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

  const parseSpecs = (text) =>
    (text || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const handleOpenModal = (item = null) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        name: item.name || '',
        description: item.description || '',
        price: item.price != null ? item.price : '',
        oldPrice: item.oldPrice != null ? item.oldPrice : '',
        weight: item.weight != null && item.weight !== 0 ? item.weight : '',
        weightUnit: item.weightUnit === 'kg' ? 'kg' : 'g',
        category: item.category?._id || item.category || (categories.length > 0 ? categories[0]._id : ''),
        badge: item.badge || '',
        rating: item.rating != null ? item.rating : '4.5',
        reviews: item.reviews != null ? item.reviews : '0',
        specsText: (item.specs || []).join(', '),
        isActive: !!item.isActive,
        inStock: item.inStock !== false,
        featured: !!item.featured,
        displayOrder: item.displayOrder != null ? item.displayOrder : '0',
      });
      setImagePreview(item.imageUrl ? `${BACKEND_ORIGIN}${item.imageUrl}` : null);
    } else {
      setEditingItem(null);
      setFormData({
        ...emptyForm,
        category: categories.length > 0 ? categories[0]._id : '',
      });
      setImagePreview(null);
      setImageFile(null);
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
    setFormData(emptyForm);
    setImageFile(null);
    setImagePreview(null);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const maxSize = 5 * 1024 * 1024;
      if (file.size > maxSize) {
        alert(`File size exceeds 5MB limit. Selected file is ${(file.size / (1024 * 1024)).toFixed(2)}MB.`);
        e.target.value = '';
        setImageFile(null);
        setImagePreview(null);
        return;
      }
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
    } else {
      setImageFile(null);
      setImagePreview(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      alert('Please enter a product name.');
      return;
    }
    if (formData.price === '' || isNaN(Number(formData.price))) {
      alert('Please enter a valid price.');
      return;
    }
    if (!formData.category) {
      alert('Please select a category.');
      return;
    }
    if (formData.weight !== '' && (isNaN(Number(formData.weight)) || Number(formData.weight) < 0)) {
      alert('Please enter a valid weight (0 or more), or leave it blank.');
      return;
    }

    const submitData = new FormData();
    submitData.append('name', formData.name.trim());
    submitData.append('description', formData.description.trim());
    submitData.append('price', formData.price);
    submitData.append('oldPrice', formData.oldPrice || '');
    submitData.append('weight', formData.weight === '' ? '0' : formData.weight);
    submitData.append('weightUnit', formData.weightUnit || 'g');
    submitData.append('category', formData.category);
    submitData.append('badge', formData.badge.trim());
    submitData.append('rating', formData.rating || '4.5');
    submitData.append('reviews', formData.reviews || '0');
    submitData.append('specs', JSON.stringify(parseSpecs(formData.specsText)));
    submitData.append('isActive', formData.isActive);
    submitData.append('inStock', formData.inStock);
    submitData.append('featured', formData.featured);
    submitData.append('displayOrder', formData.displayOrder || '0');
    if (imageFile) submitData.append('image', imageFile);

    try {
      let result;
      if (editingItem) {
        result = await dispatch(updateProduct({ id: editingItem._id, formData: submitData })).unwrap();
        setSuccessMessage(`✅ "${formData.name}" updated successfully!`);
      } else {
        result = await dispatch(createProduct(submitData)).unwrap();
        setSuccessMessage(`✅ "${formData.name}" added to shop!`);
      }
      setShowSuccess(true);
      handleCloseModal();
      await dispatch(fetchProductsAdmin());
    } catch (err) {
      alert('Failed to save: ' + (err || 'Unknown error'));
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await dispatch(deleteProduct(id)).unwrap();
        setSuccessMessage('✅ Product deleted successfully!');
        setShowSuccess(true);
        await dispatch(fetchProductsAdmin());
      } catch (err) {
        alert('Failed to delete: ' + (err || 'Unknown error'));
      }
    }
  };

  const filteredProducts = (products || []).filter((item) => {
    if (!item) return false;
    const q = searchQuery.toLowerCase();
    const name = (item.name || '').toLowerCase();
    const desc = (item.description || '').toLowerCase();
    const cat = (item.categoryName || item.category?.name || '').toLowerCase();
    return name.includes(q) || desc.includes(q) || cat.includes(q);
  });

  const getCategoryColor = (categoryName) => {
    const colors = {
      'Beginner Kits': 'bg-orange-100 text-orange-800',
      'Sculpting Tools': 'bg-blue-100 text-blue-800',
      'Project Kits': 'bg-green-100 text-green-800',
      'Gift Sets': 'bg-purple-100 text-purple-800',
      'Polymer Clay & Supplies': 'bg-yellow-100 text-yellow-800',
      'Polymer Clay': 'bg-yellow-100 text-yellow-800',
    };
    return colors[categoryName] || 'bg-gray-100 text-gray-800';
  };

  const formatINR = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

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
          <h3 className="font-nunito font-extrabold">Manage Shop Products</h3>
          <p className="text-sm text-muted">
            {products.length} product{products.length !== 1 ? 's' : ''} · {categories.length} categories
            {lastUpdated && ` · Updated ${new Date(lastUpdated).toLocaleTimeString()}`}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => {
            dispatch(fetchProductsAdmin());
            dispatch(fetchShopCategories());
          }}>
            🔄 Refresh
          </Button>
          <Button variant="primary" onClick={() => handleOpenModal()}>
            ➕ Add New Product
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 max-w-sm">
          <SearchBar
            placeholder="🔍 Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <span className="text-xs text-muted">{filteredProducts.length} of {products.length} shown</span>
      </div>

      <div className="card overflow-hidden">
        <Table
          columns={[
            { key: 'image', title: 'Image' },
            { key: 'name', title: 'Product' },
            { key: 'category', title: 'Category' },
            { key: 'price', title: 'Price' },
            { key: 'weight', title: 'Weight' },
            { key: 'status', title: 'Status' },
            { key: 'actions', title: 'Actions' },
          ]}
          data={filteredProducts}
          isLoading={isLoading}
          emptyMessage={isLoading ? 'Loading products...' : 'No products found. Click "Add New Product" to get started.'}
          renderRow={(item) => {
            if (!item) return null;
            const imageUrl = item.imageUrl ? `${BACKEND_ORIGIN}${item.imageUrl}` : '';
            const categoryName = item.categoryName || item.category?.name || 'Other';
            return (
              <tr key={item._id || Math.random()} className="hover:bg-slate-50 border-b border-slate-50 last:border-b-0">
                <td className="px-4 py-3">
                  {imageUrl ? (
                    <img src={imageUrl} alt={item.name || 'Product'} className="w-16 h-16 object-cover rounded-lg" />
                  ) : (
                    <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center text-gray-400">No Image</div>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="font-semibold">{item.name || 'Untitled'}</div>
                  {item.badge && (
                    <span className="text-xs text-muted">🏷️ {item.badge}</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getCategoryColor(categoryName)}`}>
                    {item.category?.icon || '📁'} {categoryName}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="font-bold text-primary">{formatINR(item.price)}</div>
                  {item.oldPrice ? (
                    <div className="text-xs text-muted line-through">{formatINR(item.oldPrice)}</div>
                  ) : null}
                </td>
                <td className="px-4 py-3">
                  {item.weight != null && Number(item.weight) > 0 ? (
                    <span className="px-2 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                      ⚖️ {Number(item.weight)} {item.weightUnit === 'kg' ? 'kg' : 'g'}
                    </span>
                  ) : (
                    <span className="text-xs text-muted">Not set</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-1">
                    <StatusPill variant={item.isActive ? 'green' : 'red'}>
                      {item.isActive ? 'Active' : 'Inactive'}
                    </StatusPill>
                    {item.featured && <StatusPill variant="blue">★ Featured</StatusPill>}
                    {!item.inStock && <StatusPill variant="red">Out of Stock</StatusPill>}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => handleOpenModal(item)}>✏️ Edit</Button>
                    <Button size="sm" variant="danger" onClick={() => handleDelete(item._id)}>🗑️ Delete</Button>
                  </div>
                </td>
              </tr>
            );
          }}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingItem ? '✏️ Edit Product' : '➕ Add New Product'}
        subtitle={editingItem ? 'Update the product details' : 'Create a new product for the shop'}
        headerGradient="from-secondary to-indigo-600"
        maxWidth="max-w-2xl"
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
                editingItem ? '💾 Save Changes' : '➕ Create Product'
              )}
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold mb-1">Product Image</label>
              <div className="flex items-center gap-4">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="flex-1 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-white hover:file:bg-primary-dark"
                />
                {imagePreview && (
                  <img src={imagePreview} alt="Preview" className="w-16 h-16 object-cover rounded-lg border" />
                )}
              </div>
              <p className="text-xs text-muted mt-1">
                {editingItem ? 'Leave empty to keep the current image.' : 'Upload a JPG, PNG, or WebP image (max 5MB).'}
              </p>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold mb-1">Product Name <span className="text-red-500">*</span></label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="e.g., Little Sculptor Starter Kit"
                className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">Price (₹) <span className="text-red-500">*</span></label>
              <input
                type="number"
                name="price"
                value={formData.price}
                onChange={handleInputChange}
                placeholder="899"
                min="0"
                className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Old Price (₹)</label>
              <input
                type="number"
                name="oldPrice"
                value={formData.oldPrice}
                onChange={handleInputChange}
                placeholder="1199"
                min="0"
                className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">Weight (per unit)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  name="weight"
                  value={formData.weight}
                  onChange={handleInputChange}
                  placeholder="e.g., 500"
                  min="0"
                  step="any"
                  className="flex-1 min-w-0 px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
                />
                <select
                  name="weightUnit"
                  value={formData.weightUnit}
                  onChange={handleInputChange}
                  className="w-20 px-2 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary bg-white"
                >
                  <option value="g">g</option>
                  <option value="kg">kg</option>
                </select>
              </div>
              <p className="text-xs text-muted mt-1">Used for weight-based delivery charges at checkout.</p>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">Category <span className="text-red-500">*</span></label>
              <select
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary bg-white"
                required
              >
                <option value="">Select a category...</option>
                {(categories || []).map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.icon || '📁'} {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Badge</label>
              <input
                type="text"
                name="badge"
                value={formData.badge}
                onChange={handleInputChange}
                placeholder="e.g., Bestseller, New"
                className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1">Rating (0-5)</label>
              <input
                type="number"
                name="rating"
                value={formData.rating}
                onChange={handleInputChange}
                placeholder="4.5"
                min="0"
                max="5"
                step="0.1"
                className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">Reviews Count</label>
              <input
                type="number"
                name="reviews"
                value={formData.reviews}
                onChange={handleInputChange}
                placeholder="0"
                min="0"
                className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
              />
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

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold mb-1">Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="A short description of the product..."
                rows="3"
                className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary resize-y"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold mb-1">Specs / Highlights</label>
              <textarea
                name="specsText"
                value={formData.specsText}
                onChange={handleInputChange}
                placeholder="Comma separated, e.g., 12 Clay Tubs, 6 Tools, Video Tutorial QR"
                rows="2"
                className="w-full px-3 py-2 border border-[#e8e4f0] rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary resize-y"
              />
              <p className="text-xs text-muted mt-1">Separate multiple specs with commas.</p>
            </div>

            <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                <input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleInputChange} className="w-4 h-4" />
                Active
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                <input type="checkbox" name="inStock" checked={formData.inStock} onChange={handleInputChange} className="w-4 h-4" />
                In Stock
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                <input type="checkbox" name="featured" checked={formData.featured} onChange={handleInputChange} className="w-4 h-4" />
                ★ Featured
              </label>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ShopProducts;
