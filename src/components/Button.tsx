import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline';
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  fullWidth = false, 
  className = '', 
  ...props 
}) => {
  const baseStyle = "px-6 py-3 rounded-xl font-medium transition-colors duration-200 focus:outline-none";
  const widthStyle = fullWidth ? "w-full" : "";
  
  const variants = {
    primary: "bg-primary text-ivory hover:bg-goldHover",
    secondary: "bg-ivory text-primary border border-primary hover:bg-primaryHover hover:text-ivory",
    outline: "border-2 border-primary text-primary hover:bg-primary hover:text-ivory"
  };

  return (
    <button 
      className={`${baseStyle} ${variants[variant]} ${widthStyle} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};
