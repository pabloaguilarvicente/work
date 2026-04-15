/* eslint-disable @typescript-eslint/no-explicit-any */
import { UnitType } from '@modules/admin/settings/inventory/unit-types/unit-types.model';
import { Service } from '@modules/pages/organization/organization.models';
import { Panel } from '@shared/models/panel.models';
import { SimpleModel } from '@shared/models/simple.model';

export interface Tasks extends SimpleModel {
    position?: number;
    priority?: string;
    to_licence?: boolean;
    tasks_id?: number;
    status?: string;
    category?: SimpleModel;
    category_name?: string;
    categories_id?: number;
    activities?: Activity[];
    order?: any;
    favorite?: boolean;
}

export interface Settings {
    id: number;
    enabled: true;
    options: any;
    service: any;
    contract: any;
}

export interface Materials extends SimpleModel {
    [x: string]: any;
    material_name: any;
    category?: SimpleModel;
    category_name?: string;
    categories_id?: number;
    selected?: boolean;
    count?: number;
}

export interface Breaks extends SimpleModel {
    category?: SimpleModel;
    category_name?: string;
    categories_id?: number;
}

export interface Instruction {
    id: number;
    name: string;
    description?: any;
    enabled: boolean;
    created_at: string;
    created_by: number;
}

export interface Activity {
    id?: number;
    name?: string;
    description?: string;
    type: any;
    options?: any;
    enabled?: boolean;
    visible?: boolean;
    required?: boolean;
    created_at?: string;
    updated_at?: string;
    selected?: boolean;
    status?: string;
}

export type TypeElements = keyof typeof TypeElementsData;

export const TypeElementsData: Record<string, TypeElement> = {
    select: {
        key: 'select',
        name: 'Select',
        icon: 'flaticon_activities:select',
        color: 'text-warning-500',
        bg: 'bg-warning-400',
        translate: 'types_activities.select',
        description: 'Crea una lista desplegable de opciones',
    },
    multi_select: {
        key: 'multi_select',
        name: 'Multi Select',
        icon: 'flaticon_activities:multi_select',
        color: 'text-sky-500',
        bg: 'bg-sky-400',
        translate: 'types_activities.multi_select',
        description: 'Crea una lista desplegable de multiples opciones',
    },
    check: {
        key: 'check',
        name: 'Check',
        icon: 'flaticon_activities:check',
        color: 'text-success-500',
        bg: 'bg-success-400',
        translate: 'types_activities.check',
        description: 'Marcar actividades y ver qué fue completado en un vistazo',
    },
    pop: {
        key: 'pop',
        name: 'Pop',
        icon: 'flaticon_activities:image',
        color: 'text-error-600',
        bg: 'bg-error-500',
        translate: 'Pop',
        description: 'Agrega una imagen a tu actividad',
    },
    image: {
        key: 'image',
        name: 'Image',
        icon: 'flaticon_activities:image',
        color: 'text-error-500',
        bg: 'bg-error-400',
        translate: 'types_activities.image',
        description: 'Agrega una imagen a tu actividad',
    },
    audio: {
        key: 'audio',
        name: 'Audio',
        icon: 'flaticon_activities:audio',
        color: 'text-indigo-500',
        bg: 'bg-indigo-400',
        translate: 'types_activities.audio',
        description: 'Agrega un audio a tu actividad',
    },
    progress: {
        key: 'progress',
        name: 'Progress',
        icon: 'flaticon_activities:progress',
        color: 'text-cyan-500',
        bg: 'bg-cyan-400',
        translate: 'types_activities.progress',
        description: 'Muestra el progreso en una bateria',
    },
    number: {
        key: 'number',
        name: 'Number',
        icon: 'flaticon_activities:number',
        color: 'text-primary-500',
        bg: 'bg-primary-400',
        translate: 'types_activities.number',
        description: 'Agrega ingresos, costos, cálculos de tiempo y más',
    },
    text: {
        key: 'text',
        name: 'Text',
        icon: 'flaticon_activities:text',
        color: 'text-pink-500',
        bg: 'bg-pink-400',
        translate: 'types_activities.text',
        description: 'Agrega información textual, p. ej., direcciones, nombres o palabras clave',
    },
    video: {
        key: 'video',
        name: 'Video',
        icon: 'flaticon_activities:video',
        color: 'text-purple-500',
        bg: 'bg-purple-400',
        translate: 'types_activities.video',
        description: 'Agrega un vídeo a tu actividad',
    },
    gps: {
        key: 'gps',
        name: 'GPS',
        icon: 'flaticon_activities:gps',
        color: 'text-teal-500',
        bg: 'bg-teal-400',
        translate: 'types_activities.gps',
        description: 'Coloca una ubicación en un mapa geográfico',
    },
    semaphore: {
        key: 'semaphore',
        name: 'Semaphore',
        icon: 'flaticon_activities:semaphore',
        color: 'text-orange-500',
        bg: 'bg-orange-400',
        translate: 'types_activities.semaphore',
        description: 'Ontén un panorama instantáneo de cómo está la actividad',
    },
    date: {
        key: 'date',
        name: 'Date',
        icon: 'flaticon_activities:date',
        color: 'text-brown-500',
        bg: 'bg-brown-400',
        translate: 'types_activities.date',
        description: 'Agrega fechas y plazos límites para no olvidar nada',
    },
    time: {
        key: 'time',
        name: 'Time',
        icon: 'flaticon_activities:time',
        color: 'text-grey-500',
        bg: 'bg-grey-400',
        translate: 'types_activities.time',
        description: 'Agrega la hora para administrar y programar las actividades',
    },
    datetime: {
        key: 'datetime',
        name: 'Datetime',
        icon: 'flaticon_activities:datetime',
        color: 'text-blue-grey-500',
        bg: 'bg-blue-grey-400',
        translate: 'types_activities.datetime',
        description: 'Haz un seguimiento sencillo del tiempo que dedicas a cada actividad',
    },
};
export interface ViiaTaskSettings {
    id: number;
    enabled: boolean;
    options: Options;
    service: Service;
    contract: Contract;
}

export interface Options {
    integrations: OptionsIntegrations;
    notify_on_order_creation: boolean;
    notify_on_order_finalization: boolean;
    wo_list_default: string;
    serie_by_default: number;
    wo_category_by_default: number;
}

export type OptionsIntegrations = Record<string, any>;

export interface PopData {
    instructions_id: number;
    activities_id: number;
}

export interface BoardData {
    installation: number;
    verification: number;
    uninstallation: number;
}

export interface Contract {
    id: number;
    date_hire: string;
    expiration_date: null;
    enabled: boolean;
}

export const panelList: Panel[] = [
    {
        id: 'general',
        icon: 'heroicons_outline:cog',
        title: 'general.label',
        description: 'general_task_settings.description',
    },
    {
        id: 'integrations',
        icon: 'feather:slack',
        title: 'integrations.label',
        description: 'integrations.services',
    },
    {
        id: 'activities',
        icon: 'heroicons_outline:book-open',
        title: 'activities.label',
        description: 'activities.description',
    },
    {
        id: 'tasks',
        icon: 'mat_outline:task',
        title: 'tasks.label',
        description: 'tasks.description',
    },
    {
        id: 'task_categories',
        icon: 'mat_outline:task',
        title: 'task_categories.label',
        description: 'task_categories.description',
    },
    {
        id: 'work_order_categories',
        icon: 'mat_outline:group_work',
        title: 'work_order_categories.label',
        description: 'work_order_categories.description',
    },
    {
        id: 'users_groups',
        icon: 'heroicons_outline:user-group',
        title: 'user_groups.label',
        description: 'user_groups.description',
    },
    {
        id: 'breaks',
        icon: 'mat_outline:pause_circle',
        title: 'breaks.label',
        description: 'breaks.description',
    },
    {
        id: 'breaks_categories',
        icon: 'mat_outline:pause_circle',
        title: 'break_categories.label',
        description: 'break_categories.description',
    },
];

export interface TypeElement {
    key: string;
    name: string;
    icon: string;
    color: string;
    bg?: string;
    translate: string;
    description: string;
}

export interface TaskActivity {
    id: number;
    name: string;
    activities: Activity[] | null;
    unit_types: UnitType[] | null;
}
