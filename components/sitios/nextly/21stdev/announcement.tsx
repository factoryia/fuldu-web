"use client"

import { Badge, type BadgeProps } from '@/components/sitios/nextly/ui/badge';
import { cn } from '@/lib/utils';
import { type HTMLAttributes } from 'react';

// El aviso de 21st.dev que usa Nextly arriba del titulo, con el trazo sobrio de v0.
export type AnnouncementProps = BadgeProps;

export const Announcement = ({
  variant = 'outline',
  className,
  ...props
}: AnnouncementProps) => (
  <Badge
    variant={variant}
    className={cn(
      'max-w-full gap-2 rounded-full bg-background px-3 py-0.5 font-medium text-muted-foreground',
      className
    )}
    {...props}
  />
);

export type AnnouncementTitleProps = HTMLAttributes<HTMLDivElement>;

export const AnnouncementTitle = ({
  className,
  ...props
}: AnnouncementTitleProps) => (
  <div
    className={cn('flex items-center gap-2 truncate py-1', className)}
    {...props}
  />
);
