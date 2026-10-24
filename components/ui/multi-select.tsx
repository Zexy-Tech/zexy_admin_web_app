'use client';

import * as React from 'react';
import { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, X, Search, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export interface MultiSelectOption {
  value: string | number;
  label: string;
  subLabel?: string;
  badge?: string;
  cityBadge?: string;
  genderBadge?: string;
}

export interface MultiSelectProps {
  id?: string;
  label?: string;
  placeholder?: string;
  options: MultiSelectOption[];
  selectedValues: (string | number)[];
  isAllSelected: boolean;
  onChange: (selected: (string | number)[], isAll: boolean) => void;
  allOptionLabel?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  className?: string;
  maxDisplayChips?: number;
  helperText?: string;
}

export function MultiSelect({
  id,
  label,
  placeholder = 'Select options...',
  options = [],
  selectedValues = [],
  isAllSelected = false,
  onChange,
  allOptionLabel = 'Select All',
  searchPlaceholder = 'Search...',
  emptyMessage = 'No options available',
  disabled = false,
  className,
  maxDisplayChips = 3,
  helperText,
}: MultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Focus search input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearchQuery('');
    }
  }, [isOpen]);

  const allAvailableValues = useMemo(() => options.map((opt) => opt.value), [options]);

  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      const matchLabel = opt.label?.toLowerCase().includes(q);
      const matchSubLabel = opt.subLabel?.toLowerCase().includes(q);
      const matchBadge = opt.badge?.toLowerCase().includes(q);
      const matchCity = opt.cityBadge?.toLowerCase().includes(q);
      const matchGender = opt.genderBadge?.toLowerCase().includes(q);
      return matchLabel || matchSubLabel || matchBadge || matchCity || matchGender;
    });
  }, [options, searchQuery]);

  const selectedSet = useMemo(() => new Set(selectedValues), [selectedValues]);

  const handleToggleOption = (value: string | number) => {
    if (isAllSelected) {
      // If "All" was selected and user clicks one item, uncheck it while keeping all other items
      const next = allAvailableValues.filter((v) => v !== value);
      onChange(next, false);
      return;
    }

    const next = new Set(selectedValues);
    if (next.has(value)) {
      next.delete(value);
    } else {
      next.add(value);
    }

    const nextArr = Array.from(next);
    const areAllNow = options.length > 0 && options.every((opt) => next.has(opt.value));
    onChange(nextArr, areAllNow);
  };

  const handleToggleAll = () => {
    if (isAllSelected) {
      // Deselect all
      onChange([], false);
    } else {
      // Select all
      onChange(allAvailableValues, true);
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange([], false);
  };

  const handleRemoveOne = (e: React.MouseEvent, value: string | number) => {
    e.stopPropagation();
    if (isAllSelected) {
      const next = allAvailableValues.filter((v) => v !== value);
      onChange(next, false);
    } else {
      const next = selectedValues.filter((v) => v !== value);
      onChange(next, false);
    }
  };

  // Label lookups for selected chips
  const optionsByValue = useMemo(() => {
    const map = new Map<string | number, MultiSelectOption>();
    for (const opt of options) map.set(opt.value, opt);
    return map;
  }, [options]);

  const effectiveSelectedCount = isAllSelected ? options.length : selectedValues.length;

  return (
    <div className={cn('relative w-full space-y-1.5', className)} ref={containerRef}>
      {label && (
        <label
          htmlFor={id}
          className="text-sm font-medium text-slate-800 dark:text-slate-200 flex items-center justify-between"
        >
          <span>{label}</span>
          <span className="text-xs font-normal text-muted-foreground">
            {isAllSelected
              ? `${allOptionLabel} (${options.length})`
              : effectiveSelectedCount > 0
              ? `${effectiveSelectedCount} of ${options.length} selected`
              : `0 of ${options.length} selected`}
          </span>
        </label>
      )}

      {/* Trigger Box */}
      <div
        id={id}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => {
          if (!disabled) setIsOpen((prev) => !prev);
        }}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
            e.preventDefault();
            setIsOpen((prev) => !prev);
          } else if (e.key === 'Escape') {
            setIsOpen(false);
          }
        }}
        className={cn(
          'min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background transition-colors cursor-pointer select-none',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          disabled && 'cursor-not-allowed opacity-50 bg-muted/40',
          isOpen && 'ring-2 ring-ring ring-offset-2'
        )}
      >
        <div className="flex items-center justify-between gap-2">
          {/* Selected Chips or Placeholder */}
          <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
            {isAllSelected ? (
              <Badge
                variant="secondary"
                className="rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-medium px-2.5 py-0.5 text-xs flex items-center gap-1.5"
              >
                <span>{allOptionLabel} ({options.length})</span>
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange([], false);
                  }}
                  className="rounded-full hover:bg-blue-200/60 p-0.5 text-blue-600"
                  title="Clear All"
                >
                  <X className="w-3 h-3" />
                </span>
              </Badge>
            ) : selectedValues.length > 0 ? (
              <>
                {selectedValues.slice(0, maxDisplayChips).map((val) => {
                  const opt = optionsByValue.get(val);
                  const display = opt?.label || String(val);
                  return (
                    <Badge
                      key={String(val)}
                      variant="secondary"
                      className="rounded-md bg-slate-100 text-slate-800 border border-slate-200 font-normal px-2 py-0.5 text-xs flex items-center gap-1 max-w-[200px] truncate"
                    >
                      <span className="truncate">{display}</span>
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => handleRemoveOne(e, val)}
                        className="rounded-full hover:bg-slate-300 p-0.5 text-slate-600 cursor-pointer"
                        title="Remove"
                      >
                        <X className="w-2.5 h-2.5" />
                      </span>
                    </Badge>
                  );
                })}
                {selectedValues.length > maxDisplayChips && (
                  <Badge
                    variant="outline"
                    className="rounded-md bg-slate-50 text-slate-600 border-slate-200 text-xs px-2 py-0.5 font-medium"
                  >
                    +{selectedValues.length - maxDisplayChips} more
                  </Badge>
                )}
              </>
            ) : (
              <span className="text-muted-foreground text-sm">{placeholder}</span>
            )}
          </div>

          {/* Right action icons */}
          <div className="flex items-center gap-1 text-slate-400">
            {effectiveSelectedCount > 0 && !disabled && (
              <button
                type="button"
                onClick={handleClear}
                className="p-1 rounded hover:bg-slate-100 hover:text-slate-600 transition-colors"
                title="Clear selection"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <ChevronDown
              className={cn(
                'w-4 h-4 transition-transform duration-200 text-slate-400',
                isOpen && 'rotate-180'
              )}
            />
          </div>
        </div>
      </div>

      {helperText && (
        <p className="text-xs text-muted-foreground">{helperText}</p>
      )}

      {/* Dropdown Popover */}
      {isOpen && !disabled && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 rounded-lg border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900 animate-in fade-in-0 zoom-in-95 duration-100">
          {/* Search Box */}
          <div className="p-2 border-b border-slate-100 dark:border-slate-800">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 pl-8 pr-3 text-xs outline-none focus:border-primary focus:bg-white dark:focus:bg-slate-900 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* "All" Option at the top */}
          {options.length > 0 && !searchQuery && (
            <div className="p-1 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30">
              <div
                role="button"
                tabIndex={0}
                onClick={handleToggleAll}
                className="flex items-center gap-2.5 px-3 py-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors text-xs font-semibold text-slate-900 dark:text-slate-100"
              >
                <div
                  className={cn(
                    'w-4 h-4 rounded border flex items-center justify-center transition-colors',
                    isAllSelected
                      ? 'bg-primary border-primary text-primary-foreground'
                      : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                  )}
                >
                  {isAllSelected && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
                <div className="flex items-center justify-between flex-1">
                  <span>{allOptionLabel}</span>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 font-normal">
                    {options.length} total
                  </Badge>
                </div>
              </div>
            </div>
          )}

          {/* Options List */}
          <div className="max-h-60 overflow-y-auto p-1 divide-y divide-slate-50 dark:divide-slate-800/40">
            {filteredOptions.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground px-4">
                {emptyMessage}
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isChecked = isAllSelected || selectedSet.has(opt.value);
                return (
                  <div
                    key={String(opt.value)}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleToggleOption(opt.value)}
                    className={cn(
                      'flex items-center gap-2.5 px-3 py-2 rounded-md cursor-pointer transition-colors text-xs',
                      isChecked
                        ? 'bg-blue-50/70 dark:bg-blue-950/30 text-blue-950 dark:text-blue-100 font-medium'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200'
                    )}
                  >
                    {/* Checkbox */}
                    <div
                      className={cn(
                        'w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors',
                        isChecked
                          ? 'bg-primary border-primary text-primary-foreground'
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                      )}
                    >
                      {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>

                    {/* Option Details */}
                    <div className="flex items-center justify-between flex-1 min-w-0 gap-2">
                      <div className="truncate">
                        <div className="truncate font-medium">{opt.label}</div>
                        {opt.subLabel && (
                          <div className="text-[11px] text-muted-foreground truncate">
                            {opt.subLabel}
                          </div>
                        )}
                      </div>

                      {/* Badges */}
                      <div className="flex items-center gap-1 shrink-0">
                        {opt.cityBadge && (
                          <Badge
                            variant="secondary"
                            className="text-[10px] h-4.5 px-1.5 font-normal bg-slate-100 text-slate-600 border border-slate-200"
                          >
                            {opt.cityBadge}
                          </Badge>
                        )}
                        {opt.genderBadge && (
                          <Badge
                            variant="secondary"
                            className={cn(
                              'text-[10px] h-4.5 px-1.5 font-normal capitalize border',
                              opt.genderBadge.toLowerCase() === 'female'
                                ? 'bg-pink-50 text-pink-700 border-pink-200'
                                : opt.genderBadge.toLowerCase() === 'male'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-purple-50 text-purple-700 border-purple-200'
                            )}
                          >
                            {opt.genderBadge}
                          </Badge>
                        )}
                        {opt.badge && (
                          <Badge
                            variant="outline"
                            className="text-[10px] h-4.5 px-1.5 font-normal"
                          >
                            {opt.badge}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="p-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/30">
            <span className="text-[11px] text-muted-foreground">
              {isAllSelected
                ? `All ${options.length} selected`
                : `${effectiveSelectedCount} of ${options.length} selected`}
            </span>
            <div className="flex items-center gap-1.5">
              {effectiveSelectedCount > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClear}
                  className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  Clear
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                onClick={() => setIsOpen(false)}
                className="h-7 px-3 text-xs"
              >
                Done
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
