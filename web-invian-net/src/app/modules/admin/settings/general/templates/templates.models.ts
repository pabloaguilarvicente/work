import { FileTypes } from '@invian/components/media-files/media-files.models';
import { Instruction } from '@modules/admin/apps/pop/files/files.model';
import { Client } from '@modules/pages/organization/organization.models';
import { Field } from '@shared/components/fields/fields.model';
import { SimpleModel } from '@shared/models/simple.model';

export interface Template {
    id: number;
    name: string;
    translate: Translate;
    platform: string;
    reference: string;
    fields: TemplateFields[];
    description: string;
    type: string;
    file_types: FileTypes[];
    options: Option | null;
    enabled: boolean;
    items: number;
    namespace: string;
    service?: Service;
    client: Client;
    created_at: string;
    created_by?: number;
}

export interface TemplateElement {
    id: number;
    item: SimpleModel;
    instruction: Instruction;
    position: number;
    created_at: string;
}

export interface ReportTemplate {
    id: number;
    name: string;
    platform: string;
    description: string;
    type: string;
    namespace: string;
    enabled: boolean;
}

interface Translate {
    name: Translation;
    description: Translation;
}

interface Translation {
    en: string;
    es: string;
    pt: string;
}

export interface TemplateFields {
    name: string;
    type: string;
    required: string;
}

interface Option {
    preview_images: PreviewImage[];
    fields?: Field[];
}

export interface PreviewImage {
    id: number;
    path: string;
    type: FileTypes | null;
    is_main: boolean;
}

interface Service {
    id: number;
    name: string;
    abbr: string;
    description?: string;
}
