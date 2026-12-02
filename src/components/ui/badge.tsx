import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border border-solid px-2.5 py-0.5 text-xs font-bold transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-[#486B85] text-[#f5f7f5]',
        secondary: 'border-[#93B4BC] bg-[#CAD2CB] text-[#1C252B]',
        pro: 'border-[#93B4BC]/50 bg-[#020608] text-[#93B4BC]',
        outline: 'border-[#486B85] bg-transparent text-[#486B85]',
        warning: 'border-amber-500/40 bg-amber-100 text-amber-900',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
