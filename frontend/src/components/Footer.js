import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-900 text-white py-6 mt-auto">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          {/* Logo & Tagline */}
          <div className="flex items-center space-x-2">
            <GraduationCap className="w-5 h-5 text-blue-400" />
            <span className="text-sm font-medium">Study Companion</span>
            <span className="text-gray-500 text-xs">|</span>
            <span className="text-gray-400 text-xs">AI-powered learning</span>
          </div>

          {/* Quick Links */}
          <div className="flex flex-wrap justify-center gap-4 text-xs">
            <Link to="/features" className="text-gray-400 hover:text-white transition-colors">
              Features
            </Link>
            <Link to="/privacy" className="text-gray-400 hover:text-white transition-colors">
              Privacy
            </Link>
            <Link to="/terms" className="text-gray-400 hover:text-white transition-colors">
              Terms
            </Link>
            <Link to="/contact" className="text-gray-400 hover:text-white transition-colors">
              Contact
            </Link>
          </div>

          {/* Copyright */}
          <div className="text-xs text-gray-500">
            © {currentYear} Study Companion
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;