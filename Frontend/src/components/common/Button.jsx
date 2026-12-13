export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  type = 'button',
  onClick,
  ...props
}) {
  const variants = {
    primary:
      'bg-[#F97316] text-white hover:bg-[#EA580C] border border-transparent shadow-xs focus-visible:ring-[#F97316]/40',
    secondary:
      'bg-white text-[#F97316] border border-[#F97316] hover:bg-[#FFF7ED] focus-visible:ring-[#F97316]/30',
    outline:
      'bg-white text-[#1F2937] border border-[#E2E8F0] hover:bg-[#F8FAFC] focus-visible:ring-[#94A3B8]/30',
    danger:
      'bg-[#DC2626] text-white hover:bg-[#B91C1C] border border-transparent focus-visible:ring-[#DC2626]/40',
    dangerOutline:
      'bg-white text-[#DC2626] border border-[#FECACA] hover:bg-[#FEF2F2] focus-visible:ring-[#DC2626]/30',
    success:
      'bg-[#16A34A] text-white hover:bg-[#15803D] border border-transparent focus-visible:ring-[#16A34A]/40',
    ghost:
      'bg-transparent text-[#64748B] hover:text-[#1F2937] hover:bg-[#F1F5F9] border border-transparent',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs min-h-[34px]',
    md: 'px-4 py-2 text-sm min-h-[40px]',
    lg: 'px-6 py-3 text-base min-h-[46px]',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-3 disabled:opacity-50 disabled:cursor-not-allowed ${
        variants[variant] || variants.primary
      } ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
