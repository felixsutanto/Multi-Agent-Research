import type { ReactNode } from 'react';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ApprovalStatusProps {
  isApproved: boolean;
  approvedLabel: string;
  notApprovedLabel: string;
  className?: string;
}

// Status is never color alone: an icon and a word carry it too.
export function ApprovalStatus({
  isApproved,
  approvedLabel,
  notApprovedLabel,
  className,
}: ApprovalStatusProps): ReactNode {
  const Icon = isApproved ? CircleCheck : CircleAlert;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-medium',
        isApproved ? 'text-success' : 'text-warning',
        className,
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
      {isApproved ? approvedLabel : notApprovedLabel}
    </span>
  );
}
