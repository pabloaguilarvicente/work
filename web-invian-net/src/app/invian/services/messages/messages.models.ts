/* eslint-disable @typescript-eslint/no-explicit-any */
export type SnackbarType = 'info' | 'success' | 'warning' | 'error';

export const typeAndIcon = [
    { type: 'info', icon: 'heroicons_solid:information-circle' },
    { type: 'success', icon: 'heroicons_solid:check-circle' },
    { type: 'warning', icon: 'heroicons_solid:exclamation-triangle' },
    { type: 'error', icon: 'heroicons_solid:x-circle' },
];

export interface InvianMessagesModels {
    type: SnackbarType;
    message: string;
    title?: string;
    subtitle?: string;
    action?: string;
    miliseconds?: number;
    value?: any;
}

export class InvianMessages {
    type: SnackbarType;
    message: string;
    title?: string;
    subtitle?: string;
    action?: string;
    miliseconds?: number;
    icon: string;
    classe: string;
    value?: any;

    constructor(data: InvianMessagesModels) {
        this.type = data.type;
        this.message = data.message;
        this.title = data.title;
        this.subtitle = data.subtitle;
        this.action = data.action;
        this.value = data.value;
        this.miliseconds = data.miliseconds || 3000;
        this.icon = typeAndIcon.find((item) => item.type === this.type)!.icon;
        this.classe = `invian-snackbar-${this.type}`;
    }
}
