import { useEffect } from 'react';

export interface AccentColor {
    key: string;
    label: string;
    swatch: string;
}

export const ACCENT_COLORS: AccentColor[] = [
    { key: 'indigo', label: 'Indigo', swatch: 'bg-indigo-600' },
    { key: 'blue', label: 'Ocean Blue', swatch: 'bg-blue-600' },
    { key: 'emerald', label: 'Emerald', swatch: 'bg-emerald-600' },
    { key: 'rose', label: 'Rose', swatch: 'bg-rose-600' },
    { key: 'amber', label: 'Amber', swatch: 'bg-amber-500' },
    { key: 'violet', label: 'Violet', swatch: 'bg-violet-600' },
    { key: 'teal', label: 'Teal', swatch: 'bg-teal-600' },
    { key: 'slate', label: 'Slate', swatch: 'bg-zinc-900 dark:bg-zinc-100' },
];

export function accentKey(key: string | undefined): string {
    return ACCENT_COLORS.some((c) => c.key === key) ? key! : 'indigo';
}

/** Mirrors the workspace accent onto <html> so portalled UI (toasts, dropdowns, dialogs) picks it up too. */
export function useDocumentAccent(key: string | undefined) {
    const accent = accentKey(key);

    useEffect(() => {
        document.documentElement.dataset.accent = accent;
        try {
            localStorage.setItem('app.accent', accent);
        } catch {
            // Storage can be unavailable (private mode); the server-rendered attribute still applies.
        }
    }, [accent]);

    return accent;
}
