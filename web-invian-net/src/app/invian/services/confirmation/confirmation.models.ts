/* eslint-disable @typescript-eslint/no-explicit-any */
import { FuseConfirmationConfig } from '@fuse/services/confirmation/confirmation.types';

export interface TemplateI {
    label: string;
    class?: string;
    href?: string;
    text: string;
    translation_values?: any;
}

export const presentCloseConfig: FuseConfirmationConfig = {
    title: 'discard_changes.label',
    template: [
        {
            label: 'span',
            text: 'discard_changes.message',
        },
        {
            label: 'strong',
            text: 'discard_changes.warning',
        },
    ],
    icon: {
        show: true,
        name: 'heroicons_outline:exclamation-triangle',
        color: 'warn',
    },
    actions: {
        confirm: { show: true, label: 'discard_changes.confirm', color: 'warn' },
        cancel: { show: true, label: 'cancel.label' },
    },
    dismissible: true,
};

export const deleteConfig: FuseConfirmationConfig = {
    title: 'delete_confirmation.label',
    template: [
        {
            label: 'span',
            text: 'delete_confirmation.message',
        },
        {
            label: 'strong',
            text: 'delete_confirmation.warning',
        },
    ],
    icon: {
        show: true,
        name: 'heroicons_outline:trash',
        color: 'warn',
    },
    actions: {
        confirm: { show: true, label: 'delete.label', color: 'warn' },
        cancel: { show: true, label: 'cancel.label' },
    },
    dismissible: true,
};

export const hideLicenceConfig: FuseConfirmationConfig = {
    title: 'hide_licence.label',
    message: 'hide_licence.detail',
    icon: {
        show: true,
        name: 'heroicons_outline:eye-slash',
        color: 'primary',
    },
    actions: {
        confirm: { show: true, label: 'hide.label', color: 'primary' },
        cancel: { show: true, label: 'cancel.label' },
    },
    dismissible: true,
};

export const disableLicenceConfig: FuseConfirmationConfig = {
    title: 'disable_licence.label',
    message: 'disable_licence.detail',
    icon: {
        show: true,
        name: 'heroicons_outline:no-symbol',
        color: 'primary',
    },
    actions: {
        confirm: { show: true, label: 'disable.label', color: 'primary' },
        cancel: { show: true, label: 'cancel.label' },
    },
    dismissible: true,
};

export const requireActivityConfig: FuseConfirmationConfig = {
    title: 'require_activity.label',
    message: 'require_activity.detail',
    icon: {
        show: true,
        name: 'mat_outline:priority_high',
        color: 'primary',
    },
    actions: {
        confirm: { show: true, label: 'require.label', color: 'primary' },
        cancel: { show: true, label: 'cancel.label' },
    },
    dismissible: true,
};

export const requireInputConfig: FuseConfirmationConfig = {
    title: 'require_input.label',
    message: 'require_input.detail',
    icon: {
        show: true,
        name: 'mat_outline:priority_high',
        color: 'primary',
    },
    actions: {
        confirm: { show: true, label: 'require.label', color: 'primary' },
        cancel: { show: true, label: 'cancel.label' },
    },
    dismissible: true,
};

export const requireInputWithAsteriskConfig: FuseConfirmationConfig = {
    title: 'require_input.label',
    message: 'require_input.detail',
    icon: {
        show: true,
        name: 'mat_solid:emergency',
        color: 'primary',
    },
    actions: {
        confirm: { show: true, label: 'require.label', color: 'primary' },
        cancel: { show: true, label: 'cancel.label' },
    },
    dismissible: true,
};

export const unassignFaceConfig: FuseConfirmationConfig = {
    title: 'delete_licence.label',
    message: 'delete_licence.message',
    icon: {
        show: true,
        name: 'heroicons_outline:trash',
        color: 'warn',
    },
    actions: {
        confirm: { show: true, label: 'delete.label', color: 'warn' },
        cancel: { show: true, label: 'cancel.label' },
    },
    dismissible: true,
};

export const changeEnvironmentConfig: FuseConfirmationConfig = {
    title: 'environment.change',
    template: [
        {
            label: 'strong',
            text: 'environment.change_warning',
        },
        {
            label: 'span',
            text: 'environment.change_description',
        },
    ],
    icon: {
        show: true,
        name: 'heroicons_outline:bell-alert',
        color: 'primary',
    },
    actions: {
        confirm: { show: true, label: 'change.label', color: 'primary' },
        cancel: { show: true, label: 'cancel.label' },
    },
    dismissible: true,
};

export const logoutConfig: FuseConfirmationConfig = {
    title: 'error_401.label',
    template: [
        {
            label: 'span',
            text: 'error_401.information',
        },
        {
            label: 'strong',
            text: 'error_401.action',
        },
    ],
    icon: {
        show: true,
        name: 'heroicons_outline:bell-alert',
        color: 'warn',
    },
    actions: {
        confirm: { show: true, label: 'reset.label', color: 'warn' },
        cancel: { show: true, label: 'cancel.label' },
    },
    dismissible: false,
};

export const ensureActionConfig: FuseConfirmationConfig = {
    title: 'ensure_action.label',
    template: [
        {
            label: 'strong',
            text: 'ensure_action.action',
        },
        {
            label: 'span',
            text: 'ensure_action.information',
        },
    ],
    icon: {
        show: true,
        name: 'heroicons_outline:exclamation-triangle',
        color: 'warning',
    },
    actions: {
        confirm: { show: true, label: 'ensure_action.confirmation', color: 'warn' },
        cancel: { show: true, label: 'cancel.label' },
    },
    dismissible: true,
};

export const ensurePublishConfig: FuseConfirmationConfig = {
    title: 'report.publish.label',
    template: [
        {
            label: 'strong',
            text: 'report.publish.confirmation',
        },
        {
            label: 'span',
            text: 'report.publish.information',
        },
    ],
    icon: {
        show: true,
        name: 'heroicons_outline:paper-airplane',
        color: 'warning',
    },
    actions: {
        confirm: { show: true, label: 'report.publish.action', color: 'warn' },
        cancel: { show: true, label: 'cancel.label' },
    },
    dismissible: true,
};

export const ensureUnpublishConfig: FuseConfirmationConfig = {
    title: 'report.unpublish.label',
    template: [
        {
            label: 'strong',
            text: 'report.unpublish.confirmation',
        },
        {
            label: 'span',
            text: 'report.unpublish.information',
        },
    ],
    icon: {
        show: true,
        name: 'heroicons_outline:eye-slash',
        color: 'warning',
    },
    actions: {
        confirm: { show: true, label: 'report.unpublish.action', color: 'warn' },
        cancel: { show: true, label: 'cancel.label' },
    },
    dismissible: true,
};

export const withoutPermissionConfig: FuseConfirmationConfig = {
    title: 'without_permission.label',
    template: [
        {
            label: 'strong',
            text: 'without_permission.action',
        },
        {
            label: 'span',
            text: 'without_permission.information',
        },
    ],
    icon: {
        show: true,
        name: 'heroicons_outline:exclamation-triangle',
        color: 'info',
    },
    actions: {
        cancel: { show: true, label: 'close.label' },
    },
    dismissible: true,
};

export const queueReportConfig: FuseConfirmationConfig = {
    title: 'report.queue.label',
    template: [
        {
            label: 'span',
            text: 'report.queue.information',
        },
        {
            label: 'strong',
            text: 'report.queue.confirmation',
        },
    ],
    icon: {
        show: true,
        name: 'heroicons_outline:exclamation-triangle',
        color: 'warning',
    },
    actions: {
        confirm: { show: true, label: 'accept.label', color: 'warn' },
        cancel: { show: true, label: 'cancel.label' },
    },
    dismissible: true,
};
