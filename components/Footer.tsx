import Link from "next/link";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faWhatsapp, faFacebook, faInstagram } from "@fortawesome/free-brands-svg-icons";

export function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
          <div className="md:col-span-2">
            <Link href="/" className="flex items-center gap-2 mb-4" aria-label="Lighthouse Intel Academy Home">
              <Image
                src="/Logo.png"
                alt="Lighthouse Intel Academy"
                width={180}
                height={98}
                className="h-12 w-auto object-contain"
              />
            </Link>
            <p className="text-gray-400 max-w-xs mb-4">
              Transforming the World, One Byte at a Time. Practical ICT, design, AI and data skills training at Ibadan&apos;s top hands-on tech academy.
            </p>
            <p className="text-sm text-gray-500">Grounded in Matthew 5:14 — &quot;You are the light of the world.&quot;</p>
          </div>

          <div>
            <h4 className="font-semibold text-white mb-4">Quick Links</h4>
            <nav className="space-y-2">
              <Link href="/about" className="block hover:text-accent transition-colors">About Us</Link>
              <Link href="/team" className="block hover:text-accent transition-colors">Our Team</Link>
              <Link href="/courses" className="block hover:text-accent transition-colors">Courses</Link>
              <Link href="/register" className="block hover:text-accent transition-colors">Register</Link>
              <Link href="/portal" className="block hover:text-accent transition-colors">Student Portal</Link>
              <Link href="/tutor" className="block hover:text-accent transition-colors">Tutor Portal</Link>
              <Link href="/community" className="block hover:text-accent transition-colors">Community</Link>
              <Link href="/showcase" className="block hover:text-accent transition-colors">Showcase</Link>
              <Link href="/verify" className="block hover:text-accent transition-colors">Verify Certificate</Link>
              <Link href="/contact" className="block hover:text-accent transition-colors">Contact</Link>
              <Link href="/faq" className="block hover:text-accent transition-colors">FAQ</Link>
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
                <FontAwesomeIcon icon={faWhatsapp} className="w-5 h-5" />
              </a>
              <a href="https://www.facebook.com/lighthouseintelacademy" target="_blank" rel="noopener noreferrer" aria-label="Facebook" title="Follow us on Facebook" className="w-10 h-10 rounded-full flex items-center justify-center bg-blue-600 text-white hover:bg-blue-500 transition-colors">
                <FontAwesomeIcon icon={faFacebook} className="w-5 h-5" />
              </a>
              <a href="https://www.instagram.com/lighthouse_intel_academy/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Follow us on Instagram" className="w-10 h-10 rounded-full flex items-center justify-center bg-pink-600 text-white hover:bg-pink-500 transition-colors">
                <FontAwesomeIcon icon={faInstagram} className="w-5 h-5" />
              </a>
              <a href="https://wa.me/2348162079136" target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" title="Chat with us on WhatsApp" className="w-10 h-10 rounded-full flex items-center justify-center bg-green-700 text-white hover:bg-green-600 transition-colors">
                <FontAwesomeIcon icon={faWhatsapp} className="w-5 h-5" />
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
            © {new Date().getFullYear()} Lighthouse Intel Academy. All rights reserved.
          </p>
          <div className="flex gap-6 text-sm">
            <Link href="/privacy" className="text-gray-400 hover:text-accent transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="text-gray-400 hover:text-accent transition-colors">Terms of Service</Link>
            <Link href="/resources" className="text-gray-400 hover:text-accent transition-colors">Study Guides</Link>
            <Link href="/materials" className="text-gray-400 hover:text-accent transition-colors">Class Slides</Link>
          </div>
          <p className="text-xs text-gray-500">Built with practice, passion & one byte at a time.</p>
        </div>
      </div>
    </footer>
  );
}