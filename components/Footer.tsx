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
              <span className="block text-sm text-gray-400 mt-2">Registration Fee — ₦2,500</span>
            </nav>
          </div>

          <div>
            <h4 className="font-semibold text-white mb-4">Contact</h4>
            <address className="not-italic space-y-2 text-gray-400">
              <p>Behind Danax, Adamasingba, Mokola, Ibadan, Oyo State, Nigeria</p>
              <a href="tel:+2348162079136" className="block hover:text-accent transition-colors">+234 816 207 9136</a>
              <a href="mailto:lighthouseintelacademy@gmail.com" className="block hover:text-accent transition-colors">lighthouseintelacademy@gmail.com</a>
            </address>
            <div className="mt-4 flex gap-4">
              <a href="https://wa.me/2348162079136" target="_blank" rel="noopener noreferrer" className="text-green-500 hover:text-green-400 transition-colors" aria-label="Chat on WhatsApp">
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.182.288-.448.396-.739.099-.297.099-.574-.058-.834-.149-.247-.394-.59-.728-.895-.333-.305-.688-.628-.94-.965-.25-.336-.47-.537-.67-.74-.199-.2-.401-.42-.607-.642-.206-.22-.418-.44-.63-.652-.21-.213-.422-.42-.636-.626-.214-.205-.425-.407-.637-.61-.212-.203-.423-.404-.636-.607-.213-.204-.424-.404-.636-.607-.213-.204-.424-.404-.636-.607-.213-.204-.424-.404-.636-.607l-.003-.003c-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444z"/></svg>
              </a>
            </div>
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