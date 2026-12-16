import {
  Children,
  isValidElement,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import './select.css';

type SelectProps = {
  value?: string | number;
  disabled?: boolean;
  'aria-label'?: string;
  children: ReactNode;
  onValueChange: (value: string) => void;
};

export function Select({
  value,
  disabled,
  children,
  onValueChange,
  'aria-label': label,
}: SelectProps) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const search = useRef({ text: '', time: 0 });
  const [active, setActive] = useState<number | null>(null);
  const options = Children.toArray(children).flatMap((child) => {
    if (!isValidElement<{ value?: string | number; children: ReactNode }>(child)) return [];
    const text = Children.toArray(child.props.children).join('');
    return [{ text, value: String(child.props.value ?? text) }];
  });
  const selected = Math.max(
    0,
    options.findIndex((option) => option.value === String(value)),
  );
  const open = active !== null && !disabled && options.length > 0;
  const index = Math.min(active ?? selected, options.length - 1);

  useLayoutEffect(() => {
    const button = trigger.current;
    const list = menu.current;
    if (!open || !button || !list) return;
    function place() {
      const rect = button!.getBoundingClientRect();
      const below = window.innerHeight - rect.bottom - 14;
      const above = rect.top - 14;
      const flip = below < Math.min(320, list!.scrollHeight + 2) && above > below;
      const style = list!.style;
      style.minWidth = Math.min(window.innerWidth - 16, Math.max(164, rect.width)) + 'px';
      style.maxHeight = Math.min(320, flip ? above : below) + 'px';
      style.left =
        Math.max(8, Math.min(rect.left, window.innerWidth - list!.offsetWidth - 8)) + 'px';
      style.top = (flip ? rect.top - list!.offsetHeight - 6 : rect.bottom + 6) + 'px';
    }
    function dismiss(event: PointerEvent) {
      if (!button!.contains(event.target as Node) && !list!.contains(event.target as Node))
        setActive(null);
    }
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    document.addEventListener('pointerdown', dismiss);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      document.removeEventListener('pointerdown', dismiss);
    };
  }, [open, options.length]);

  useLayoutEffect(() => {
    if (open) menu.current?.children[index]?.scrollIntoView({ block: 'nearest' });
  }, [open, index]);

  function choose(i: number) {
    setActive(null);
    trigger.current?.focus({ preventScroll: true });
    if (options[i].value !== String(value)) onValueChange(options[i].value);
  }

  return (
    <>
      <button
        type="button"
        role="combobox"
        className="studio-select"
        ref={trigger}
        disabled={disabled || !options.length}
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open ? id + '-' + index : undefined}
        onBlur={() => setActive(null)}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          setActive(open ? null : selected);
        }}
        onKeyDown={(event) => {
          const key = event.key;
          if (key === 'Tab') {
            setActive(null);
            return;
          }
          if (key === 'Escape' && open) setActive(null);
          else if (key === 'Enter' || key === ' ') {
            if (open) choose(index);
            else setActive(selected);
          } else if (key === 'ArrowDown' || key === 'ArrowUp') {
            setActive(
              open
                ? Math.max(0, Math.min(options.length - 1, index + (key === 'ArrowDown' ? 1 : -1)))
                : selected,
            );
          } else if (key === 'Home') setActive(0);
          else if (key === 'End') setActive(options.length - 1);
          else if (key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
            const now = Date.now();
            const text =
              (now - search.current.time < 650 ? search.current.text : '') + key.toLowerCase();
            search.current = { text, time: now };
            const match = options.findIndex((option) => option.text.toLowerCase().startsWith(text));
            if (match >= 0) setActive(match);
          } else return;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        <span>{options[selected]?.text}</span>
        <ChevronDown size={15} aria-hidden />
      </button>
      {open &&
        createPortal(
          <div
            ref={menu}
            id={id}
            role="listbox"
            className="studio-options"
            aria-label={label ?? trigger.current?.labels?.[0]?.textContent ?? undefined}
            onMouseDown={(event) => event.preventDefault()}
          >
            {options.map((option, i) => (
              <div
                key={option.value}
                id={id + '-' + i}
                role="option"
                aria-selected={i === selected}
                data-active={i === index}
                onPointerMove={(e) => {
                  if (e.pointerType === 'mouse') setActive(i);
                }}
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  choose(i);
                }}
              >
                {option.text}
                {i === selected && <Check size={16} aria-hidden />}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
