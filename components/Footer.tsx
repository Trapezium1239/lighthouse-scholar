import Link from "next/link";

export function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <Link href="/" className="flex items-center gap-2 mb-4" aria-label="Lighthouse Intel Academy Home">
              <svg className="w-8 h-8 text-accent" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/>
              </svg>
              <span className="text-xl font-bold text-white">Lighthouse Intel Academy</span>
            </Link>
            <p className="text-gray-400 max-w-xs mb-4">
              Transforming the World, One Byte at a Time. Practical ICT, design, AI and data skills training at Ibadan's top hands-on tech academy.
            </p>
            <p className="text-sm text-gray-500">Grounded in Matthew 5:14 — "You are the light of the world."</p>
          </div>

          <div>
            <h4 className="font-semibold text-white mb-4">Quick Links</h4>
            <nav className="space-y-2">
              <Link href="/about/" className="block hover:text-accent transition-colors">About Us</Link>
              <Link href="/team/" className="block hover:text-accent transition-colors">Our Team</Link>
              <Link href="/courses/" className="block hover:text-accent transition-colors">Courses</Link>
              <Link href="/register/" className="block hover:text-accent transition-colors">Register</Link>
              <Link href="/community/" className="block hover:text-accent transition-colors">Community</Link>
              <Link href="/showcase/" className="block hover:text-accent transition-colors">Showcase</Link>
              <Link href="/verify/" className="block hover:text-accent transition-colors">Verify Certificate</Link>
              <Link href="/contact/" className="block hover:text-accent transition-colors">Contact</Link>
              <Link href="/faq/" className="block hover:text-accent transition-colors">FAQ</Link>
            </nav>
          </div>

          <div>
            <h4 className="font-semibold text-white mb-4">Programmes</h4>
            <nav className="space-y-2">
              <Link href="/courses/#basic" className="block hover:text-accent transition-colors">Basic Class — ₦15,000</Link>
              <Link href="/courses/#master" className="block hover:text-accent transition-colors">Master Class — ₦20,000</Link>
              <Link href="/courses/#professional" className="block hover:text-accent transition-colors">Professional Class — ₦30,000</Link>
              <span className="block text-sm text-accent font-medium mt-2">Registration Fee — ₦2,500 (one-time, separate from course fee)</span>
              <span className="block text-sm text-gray-400">Payment of your fees secures your registration.</span>
            </nav>
          </div>

          <div>
            <h4 className="font-semibold text-white mb-4">Contact</h4>
            <address className="not-italic space-y-2 text-gray-400">
              <p>Behind Danax, Adamasingba, Mokola, Ibadan, Oyo State, Nigeria</p>
              <a href="tel:+2348162079136" className="block hover:text-accent transition-colors">+234 816 207 9136</a>
              <a href="mailto:lighthouseintelacademy@gmail.com" className="block hover:text-accent transition-colors">lighthouseintelacademy@gmail.com</a>
            </address>
            <h4 className="font-semibold text-white mt-5 mb-3">Follow &amp; Join Us</h4>
            <div className="flex flex-wrap gap-3">
              <a href="https://whatsapp.com/channel/0029Vb98ToiDJ6H7DbFYFJ3j" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp Channel" title="Join our WhatsApp Channel" className="w-10 h-10 rounded-full flex items-center justify-center bg-green-600 text-white hover:bg-green-500 transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.182.288-.448.396-.739.099-.297.099-.574-.058-.834-.149-.247-.394-.59-.728-.895-.333-.305-.688-.628-.94-.965-.25-.336-.47-.537-.67-.74-.199-.2-.401-.42-.607-.642-.206-.22-.418-.44-.63-.652-.21-.213-.422-.42-.636-.626-.214-.205-.425-.407-.637-.61-.212-.203-.423-.404-.636-.607-.213-.204-.424-.404-.636-.607-.213-.204-.424-.404-.636-.607-.213-.204-.424-.404-.636-.607l-.003-.003c-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444z"/></svg>
              </a>
              <a href="https://www.facebook.com/lighthouseintelacademy" target="_blank" rel="noopener noreferrer" aria-label="Facebook" title="Follow us on Facebook" className="w-10 h-10 rounded-full flex items-center justify-center bg-blue-600 text-white hover:bg-blue-500 transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M22 12a10 10 0 10-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.23.2 2.23.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.45 2.89h-2.33v6.99A10 10 0 0022 12z"/></svg>
              </a>
              <a href="https://www.instagram.com/lighthouse_intel_academy/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Follow us on Instagram" className="w-10 h-10 rounded-full flex items-center justify-center bg-pink-600 text-white hover:bg-pink-500 transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.72 3.72 0 01-1.38-.9 3.72 3.72 0 01-.9-1.38c-.16-.42-.36-1.06-.41-2.23-.06-1.27-.07-1.65-.07-4.85s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41 1.27-.06 1.65-.07 4.85-.07zM12 0C8.74 0 8.33.01 7.05.07 5.78.13 4.9.33 4.14.63c-.79.3-1.46.72-2.13 1.38A5.9 5.9 0 00.63 4.14C.33 4.9.13 5.78.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.06 1.27.26 2.15.56 2.91.3.79.72 1.46 1.38 2.13a5.9 5.9 0 002.13 1.38c.76.3 1.64.5 2.91.56C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c1.27-.06 2.15-.26 2.91-.56a5.9 5.9 0 002.13-1.38 5.9 5.9 0 001.38-2.13c.3-.76.5-1.64.56-2.91.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.06-1.27-.26-2.15-.56-2.91a5.9 5.9 0 00-1.38-2.13A5.9 5.9 0 0019.86.63c-.76-.3-1.64-.5-2.91-.56C15.67.01 15.26 0 12 0zm0 5.84A6.16 6.16 0 105.84 12 6.16 6.16 0 0012 5.84zm0 10.16A4 4 0 1116 12a4 4 0 01-4 4zm6.41-11.85a1.44 1.44 0 11-1.44-1.44 1.44 1.44 0 011.44 1.44z"/></svg>
              </a>
              <a href="https://wa.me/2348162079136" target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" title="Chat with us on WhatsApp" className="w-10 h-10 rounded-full flex items-center justify-center bg-green-700 text-white hover:bg-green-600 transition-colors">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.182.288-.448.396-.739.099-.297.099-.574-.058-.834-.149-.247-.394-.59-.728-.895-.333-.305-.688-.628-.94-.965-.25-.336-.47-.537-.67-.74-.199-.2-.401-.42-.607-.642-.206-.22-.418-.44-.63-.652-.21-.213-.422-.42-.636-.626-.214-.205-.425-.407-.637-.61-.212-.203-.423-.404-.636-.607-.213-.204-.424-.404-.636-.607-.213-.204-.424-.404-.636-.607-.213-.204-.424-.404-.636-.607l-.003-.003c-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444z"/></svg>
              </a>
            </div>
            <a
              href="https://whatsapp.com/channel/0029Vb98ToiDJ6H7DbFYFJ3j"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-green-400 hover:text-green-300 transition-colors"
            >
              Subscribe to our WhatsApp Channel
            </a>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-gray-500">
            © {new Date().getFullYear()} Lighthouse Intel Academy. Formerly Lighthouse Scholar. All rights reserved.
          </p>
          <div className="flex gap-6 text-sm">
            <Link href="/privacy/" className="text-gray-400 hover:text-accent transition-colors">Privacy Policy</Link>
            <Link href="/terms/" className="text-gray-400 hover:text-accent transition-colors">Terms of Service</Link>
          </div>
          <p className="text-xs text-gray-500">Built with practice, passion & one byte at a time.</p>
        </div>
      </div>
    </footer>
  );
}