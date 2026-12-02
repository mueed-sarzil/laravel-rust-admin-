import { Button, Heading, Text } from '@fluxui-dev/react';
import { ExclamationTriangleIcon, TrashIcon } from '@fluxui-dev/react/icons';
import { useEffect } from 'react';

interface ConfirmDialogProps {
    open: boolean;
    title: string;
    description: string;
    confirmLabel?: string;
    cancelLabel?: string;
    loading?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

export function ConfirmDialog({
    open,
    title,
    description,
    confirmLabel = 'Yes, delete it',
    cancelLabel = 'Cancel',
    loading = false,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    useEffect(() => {
        if (!open) return;
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape' && !loading) {
                onCancel();
            }
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [open, loading, onCancel]);

    if (!open) return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
            <div
                onClick={() => !loading && onCancel()}
                className="fixed inset-0 bg-zinc-950/50 backdrop-blur-sm transition-opacity"
            />

            <div className="animate-fade-up relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-elevated dark:border-white/10 dark:bg-zinc-900">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(60%_100%_at_50%_0%,color-mix(in_oklab,var(--color-rose-500)_14%,transparent),transparent)]"
                />

                <div className="relative px-6 pt-7 pb-6 text-center">
                    <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-rose-50 ring-1 ring-rose-100 dark:bg-rose-500/12 dark:ring-rose-500/20">
                        <ExclamationTriangleIcon className="size-7 text-rose-600 dark:text-rose-400" />
                    </div>

                    <Heading id="confirm-dialog-title" size="lg" level={2} className="mt-5 text-lg! font-semibold!">
                        {title}
                    </Heading>

                    <Text className="mt-2 text-sm leading-relaxed">{description}</Text>
                </div>

                <div className="relative flex flex-col-reverse gap-2 border-t border-zinc-100 bg-zinc-50/70 px-6 py-4 sm:flex-row sm:justify-end dark:border-white/6 dark:bg-white/2">
                    <Button
                        type="button"
                        variant="ghost"
                        disabled={loading}
                        onClick={onCancel}
                        autoFocus
                        className="focus-visible:ring-2 focus-visible:ring-accent/40 sm:min-w-24"
                    >
                        {cancelLabel}
                    </Button>
                    <Button
                        type="button"
                        variant="danger"
                        icon={TrashIcon}
                        loading={loading}
                        onClick={onConfirm}
                        className="sm:min-w-32"
                    >
                        {confirmLabel}
                    </Button>
                </div>
            </div>
        </div>
    );
}
