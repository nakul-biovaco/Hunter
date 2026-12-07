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
      'bg-[#133B6B] hover:bg-[#0E2D54] text-white font-bold shadow-sm border border-[#133B6B]',
    secondary:
      'bg-[#FFF7D6] hover:bg-[#FFE999] text-[#133B6B] border border-[#FFC700] font-bold',
    danger:
      'bg-[#D93829] hover:bg-[#AF291D] text-white border border-[#D93829] font-bold',
    ghost:
      'bg-transparent hover:bg-[#EDF2F9] text-[#133B6B] hover:text-[#0E2D54] font-semibold',
    outline:
      'bg-white border border-[#133B6B]/30 hover:border-[#133B6B] hover:bg-[#EDF2F9] text-[#133B6B] font-semibold',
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
