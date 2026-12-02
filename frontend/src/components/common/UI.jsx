import { forwardRef } from 'react';

const VARIANTS = {
  primary:
    'bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] text-white hover:opacity-95 shadow-lg shadow-[#8B5CF6]/20',
  secondary:
    'bg-[#1C2231] text-[#F8FAFC] border border-[#30384A] hover:border-[#8B5CF6]/60 hover:bg-[#232A3C]',
  ghost: 'bg-transparent text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1C2231]/60',
  outline:
    'bg-transparent text-[#F8FAFC] border border-[#30384A] hover:border-[#8B5CF6] hover:text-white',
  success: 'bg-[#10B981] text-[#0B0D17] font-semibold hover:bg-[#0EA572]',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg',
  md: 'px-4 py-2.5 text-sm rounded-xl',
  lg: 'px-6 py-3 text-base rounded-xl',
};

export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', className = '', children, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});

export function Badge({ children, variant = 'default', className = '' }) {
  const styles = {
    default: 'bg-[#1C2231] text-[#94A3B8] border border-[#30384A]',
    accent: 'bg-[#8B5CF6]/15 text-[#A78BFA] border border-[#8B5CF6]/30',
    pink: 'bg-[#EC4899]/15 text-[#F472B6] border border-[#EC4899]/30',
    success: 'bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[variant] || styles.default} ${className}`}
    >
      {children}
    </span>
  );
}

export function Card({ children, className = '', hover = false, ...props }) {
  return (
    <div
      className={`rounded-2xl bg-[#141824] border border-[#30384A] ${
        hover ? 'transition-all duration-300 hover:border-[#8B5CF6]/60 hover:-translate-y-1 hover:shadow-xl hover:shadow-[#8B5CF6]/10' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-xl bg-[#1C2231] ${className}`} />;
}
