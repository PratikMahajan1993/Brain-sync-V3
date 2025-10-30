import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Utility function to merge Tailwind CSS classes with clsx
 * This is a common pattern for conditional class names in React components
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

