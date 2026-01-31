import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'E-Commerce Platform',
  description: 'Modern e-commerce platform built with Next.js 14',
  keywords: ['ecommerce', 'shopping', 'marketplace'],
  authors: [{ name: 'E-Commerce Team' }],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://example.com',
    title: 'E-Commerce Platform',
    description: 'Modern e-commerce platform built with Next.js 14',
    siteName: 'E-Commerce',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="min-h-screen flex flex-col">
          <header className="border-b">
            <nav className="container mx-auto px-4 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-8">
                  <a href="/" className="text-xl font-bold">
                    E-Commerce
                  </a>
                  <div className="hidden md:flex space-x-6">
                    <a href="/products" className="hover:text-blue-600 transition">
                      Products
                    </a>
                    <a href="/vendors" className="hover:text-blue-600 transition">
                      Vendors
                    </a>
                    <a href="/categories" className="hover:text-blue-600 transition">
                      Categories
                    </a>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <a href="/search" className="hover:text-blue-600 transition">
                    Search
                  </a>
                  <a href="/cart" className="hover:text-blue-600 transition">
                    Cart
                  </a>
                  <a href="/auth/login" className="hover:text-blue-600 transition">
                    Login
                  </a>
                </div>
              </div>
            </nav>
          </header>
          <main className="flex-1">{children}</main>
          <footer className="border-t mt-auto">
            <div className="container mx-auto px-4 py-8">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                <div>
                  <h3 className="font-bold mb-4">About</h3>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li><a href="/about" className="hover:text-blue-600">About Us</a></li>
                    <li><a href="/contact" className="hover:text-blue-600">Contact</a></li>
                    <li><a href="/careers" className="hover:text-blue-600">Careers</a></li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-bold mb-4">Shop</h3>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li><a href="/products" className="hover:text-blue-600">All Products</a></li>
                    <li><a href="/categories" className="hover:text-blue-600">Categories</a></li>
                    <li><a href="/vendors" className="hover:text-blue-600">Vendors</a></li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-bold mb-4">Support</h3>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li><a href="/help" className="hover:text-blue-600">Help Center</a></li>
                    <li><a href="/shipping" className="hover:text-blue-600">Shipping Info</a></li>
                    <li><a href="/returns" className="hover:text-blue-600">Returns</a></li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-bold mb-4">Legal</h3>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li><a href="/privacy" className="hover:text-blue-600">Privacy Policy</a></li>
                    <li><a href="/terms" className="hover:text-blue-600">Terms of Service</a></li>
                    <li><a href="/cookies" className="hover:text-blue-600">Cookie Policy</a></li>
                  </ul>
                </div>
              </div>
              <div className="mt-8 pt-8 border-t text-center text-sm text-gray-600">
                <p>&copy; {new Date().getFullYear()} E-Commerce Platform. All rights reserved.</p>
              </div>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
