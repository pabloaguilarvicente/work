export interface SettingsInput {
    id: number;
    name: string;
    description: string;
    created_at: string;
    updated_at: string;
    average_time: number;
    options: SettingsInputOptions;
    type: SettingsInputType;
}

export interface SettingsInputOptions {
    select: string[];
    multi_select: string[];
    start: number;
    end: number;
    show_image_timestamp: boolean;
    acceptedFileTypes: string[];
}

export enum SettingsInputType {
    SELECT = 'select',
    MULTI_SELECT = 'multi_select',
    CHECK = 'check',
    IMAGE = 'image',
    AUDIO = 'audio',
    PROGRESS = 'progress',
    NUMBER = 'number',
    TEXT = 'text',
    VIDEO = 'video',
    GPS = 'gps',
    SEMAPHORE = 'semaphore',
    DATE = 'date',
    TIME = 'time',
    DATETIME = 'datetime',
    FILE = 'file',
}

export interface SettingsInputTypeData {
    key: string;
    name: string;
    icon: string;
    color: string;
    bg: string;
    description: string;
}

export type SettingsInputTypeMap = Record<SettingsInputType, SettingsInputTypeData>;

export const SettingsInputTypeOptions: SettingsInputTypeMap = {
    select: {
        key: 'select',
        name: 'form_inputs.select.label',
        icon: 'flaticon_activities:select',
        color: 'text-warning-500',
        bg: 'bg-warning-400',
        description: 'form_inputs.select.description',
    },
    multi_select: {
        key: 'multi_select',
        name: 'form_inputs.multi_select.label',
        icon: 'flaticon_activities:multi_select',
        color: 'text-sky-500',
        bg: 'bg-sky-400',
        description: 'form_inputs.multi_select.description',
    },
    check: {
        key: 'check',
        name: 'form_inputs.check.label',
        icon: 'flaticon_activities:check',
        color: 'text-success-500',
        bg: 'bg-success-400',
        description: 'form_inputs.check.description',
    },
    image: {
        key: 'image',
        name: 'form_inputs.image.label',
        icon: 'flaticon_activities:image',
        color: 'text-error-500',
        bg: 'bg-error-400',
        description: 'form_inputs.image.description',
    },
    audio: {
        key: 'audio',
        name: 'form_inputs.audio.label',
        icon: 'flaticon_activities:audio',
        color: 'text-indigo-500',
        bg: 'bg-indigo-400',
        description: 'form_inputs.audio.description',
    },
    progress: {
        key: 'progress',
        name: 'form_inputs.progress.label',
        icon: 'flaticon_activities:progress',
        color: 'text-cyan-500',
        bg: 'bg-cyan-400',
        description: 'form_inputs.progress.description',
    },
    number: {
        key: 'number',
        name: 'form_inputs.number.label',
        icon: 'flaticon_activities:number',
        color: 'text-primary-500',
        bg: 'bg-primary-400',
        description: 'form_inputs.number.description',
    },
    text: {
        key: 'text',
        name: 'form_inputs.text.label',
        icon: 'flaticon_activities:text',
        color: 'text-pink-500',
        bg: 'bg-pink-400',
        description: 'form_inputs.text.description',
    },
    video: {
        key: 'video',
        name: 'form_inputs.video.label',
        icon: 'flaticon_activities:video',
        color: 'text-purple-500',
        bg: 'bg-purple-400',
        description: 'form_inputs.video.description',
    },
    gps: {
        key: 'gps',
        name: 'form_inputs.gps.label',
        icon: 'flaticon_activities:gps',
        color: 'text-teal-500',
        bg: 'bg-teal-400',
        description: 'form_inputs.gps.description',
    },
    semaphore: {
        key: 'semaphore',
        name: 'form_inputs.semaphore.label',
        icon: 'flaticon_activities:semaphore',
        color: 'text-orange-500',
        bg: 'bg-orange-400',
        description: 'form_inputs.semaphore.description',
    },
    date: {
        key: 'date',
        name: 'form_inputs.date.label',
        icon: 'flaticon_activities:date',
        color: 'text-brown-500',
        bg: 'bg-brown-400',
        description: 'form_inputs.date.description',
    },
    time: {
        key: 'time',
        name: 'form_inputs.time.label',
        icon: 'flaticon_activities:time',
        color: 'text-grey-500',
        bg: 'bg-grey-400',
        description: 'form_inputs.time.description',
    },
    datetime: {
        key: 'datetime',
        name: 'form_inputs.datetime.label',
        icon: 'flaticon_activities:datetime',
        color: 'text-blue-grey-500',
        bg: 'bg-blue-grey-400',
        description: 'form_inputs.datetime.description',
    },
    file: {
        key: 'file',
        name: 'form_inputs.file.label',
        icon: 'mat_outline:insert_drive_file',
        color: 'text-light-blue-500',
        bg: 'bg-light-blue-400',
        description: 'form_inputs.file.description',
    },
};
