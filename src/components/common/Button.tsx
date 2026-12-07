import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  isLoading = false,
  className = '',
  disabled,
  ...props
}) => {
  const variantStyles = {
    primary:
      'bg-[#0047AB] hover:bg-[#003888] text-white font-bold shadow-sm border border-[#0047AB]',
    secondary:
      'bg-[#FFC700]/20 hover:bg-[#FFC700]/35 text-[#121212] border border-[#FFC700] font-bold',
    danger:
      'bg-[#D91E2A] hover:bg-[#B01620] text-white border border-[#D91E2A] font-bold',
    ghost:
      'bg-transparent hover:bg-[#FFC700]/15 text-[#0047AB] hover:text-[#003888] font-semibold',
    outline:
      'bg-white border border-[#0047AB]/35 hover:border-[#0047AB] hover:bg-[#0047AB]/5 text-[#0047AB] font-semibold',
  };

  const sizeStyles = {
    sm: 'text-xs px-3.5 py-2 rounded-xl gap-1.5 min-h-[34px]',
    md: 'text-sm px-4 py-2.5 rounded-2xl gap-2 min-h-[42px]',
    lg: 'text-sm px-5 py-3.5 rounded-2xl gap-2 min-h-[50px]',
  };

  return (
    <button
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center transition-all duration-100 active:scale-[0.96] disabled:opacity-50 disabled:pointer-events-none tap-highlight ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {isLoading ? (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        icon
      )}
      {children}
    </button>
  );
};
