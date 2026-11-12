'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sparkles, Video, Coins, User, Shield, Menu, X, ArrowRight } from 'lucide-react';
import { BRAND } from '@/config/brand';
import AuthMenu from '@/components/AuthMenu';

interface NavbarProps {
  currentCredits?: number;
}

export default function Navbar({ currentCredits }: NavbarProps) {
  const pathname = usePathname();
  const [credits, setCredits] = useState<number>(currentCredits ?? 100);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    // Poll or fetch user balance
    async function fetchBalance() {
      try {
        const res = await fetch('/api/jobs');
        if (res.ok) {
          const data = await res.json();
          if (typeof data.balance === 'number') {
            setCredits(data.balance);
          }
        }
      } catch {
        // use default state
      }
    }
    fetchBalance();
  }, [pathname]);

  const navLinks = [
    { href: '/', label: 'Trang chủ' },
    { href: '/create', label: 'Tạo video' },
    { href: '/pricing', label: 'Bảng giá' },
    { href: '/dashboard', label: 'Bảng điều khiển' },
  ];

  return (
    <header className="sticky top-0 z-50 bg-[#0B1220]/90 backdrop-blur-md border-b border-[#26324D] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 group focus-visible:ring-2 focus-visible:ring-[#FF9F1C] rounded-lg p-1"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF9F1C] to-[#FFB347] flex items-center justify-center text-[#0B1220] shadow-lg shadow-[#FF9F1C]/20 group-hover:scale-105 transition-transform">
            <Video className="w-5 h-5 fill-current" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-xl tracking-tight text-[#F8FAFC]">
              {BRAND.name}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-[#94A3B8] font-medium -mt-1">
              AI Video Platform
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`transition-colors py-1 ${
                  isActive
                    ? 'text-[#FF9F1C] border-b-2 border-[#FF9F1C]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* User Balance & Actions */}
        <div className="hidden sm:flex items-center gap-3">
          <AuthMenu />

          <Link
            href="/pricing"
            className="flex items-center gap-2 bg-[#121B2E] hover:bg-[#1A2540] border border-[#26324D] px-3.5 py-1.5 rounded-full text-sm text-[#F8FAFC] transition-colors group"
            title="Số dư credit hiện tại. Nhấn để nạp thêm."
          >
            <Coins className="w-4 h-4 text-[#FF9F1C]" />
            <span className="font-semibold text-[#FF9F1C]">{credits}</span>
            <span className="text-xs text-[#94A3B8]">credits</span>
            <span className="text-xs bg-[#FF9F1C]/10 text-[#FF9F1C] px-1.5 py-0.5 rounded font-medium group-hover:bg-[#FF9F1C] group-hover:text-[#0B1220] transition-colors">
              + Nạp
            </span>
          </Link>

          <Link
            href="/admin"
            className="p-2 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#121B2E] rounded-full border border-transparent hover:border-[#26324D] transition-colors"
            title="Trang quản trị (Admin)"
          >
            <Shield className="w-4 h-4" />
          </Link>

          <Link
            href="/create"
            className="flex items-center gap-1.5 bg-[#FF9F1C] hover:bg-[#FFB347] text-[#0B1220] px-4 py-2 rounded-full font-semibold text-sm transition-all shadow-md shadow-[#FF9F1C]/20 hover:scale-[1.02] active:scale-[0.98]"
          >
            <Sparkles className="w-4 h-4" />
            <span>Tạo video ngay</span>
          </Link>
        </div>

        {/* Mobile menu button */}
        <div className="flex sm:hidden items-center gap-2">
          <Link
            href="/pricing"
            className="flex items-center gap-1 bg-[#121B2E] border border-[#26324D] px-2.5 py-1 rounded-full text-xs text-[#FF9F1C] font-semibold"
          >
            <Coins className="w-3.5 h-3.5" />
            <span>{credits}</span>
          </Link>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-[#94A3B8] hover:text-[#F8FAFC] rounded-lg focus:outline-none"
            aria-label="Mở thanh điều hướng"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="sm:hidden bg-[#121B2E] border-b border-[#26324D] px-4 pt-2 pb-6 space-y-3">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-base font-medium text-[#F8FAFC] hover:bg-[#1A2540]"
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-[#26324D] flex flex-col gap-2">
            <AuthMenu variant="mobile" onNavigate={() => setMobileMenuOpen(false)} />
            <Link
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between px-3 py-2 rounded-lg text-sm text-[#94A3B8] hover:bg-[#1A2540]"
            >
              <span>Quản trị viên (Admin)</span>
              <Shield className="w-4 h-4" />
            </Link>
            <Link
              href="/create"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-2 bg-[#FF9F1C] text-[#0B1220] py-2.5 rounded-full font-semibold text-sm shadow-md"
            >
              <Sparkles className="w-4 h-4" />
              <span>Tạo video ngay</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
