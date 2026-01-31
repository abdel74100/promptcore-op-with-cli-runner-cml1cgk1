import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About Us',
  description: 'Learn more about our e-commerce platform',
};

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold text-gray-900 mb-6">About E-Shop</h1>
      
      <div className="prose prose-lg">
        <p className="text-gray-600 mb-6">
          Welcome to E-Shop, your trusted multi-vendor marketplace connecting buyers
          with quality products from verified vendors worldwide.
        </p>

        <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-4">Our Mission</h2>
        <p className="text-gray-600 mb-6">
          We strive to provide a seamless shopping experience that empowers both
          buyers and sellers. Our platform enables vendors to reach a global audience
          while providing customers with access to diverse, high-quality products.
        </p>

        <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-4">Why Choose Us</h2>
        <ul className="list-disc list-inside text-gray-600 space-y-2 mb-6">
          <li>Verified vendors and authentic products</li>
          <li>Secure payment processing</li>
          <li>Fast and reliable shipping</li>
          <li>Excellent customer support</li>
          <li>Competitive pricing</li>
          <li>Easy returns and refunds</li>
        </ul>

        <h2 className="text-2xl font-semibold text-gray-900 mt-8 mb-4">Our Values</h2>
        <div className="grid md:grid-cols-2 gap-6 mb-6">
          <div className="bg-gray-50 p-6 rounded-lg">
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Trust</h3>
            <p className="text-gray-600">
              We build trust through transparency, security, and reliability.
            </p>
          </div>
          <div className="bg-gray-50 p-6 rounded-lg">
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Quality</h3>
            <p className="text-gray-600">
              We ensure all products meet our strict quality standards.
            </p>
          </div>
          <div className="bg-gray-50 p-6 rounded-lg">
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Innovation</h3>
            <p className="text-gray-600">
              We continuously improve our platform with cutting-edge technology.
            </p>
          </div>
          <div className="bg-gray-50 p-6 rounded-lg">
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Support</h3>
            <p className="text-gray-600">
              We provide exceptional customer service and vendor support.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
