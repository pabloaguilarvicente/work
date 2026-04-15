export const TOOLTIP_STYLES = {
    info: {
        bg: 'bg-info-50',
        text: 'text-info-500',
        bgDark: 'dark:bg-info-500',
        textDark: 'dark:text-info-50',
    },
    success: {
        bg: 'bg-success-50',
        text: 'text-success-500',
        bgDark: 'dark:bg-success-500',
        textDark: 'dark:text-success-50',
    },
    warning: {
        bg: 'bg-warning-50',
        text: 'text-warning-500',
        bgDark: 'dark:bg-warning-500',
        textDark: 'dark:text-warning-50',
    },
    error: {
        bg: 'bg-error-50',
        text: 'text-error-500',
        bgDark: 'dark:bg-error-500',
        textDark: 'dark:text-error-50',
    },
    accent: {
        bg: 'bg-[var(--fuse-text-default)]',
        text: 'text-white',
        bgDark: 'dark:bg-[var(--fuse-text-secondary)]',
        textDark: 'dark:text-[var(--fuse-bg-default)]',
    },
};

export type TooltipType = keyof typeof TOOLTIP_STYLES;
