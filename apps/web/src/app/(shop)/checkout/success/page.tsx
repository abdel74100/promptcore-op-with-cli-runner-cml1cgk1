'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle, Package, Clock, CreditCard } from 'lucide-react';
import { api } from '@/lib/api';

interface OrderDetails {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  currency: string;
  paymentStatus: string;
  createdAt: string;
  shippingAddress?: {
    firstName: string;
    lastName: string;
    addressLine1: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  subOrders: Array<{
    id: string;
    vendorName: string;
    status: string;
    total: number;
    itemCount: number;
  }>;
}

export default function CheckoutSuccessPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paymentIntentId = searchParams.get('payment_intent');
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!paymentIntentId) {
      setError('No payment information found');
      setIsLoading(false);
      return;
    }

    const fetchOrderDetails = async () => {
      const token = localStorage.getItem('auth_token');
      
      if (!token) {
        router.push('/login');
        return;
      }

      try {
        setIsLoading(true);
        const data = await api.get<OrderDetails>(
          `/orders/by-payment/${paymentIntentId}`,
          { token }
        );
        setOrder(data);
        
        // Clear cart from localStorage or state if needed
        if (typeof window !== 'undefined') {
          localStorage.removeItem('cart_draft');
        }
      } catch (err: any) {
        console.error('Error fetching order:', err);
        setError(err.message || 'Failed to load order details');
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrderDetails();
  }, [paymentIntentId, router]);

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-2xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-32 bg-gray-200 rounded-lg"></div>
            <div className="h-64 bg-gray-200 rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-2xl mx-auto">
          <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-8 rounded-lg text-center">
            <h2 className="text-2xl font-bold mb-4">Unable to Load Order</h2>
            <p className="mb-6">{error || 'Order details not found'}</p>
            <Link
              href="/dashboard/orders"
              className="inline-flex items-center px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              View My Orders
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-16">
      <div className="max-w-3xl mx-auto">
        {/* Success Header */}
        <div className="bg-green-50 border border-green-200 rounded-lg p-8 text-center mb-8">
          <div className="flex justify-center mb-4">
            <CheckCircle className="w-20 h-20 text-green-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Order Confirmed!
          </h1>
          <p className="text-lg text-gray-700 mb-4">
            Thank you for your purchase
          </p>
          <p className="text-gray-600">
            Order #{order.orderNumber}
          </p>
        </div>

        {/* Order Information Cards */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center mb-4">
              <CreditCard className="w-5 h-5 text-blue-600 mr-2" />
              <h3 className="font-semibold">Payment Status</h3>
            </div>
            <p className="text-2xl font-bold text-green-600">
              {order.paymentStatus === 'PAID' ? 'Paid' : order.paymentStatus}
            </p>
            <p className="text-gray-600 mt-2">
              {new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: order.currency,
              }).format(order.total)}
            </p>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center mb-4">
              <Package className="w-5 h-5 text-blue-600 mr-2" />
              <h3 className="font-semibold">Order Status</h3>
            </div>
            <p className="text-2xl font-bold text-blue-600">
              {order.status.charAt(0) + order.status.slice(1).toLowerCase()}
            </p>
            <p className="text-sm text-gray-600 mt-2">
              {order.subOrders.length} vendor{order.subOrders.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>

        {/* What's Next Section */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
          <div className="flex items-start">
            <Clock className="w-6 h-6 text-blue-600 mr-3 mt-1 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-blue-900 mb-2">What happens next?</h3>
              <ul className="space-y-2 text-sm text-blue-800">
                <li>• You'll receive an email confirmation shortly</li>
                <li>• Each vendor will process their part of your order</li>
                <li>• You'll get tracking information once items ship</li>
                <li>• You can track your order status in your dashboard</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Shipping Address */}
        {order.shippingAddress && (
          <div className="bg-white rounded-lg shadow p-6 mb-8">
            <h3 className="font-semibold mb-4">Shipping Address</h3>
            <div className="text-gray-700">
              <p className="font-medium">
                {order.shippingAddress.firstName} {order.shippingAddress.lastName}
              </p>
              <p>{order.shippingAddress.addressLine1}</p>
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
                {order.shippingAddress.postalCode}
              </p>
              <p>{order.shippingAddress.country}</p>
            </div>
          </div>
        )}

        {/* Vendor Orders */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h3 className="font-semibold mb-4">Order Details by Vendor</h3>
          <div className="space-y-4">
            {order.subOrders.map((subOrder) => (
              <div
                key={subOrder.id}
                className="border rounded-lg p-4 hover:border-blue-300 transition-colors"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-medium text-gray-900">
                      {subOrder.vendorName}
                    </h4>
                    <p className="text-sm text-gray-600 mt-1">
                      {subOrder.itemCount} item{subOrder.itemCount !== 1 ? 's' : ''}
                    </p>
                    <span className="inline-block mt-2 px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                      {subOrder.status.charAt(0) + subOrder.status.slice(1).toLowerCase()}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">
                      {new Intl.NumberFormat('en-US', {
                        style: 'currency',
                        currency: order.currency,
                      }).format(subOrder.total)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href={`/dashboard/orders/${order.id}`}
            className="inline-flex items-center justify-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            View Order Details
          </Link>
          <Link
            href="/products"
            className="inline-flex items-center justify-center px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
          >
            Continue Shopping
          </Link>
        </div>

        {/* Email Confirmation Notice */}
        <div className="mt-8 text-center text-sm text-gray-600">
          <p>
            A confirmation email has been sent to your registered email address.
          </p>
          <p className="mt-1">
            If you don't see it, please check your spam folder.
          </p>
        </div>
      </div>
    </div>
  );
}
