import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 cursor-pointer border-0',
  {
    variants: {
      variant: {
        default: 'bg-[#486B85] text-[#f5f7f5] hover:bg-[#37556b] shadow-sm',
        destructive: 'bg-red-600 text-white hover:bg-red-700',
        outline:
          'border border-solid border-[#93B4BC] bg-white/80 text-[#020608] hover:bg-[#CAD2CB]',
        secondary: 'bg-[#CAD2CB] text-[#020608] hover:bg-[#b7c2ba]',
        ghost: 'bg-transparent text-[#1C252B] hover:bg-[#CAD2CB]/60',
        pro: 'bg-gradient-to-r from-[#020608] via-[#1C252B] to-[#486B85] text-[#f5f7f5] hover:opacity-95 shadow-md',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-11 rounded-lg px-6 text-base',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
