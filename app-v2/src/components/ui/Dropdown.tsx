import { clsx } from 'clsx';
import { Check, ChevronDown } from 'lucide-react';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';

interface DropdownContextValue {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  selectedValue?: string;
  onSelect?: (value: string) => void;
}

const DropdownContext = createContext<DropdownContextValue | undefined>(undefined);

const useDropdownContext = () => {
  const context = useContext(DropdownContext);
  if (!context) {
    throw new Error('Dropdown components must be used within a Dropdown component');
  }
  return context;
};

export interface DropdownProps {
  children: React.ReactNode;
  value?: string;
  onValueChange?: (value: string) => void;
  className?: string;
}

export const Dropdown: React.FC<DropdownProps> = ({
  children,
  value,
  onValueChange,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Close dropdown on ESC
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEsc);
    }

    return () => {
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen]);

  const onSelect = (newValue: string) => {
    onValueChange?.(newValue);
    setIsOpen(false);
  };

  return (
    <DropdownContext.Provider value={{ isOpen, setIsOpen, selectedValue: value, onSelect }}>
      <div ref={dropdownRef} className={clsx('relative inline-block', className)}>
        {children}
      </div>
    </DropdownContext.Provider>
  );
};

export interface DropdownTriggerProps {
  children?: React.ReactNode;
  asChild?: boolean;
  className?: string;
}

export const DropdownTrigger: React.FC<DropdownTriggerProps> = ({
  children,
  asChild = false,
  className,
}) => {
  const { isOpen, setIsOpen } = useDropdownContext();

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children as React.ReactElement<any>, {
      onClick: () => setIsOpen(!isOpen),
      'aria-expanded': isOpen,
      'aria-haspopup': 'true',
    });
  }

  return (
    <button
      onClick={() => setIsOpen(!isOpen)}
      className={clsx(
        'flex items-center justify-between gap-2',
        'px-4 py-2 text-sm font-medium',
        'bg-surface border border-border rounded-md',
        'text-text hover:bg-surface-2',
        'focus:outline-none focus:ring-2 focus:ring-brand-500',
        'transition-colors',
        className
      )}
      aria-expanded={isOpen}
      aria-haspopup="true"
    >
      {children}
      <ChevronDown className={clsx('w-4 h-4 transition-transform', isOpen && 'rotate-180')} />
    </button>
  );
};

export interface DropdownContentProps {
  children: React.ReactNode;
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  className?: string;
}

export const DropdownContent: React.FC<DropdownContentProps> = ({
  children,
  align = 'start',
  sideOffset = 4,
  className,
}) => {
  const { isOpen } = useDropdownContext();

  if (!isOpen) return null;

  const alignClasses = {
    start: 'left-0',
    center: 'left-1/2 -translate-x-1/2',
    end: 'right-0',
  };

  return (
    <div
      className={clsx(
        'absolute z-50 min-w-[8rem] overflow-hidden',
        'bg-surface border border-border rounded-md shadow-lg',
        'animate-in fade-in-0 zoom-in-95 duration-100',
        alignClasses[align],
        className
      )}
      style={{ top: `calc(100% + ${sideOffset}px)` }}
      role="menu"
    >
      <div className="p-1">{children}</div>
    </div>
  );
};

export interface DropdownItemProps {
  children: React.ReactNode;
  value?: string;
  onSelect?: () => void;
  disabled?: boolean;
  className?: string;
}

export const DropdownItem: React.FC<DropdownItemProps> = ({
  children,
  value,
  onSelect: customOnSelect,
  disabled = false,
  className,
}) => {
  const { selectedValue, onSelect } = useDropdownContext();
  const isSelected = value !== undefined && value === selectedValue;

  const handleSelect = () => {
    if (disabled) return;

    if (value && onSelect) {
      onSelect(value);
    }

    customOnSelect?.();
  };

  return (
    <button
      role="menuitem"
      onClick={handleSelect}
      disabled={disabled}
      className={clsx(
        'relative flex w-full items-center gap-2',
        'px-3 py-2 text-sm rounded-sm',
        'text-text',
        !disabled && 'hover:bg-surface-2 cursor-pointer',
        disabled && 'opacity-50 cursor-not-allowed',
        'focus:outline-none focus:bg-surface-2',
        'transition-colors',
        className
      )}
    >
      {isSelected && <Check className="w-4 h-4 text-brand-500" />}
      <span className={clsx(isSelected && 'ml-0', !isSelected && 'ml-6')}>{children}</span>
    </button>
  );
};

export interface DropdownSeparatorProps {
  className?: string;
}

export const DropdownSeparator: React.FC<DropdownSeparatorProps> = ({ className }) => (
  <div className={clsx('my-1 h-px bg-border', className)} role="separator" />
);

export interface DropdownLabelProps {
  children: React.ReactNode;
  className?: string;
}

export const DropdownLabel: React.FC<DropdownLabelProps> = ({ children, className }) => (
  <div className={clsx('px-3 py-2 text-xs font-semibold text-textMuted', className)}>
    {children}
  </div>
);

// Example usage
export const DropdownExample: React.FC = () => {
  const [value, setValue] = useState('apple');

  return (
    <Dropdown value={value} onValueChange={setValue}>
      <DropdownTrigger>
        Select Fruit
      </DropdownTrigger>

      <DropdownContent>
        <DropdownLabel>Fruits</DropdownLabel>
        <DropdownItem value="apple">Apple</DropdownItem>
        <DropdownItem value="banana">Banana</DropdownItem>
        <DropdownItem value="orange">Orange</DropdownItem>
        <DropdownSeparator />
        <DropdownLabel>Vegetables</DropdownLabel>
        <DropdownItem value="carrot">Carrot</DropdownItem>
        <DropdownItem value="lettuce" disabled>
          Lettuce (Out of stock)
        </DropdownItem>
      </DropdownContent>
    </Dropdown>
  );
};

