import React, { useCallback, useEffect, useState } from 'react';
import { endpoints } from '../../api/endpoints';
import {
  Button,
  Modal,
  SearchBar,
  StatsCard,
  StatusPill,
  Table,
} from '../../components/common';

const ORDER_STATUS_META = {
  pending: { label: 'Pending', variant: 'gray' },
  confirmed: { label: 'Confirmed', variant: 'blue' },
  processing: { label: 'Processing', variant: 'purple' },
  shipped: { label: 'Shipped', variant: 'orange' },
  delivered: { label: 'Delivered', variant: 'green' },
  cancelled: { label: 'Cancelled', variant: 'red' },
};

const PAYMENT_STATUS_META = {
  pending: { label: 'Pending', variant: 'yellow' },
  payment_confirming: { label: 'Confirming', variant: 'blue' },
  paid: { label: 'Paid', variant: 'green' },
  failed: { label: 'Failed', variant: 'red' },
  refunded: { label: 'Refunded', variant: 'purple' },
};

const ORDER_STATUS_OPTIONS = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

const formatINR = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

const formatDateTime = (d) => {
  if (!d) return '—';
  return new Date(d).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const ShopOrders = () => {
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    confirmed: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
    paidRevenue: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Modal & update form
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [statusForm, setStatusForm] = useState({
    orderStatus: 'confirmed',
    courierName: '',
    trackingNumber: '',
    trackingUrl: '',
    note: '',
    notifyCustomer: true,
  });
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateFeedback, setUpdateFeedback] = useState(null);

  const fetchOrders = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const params = {};
      if (orderStatusFilter !== 'all') params.orderStatus = orderStatusFilter;
      if (paymentStatusFilter !== 'all') params.paymentStatus = paymentStatusFilter;
      if (search.trim()) params.search = search.trim();
      if (dateFrom) params.from = dateFrom;
      if (dateTo) params.to = dateTo;

      const res = await endpoints.shop.getOrdersAdmin(params);
      if (res.data?.success) {
        setOrders(res.data.orders || []);
        if (res.data.stats) setStats(res.data.stats);
      } else {
        setError(res.data?.error || 'Failed to load orders.');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to load orders.');
    } finally {
      setIsLoading(false);
    }
  }, [orderStatusFilter, paymentStatusFilter, search, dateFrom, dateTo]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchOrders();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchOrders]);

  const openOrderModal = (order) => {
    setSelectedOrder(order);
    setUpdateFeedback(null);
    setStatusForm({
      orderStatus: order.orderStatus || 'pending',
      courierName: order.courierName || '',
      trackingNumber: order.trackingNumber || '',
      trackingUrl: order.trackingUrl || '',
      note: '',
      notifyCustomer: true,
    });
  };

  const closeOrderModal = () => {
    setSelectedOrder(null);
    setUpdateFeedback(null);
  };

  const handleClearFilters = () => {
    setSearch('');
    setOrderStatusFilter('all');
    setPaymentStatusFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;

    setIsUpdating(true);
    setUpdateFeedback(null);
    try {
      const res = await endpoints.shop.updateOrderStatus(selectedOrder.orderId, statusForm);
      if (res.data?.success) {
        const updated = res.data.order;
        setSelectedOrder(updated);
        setOrders((prev) =>
          prev.map((o) => (o.orderId === updated.orderId ? updated : o))
        );
        fetchOrders();

        if (statusForm.notifyCustomer && !res.data.emailSent) {
          setUpdateFeedback({
            type: 'warning',
            text: `Order updated to "${updated.orderStatus}", but email failed: ${res.data.emailError || 'Check SMTP settings'}`,
          });
        } else {
          setUpdateFeedback({
            type: 'success',
            text: res.data.message || `Order updated to ${updated.orderStatus}.`,
          });
        }
        setStatusForm((prev) => ({ ...prev, note: '' }));
      }
    } catch (err) {
      setUpdateFeedback({
        type: 'error',
        text: err.response?.data?.error || err.message || 'Failed to update order status.',
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleExportCSV = () => {
    const headers = [
      'Order ID',
      'Date',
      'Customer',
      'Email',
      'Phone',
      'City',
      'Pincode',
      'Items',
      'Subtotal',
      'Shipping',
      'Total',
      'Payment Status',
      'Order Status',
      'Payment ID',
      'Tracking Number',
      'Last Notified',
    ];
    const rows = orders.map((o) => [
      o.orderId,
      formatDateTime(o.createdAt),
      `${o.customerInfo?.firstName || ''} ${o.customerInfo?.lastName || ''}`.trim(),
      o.customerInfo?.email || '',
      o.customerInfo?.phone || '',
      o.shippingAddress?.city || '',
      o.shippingAddress?.pincode || '',
      (o.items || []).map((i) => `${i.productName} x${i.quantity}`).join('; '),
      o.subtotal || 0,
      o.shippingFee || 0,
      o.totalAmount || 0,
      o.paymentStatus || '',
      o.orderStatus || '',
      o.razorpayPaymentId || '',
      o.trackingNumber || '',
      o.lastNotifiedAt ? formatDateTime(o.lastNotifiedAt) : 'Not sent',
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shop-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns = [
    { key: 'order', title: 'Order' },
    { key: 'customer', title: 'Customer' },
    { key: 'items', title: 'Items' },
    { key: 'total', title: 'Amount' },
    { key: 'payment', title: 'Payment' },
    { key: 'status', title: 'Order Status' },
    { key: 'actions', title: 'Actions' },
  ];

  const renderRow = (order) => {
    const orderMeta = ORDER_STATUS_META[order.orderStatus] || ORDER_STATUS_META.pending;
    const payMeta = PAYMENT_STATUS_META[order.paymentStatus] || PAYMENT_STATUS_META.pending;
    const customerName = `${order.customerInfo?.firstName || ''} ${order.customerInfo?.lastName || ''}`.trim() || 'Customer';
    const itemCount = (order.items || []).reduce((sum, i) => sum + (i.quantity || 0), 0);
    const firstItem = order.items?.[0]?.productName || '—';

    return (
      <tr key={order._id || order.orderId} className="border-b border-border hover:bg-gray-50/70 transition-colors">
        <td className="px-4 py-3 whitespace-nowrap">
          <div className="font-bold text-gray-900">{order.orderId}</div>
          <div className="text-xs text-muted">{formatDateTime(order.createdAt)}</div>
        </td>
        <td className="px-4 py-3">
          <div className="font-semibold text-gray-800">{customerName}</div>
          <div className="text-xs text-muted">{order.customerInfo?.email}</div>
          <div className="text-xs text-muted">{order.customerInfo?.phone}</div>
        </td>
        <td className="px-4 py-3">
          <div className="font-semibold text-gray-800">
            {itemCount} {itemCount === 1 ? 'item' : 'items'}
          </div>
          <div className="text-xs text-muted truncate max-w-[200px]">
            {firstItem}
            {order.items?.length > 1 ? ` +${order.items.length - 1} more` : ''}
          </div>
        </td>
        <td className="px-4 py-3 whitespace-nowrap">
          <div className="font-extrabold text-gray-900">{formatINR(order.totalAmount)}</div>
          <div className="text-xs text-muted">
            Ship: {order.shippingFee ? formatINR(order.shippingFee) : 'Free'}
          </div>
        </td>
        <td className="px-4 py-3 whitespace-nowrap">
          <StatusPill variant={payMeta.variant}>{payMeta.label}</StatusPill>
          {order.razorpayPaymentId && (
            <div className="text-[11px] text-muted mt-1 font-mono">{order.razorpayPaymentId}</div>
          )}
        </td>
        <td className="px-4 py-3 whitespace-nowrap">
          <div className="flex flex-col items-start gap-1">
            <StatusPill variant={orderMeta.variant}>{orderMeta.label}</StatusPill>
            {order.lastNotifiedAt ? (
              <span className="text-[11px] text-green-700 font-semibold" title={`Last emailed ${formatDateTime(order.lastNotifiedAt)}`}>
                ✉️ Notified
              </span>
            ) : (
              <span className="text-[11px] text-gray-400">Not emailed yet</span>
            )}
          </div>
        </td>
        <td className="px-4 py-3 whitespace-nowrap">
          <Button variant="outline" size="sm" onClick={() => openOrderModal(order)}>
            View / Update
          </Button>
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-nunito text-xl font-extrabold text-gray-900">📦 Shop Orders</h3>
          <p className="text-sm text-muted">
            Filter orders, update fulfillment status, and send customer email notifications.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCSV} disabled={!orders.length}>
            ⬇ Export CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={fetchOrders}>
            🔄 Refresh
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatsCard label="Total Orders" value={stats.total} />
        <StatsCard
          label="To Process"
          value={stats.confirmed + stats.processing}
          color="text-blue-600"
        />
        <StatsCard label="Shipped" value={stats.shipped} color="text-orange-600" />
        <StatsCard label="Delivered" value={stats.delivered} color="text-green-600" />
        <StatsCard label="Paid Revenue" value={formatINR(stats.paidRevenue)} color="text-primary" />
      </div>

      {/* Filters */}
      <div className="card p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search order ID, name, email, phone, city, tracking..."
            />
          </div>
          <select
            value={orderStatusFilter}
            onChange={(e) => setOrderStatusFilter(e.target.value)}
            className="px-3 py-2 border-2 border-border rounded-xl text-sm font-semibold bg-white focus:border-secondary outline-none"
          >
            <option value="all">All Order Statuses</option>
            {ORDER_STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {ORDER_STATUS_META[st].label}
              </option>
            ))}
          </select>
          <select
            value={paymentStatusFilter}
            onChange={(e) => setPaymentStatusFilter(e.target.value)}
            className="px-3 py-2 border-2 border-border rounded-xl text-sm font-semibold bg-white focus:border-secondary outline-none"
          >
            <option value="all">All Payment Statuses</option>
            {Object.entries(PAYMENT_STATUS_META).map(([key, meta]) => (
              <option key={key} value={key}>
                Payment: {meta.label}
              </option>
            ))}
          </select>
          <Button variant="ghost" size="sm" onClick={handleClearFilters}>
            Clear Filters
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-muted">
          <span>Date range:</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="px-2.5 py-1.5 border border-border rounded-lg text-xs text-gray-800 bg-white"
          />
          <span>to</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="px-2.5 py-1.5 border border-border rounded-lg text-xs text-gray-800 bg-white"
          />
          <span className="ml-auto">Showing {orders.length} order{orders.length === 1 ? '' : 's'}</span>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-semibold">
          {error}
        </div>
      )}

      {/* Orders Table */}
      <div className="card overflow-hidden">
        <Table
          columns={columns}
          data={orders}
          renderRow={renderRow}
          isLoading={isLoading}
          emptyMessage="No orders match the selected filters."
        />
      </div>

      {/* Order Detail & Status Update Modal */}
      <Modal
        isOpen={!!selectedOrder}
        onClose={closeOrderModal}
        title={selectedOrder ? `Order ${selectedOrder.orderId}` : 'Order Details'}
        subtitle={selectedOrder ? `Placed ${formatDateTime(selectedOrder.createdAt)}` : ''}
        maxWidth="max-w-3xl"
      >
        {selectedOrder && (
          <div className="space-y-6">
            {/* Customer & Shipping */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-gray-50 border border-border space-y-1 text-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-muted mb-1">
                  Customer
                </div>
                <div className="font-bold text-gray-900">
                  {selectedOrder.customerInfo?.firstName} {selectedOrder.customerInfo?.lastName}
                </div>
                <div className="text-gray-700">{selectedOrder.customerInfo?.email}</div>
                <div className="text-gray-700">{selectedOrder.customerInfo?.phone}</div>
                <div className="pt-2 flex flex-wrap gap-2">
                  <StatusPill
                    variant={
                      (PAYMENT_STATUS_META[selectedOrder.paymentStatus] || PAYMENT_STATUS_META.pending).variant
                    }
                  >
                    Payment: {(PAYMENT_STATUS_META[selectedOrder.paymentStatus] || PAYMENT_STATUS_META.pending).label}
                  </StatusPill>
                  <StatusPill
                    variant={
                      (ORDER_STATUS_META[selectedOrder.orderStatus] || ORDER_STATUS_META.pending).variant
                    }
                  >
                    Order: {(ORDER_STATUS_META[selectedOrder.orderStatus] || ORDER_STATUS_META.pending).label}
                  </StatusPill>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-gray-50 border border-border space-y-1 text-sm">
                <div className="text-xs font-bold uppercase tracking-wider text-muted mb-1">
                  Shipping Address
                </div>
                <div className="font-bold text-gray-900">
                  {selectedOrder.shippingAddress?.fullName ||
                    `${selectedOrder.customerInfo?.firstName || ''} ${selectedOrder.customerInfo?.lastName || ''}`}
                </div>
                <div className="text-gray-700">
                  {selectedOrder.shippingAddress?.addressLine1}
                  {selectedOrder.shippingAddress?.addressLine2
                    ? `, ${selectedOrder.shippingAddress.addressLine2}`
                    : ''}
                </div>
                <div className="text-gray-700">
                  {selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state} -{' '}
                  {selectedOrder.shippingAddress?.pincode}
                </div>
                {selectedOrder.shippingAddress?.phone && (
                  <div className="text-gray-700">Phone: {selectedOrder.shippingAddress.phone}</div>
                )}
              </div>
            </div>

            {/* Items */}
            <div className="border border-border rounded-xl overflow-hidden">
              <div className="bg-gray-50 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-muted border-b border-border">
                Order Items
              </div>
              <div className="divide-y divide-border">
                {(selectedOrder.items || []).map((item, idx) => (
                  <div key={idx} className="px-4 py-3 flex items-center justify-between gap-3 text-sm">
                    <div>
                      <div className="font-semibold text-gray-900">{item.productName}</div>
                      <div className="text-xs text-muted">
                        Qty: {item.quantity} × {formatINR(item.price)}
                      </div>
                    </div>
                    <div className="font-bold text-gray-900">{formatINR(item.total)}</div>
                  </div>
                ))}
              </div>
              <div className="bg-gray-50 px-4 py-3 border-t border-border text-sm space-y-1">
                <div className="flex justify-between text-muted">
                  <span>Subtotal</span>
                  <span>{formatINR(selectedOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Shipping</span>
                  <span>{selectedOrder.shippingFee ? formatINR(selectedOrder.shippingFee) : 'Free'}</span>
                </div>
                <div className="flex justify-between font-extrabold text-gray-900 text-base pt-1 border-t border-border">
                  <span>Total</span>
                  <span>{formatINR(selectedOrder.totalAmount)}</span>
                </div>
              </div>
            </div>

            {/* Update Status & Customer Email Notification Form */}
            <form onSubmit={handleUpdateStatus} className="p-4 rounded-xl border-2 border-indigo-100 bg-indigo-50/30 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-nunito font-extrabold text-gray-900">
                  Update Order Status &amp; Notify Customer
                </h4>
                {selectedOrder.lastNotifiedAt && (
                  <span className="text-xs font-semibold text-green-700">
                    ✉️ Last notified: {formatDateTime(selectedOrder.lastNotifiedAt)}
                  </span>
                )}
              </div>

              {updateFeedback && (
                <div
                  className={`p-3 rounded-lg text-sm font-semibold ${
                    updateFeedback.type === 'success'
                      ? 'bg-green-50 text-green-800 border border-green-200'
                      : updateFeedback.type === 'warning'
                      ? 'bg-yellow-50 text-yellow-800 border border-yellow-200'
                      : 'bg-red-50 text-red-800 border border-red-200'
                  }`}
                >
                  {updateFeedback.text}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Order Status</label>
                  <select
                    value={statusForm.orderStatus}
                    onChange={(e) => setStatusForm((f) => ({ ...f, orderStatus: e.target.value }))}
                    className="w-full px-3 py-2 border-2 border-border rounded-xl text-sm font-semibold bg-white focus:border-secondary outline-none"
                  >
                    {ORDER_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {ORDER_STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Courier Name (optional)</label>
                  <input
                    type="text"
                    value={statusForm.courierName}
                    onChange={(e) => setStatusForm((f) => ({ ...f, courierName: e.target.value }))}
                    placeholder="e.g. DTDC, Delhivery, India Post"
                    className="w-full px-3 py-2 border-2 border-border rounded-xl text-sm bg-white focus:border-secondary outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tracking Number (optional)</label>
                  <input
                    type="text"
                    value={statusForm.trackingNumber}
                    onChange={(e) => setStatusForm((f) => ({ ...f, trackingNumber: e.target.value }))}
                    placeholder="AWB / Tracking ID"
                    className="w-full px-3 py-2 border-2 border-border rounded-xl text-sm bg-white focus:border-secondary outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tracking Link (optional)</label>
                  <input
                    type="url"
                    value={statusForm.trackingUrl}
                    onChange={(e) => setStatusForm((f) => ({ ...f, trackingUrl: e.target.value }))}
                    placeholder="https://..."
                    className="w-full px-3 py-2 border-2 border-border rounded-xl text-sm bg-white focus:border-secondary outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Note / Message to Customer (optional)
                </label>
                <textarea
                  rows={2}
                  value={statusForm.note}
                  onChange={(e) => setStatusForm((f) => ({ ...f, note: e.target.value }))}
                  placeholder="e.g. Dispatched today! Expected delivery in 3-5 business days."
                  className="w-full px-3 py-2 border-2 border-border rounded-xl text-sm bg-white focus:border-secondary outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-sm font-semibold text-gray-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={statusForm.notifyCustomer}
                    onChange={(e) =>
                      setStatusForm((f) => ({ ...f, notifyCustomer: e.target.checked }))
                    }
                    className="w-4 h-4 accent-primary rounded"
                  />
                  Send email notification to {selectedOrder.customerInfo?.email}
                </label>

                <Button type="submit" variant="primary" disabled={isUpdating}>
                  {isUpdating
                    ? 'Updating...'
                    : statusForm.notifyCustomer
                    ? 'Update & Send Email'
                    : 'Update Status'}
                </Button>
              </div>
            </form>

            {/* Status & Notification History */}
            {selectedOrder.statusHistory?.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-muted">
                  Status &amp; Notification History
                </div>
                <div className="space-y-2">
                  {[...selectedOrder.statusHistory].reverse().map((entry, idx) => {
                    const meta = ORDER_STATUS_META[entry.status] || ORDER_STATUS_META.pending;
                    return (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-gray-50 border border-border flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <StatusPill variant={meta.variant}>{meta.label}</StatusPill>
                          {entry.notifiedCustomer ? (
                            <span className="text-green-700 font-bold">✉️ Customer emailed</span>
                          ) : (
                            <span className="text-gray-500">No email sent</span>
                          )}
                          {entry.note && <span className="text-gray-700">— {entry.note}</span>}
                        </div>
                        <div className="text-muted">
                          {formatDateTime(entry.updatedAt)}
                          {entry.updatedBy ? ` • ${entry.updatedBy}` : ''}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

