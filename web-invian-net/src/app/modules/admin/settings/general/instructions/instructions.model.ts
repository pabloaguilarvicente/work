import { FileTypes } from '@invian/components/media-files/media-files.models';

export interface Instruction {
    id: number;
    name: string;
    description: string | null;
    enabled: boolean;
    type: FileTypes;
}

export interface IntructionTypeElement {
    key: string;
    name: string;
    icon: string;
    color: string;
    bg?: string;
    description: string;
}

export const InstructionTypesData: Record<string, IntructionTypeElement> = {
    image: {
        key: 'image',
        name: 'types_activities.image',
        icon: 'flaticon_activities:image',
        color: 'text-error-500',
        bg: 'bg-error-400',
        description: 'form_inputs.image.description',
    },
    video: {
        key: 'video',
        name: 'types_activities.video',
        icon: 'flaticon_activities:video',
        color: 'text-purple-500',
        bg: 'bg-purple-400',
        description: 'form_inputs.video.description',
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
