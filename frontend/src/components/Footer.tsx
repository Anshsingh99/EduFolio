export function Footer() {
  return (
    <footer
      id="contact"
      className="bg-gray-50 dark:bg-black text-gray-700 dark:text-neutral-200 py-12 border-t border-gray-200 dark:border-neutral-800 mt-auto transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-4 gap-8">
          {/* Branding Section */}
          <div>
            <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-neutral-100">
              ValidEdge
            </h3>
            <p className="text-gray-600 dark:text-neutral-400 text-sm">
              Trusted platform for student achievement verification and showcase.
            </p>
          </div>

          {/* About Section */}
          <div>
            <h4 className="text-sm font-semibold mb-4 text-gray-800 dark:text-neutral-300">
              About
            </h4>
            <ul className="space-y-2 text-sm text-gray-600 dark:text-neutral-400">
              <li>
                <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">
                  Our Mission
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">
                  Team
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">
                  Careers
                </a>
              </li>
            </ul>
          </div>

          {/* Legal Section */}
          <div>
            <h4 className="text-sm font-semibold mb-4 text-gray-800 dark:text-neutral-300">
              Legal
            </h4>
            <ul className="space-y-2 text-sm text-gray-600 dark:text-neutral-400">
              <li>
                <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">
                  Terms of Service
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">
                  Cookie Policy
                </a>
              </li>
            </ul>
          </div>

          {/* Contact Section */}
          <div>
            <h4 className="text-sm font-semibold mb-4 text-gray-800 dark:text-neutral-300">
              Contact
            </h4>
            <ul className="space-y-2 text-sm text-gray-600 dark:text-neutral-400">
              <li>
                <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">
                  Support
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">
                  Help Center
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">
                  Contact Us
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-gray-200 dark:border-neutral-800 mt-8 pt-8 text-center">
          <p className="text-gray-500 dark:text-neutral-500 text-sm">
            © 2025 ValidEdge. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
