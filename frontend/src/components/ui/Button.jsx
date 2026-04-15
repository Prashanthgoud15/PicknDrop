const variantClasses = {
    primary: 'bg-yellow-400 hover:bg-yellow-500 text-gray-900 font-bold shadow-sm hover:shadow-md border border-transparent',
    secondary: 'bg-white hover:bg-gray-50 text-gray-900 font-semibold border border-gray-300 hover:border-gray-400',
    outline: 'bg-transparent hover:bg-yellow-50 text-yellow-700 font-bold border-2 border-yellow-400 hover:border-yellow-500',
    ghost: 'bg-transparent hover:bg-gray-100 text-gray-700 font-semibold border border-transparent',
    danger: 'bg-red-500 hover:bg-red-600 text-white font-bold border border-transparent',
};

const sizeClasses = {
    sm: 'px-3 py-1.5 text-xs rounded-md',
    md: 'px-5 py-2.5 text-sm rounded-lg',
    lg: 'px-7 py-3.5 text-sm rounded-lg',
};

const Button = ({
    children,
    variant = 'primary',
    size = 'md',
    className = '',
    disabled = false,
    onClick,
    type = 'button',
    ...props
}) => (
    <button
        type={type}
        onClick={onClick}
        disabled={disabled}
        className={`
            inline-flex items-center justify-center gap-2
            transition-all duration-200
            ${variantClasses[variant] || variantClasses.primary}
            ${sizeClasses[size] || sizeClasses.md}
            ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
            ${className}
        `}
        {...props}
    >
        {children}
    </button>
);

export default Button;
