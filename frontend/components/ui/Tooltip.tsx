import React, { useEffect, useId, useRef } from 'react';

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';

interface TooltipProps {
  content?: React.ReactNode;
  children: React.ReactNode;
  side?: 'top' | 'bottom';
  align?: 'left' | 'center' | 'right';
  className?: string;
}

const SIDE_CLASS: Record<NonNullable<TooltipProps['side']>, string> = {
  top: 'bottom-full mb-2',
  bottom: 'top-full mt-2',
};

const ALIGN_CLASS: Record<NonNullable<TooltipProps['align']>, string> = {
  left: 'left-0',
  center: 'left-1/2 -translate-x-1/2',
  right: 'right-0',
};

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  side = 'top',
  align = 'center',
  className = '',
}) => {
  const tooltipId = useId();
  const wrapperRef = useRef<HTMLSpanElement>(null);

  // Le lecteur d'écran lit l'aide quand le focus arrive sur l'élément actif enveloppé
  // (souvent un bouton dans un <span>). Sans dépendances : suit un enfant remplacé au rendu.
  useEffect(() => {
    if (!content) return undefined;
    const target = wrapperRef.current?.querySelector<HTMLElement>(FOCUSABLE);
    if (!target) return undefined;
    const ids = (target.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
    if (ids.includes(tooltipId)) return undefined;
    target.setAttribute('aria-describedby', [...ids, tooltipId].join(' '));
    return () => {
      const rest = (target.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((id) => id && id !== tooltipId);
      if (rest.length > 0) target.setAttribute('aria-describedby', rest.join(' '));
      else target.removeAttribute('aria-describedby');
    };
  });

  if (!content) {
    return children;
  }

  return (
    <span ref={wrapperRef} className={`group relative inline-flex ${className}`}>
      {children}
      <span
        id={tooltipId}
        role="tooltip"
        className={`pointer-events-none absolute z-50 hidden max-w-[280px] rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-medium leading-5 text-slate-600 shadow-xl group-hover:block group-focus-within:block ${SIDE_CLASS[side]} ${ALIGN_CLASS[align]}`}
      >
        {content}
      </span>
    </span>
  );
};
