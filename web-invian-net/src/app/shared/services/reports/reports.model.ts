/* eslint-disable @typescript-eslint/no-explicit-any */
import { Art } from '@modules/admin/cms/arts/arts.model';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';

export interface Report {
    template?: number;
    reference?: string;
    actions?: Action;
    metadata?: Partial<Metadata>;
    data?: ReportElement[];
}

interface Action {
    email: Email | null;
}

interface Email {
    subject: string;
    to: string[];
}

export interface Metadata {
    timestamp?: string;
    title?: string;
    filename?: string | null;
    file?: string;
    campaign?: Partial<MetadataCampaign>;
    campaigns?: number[] | number;
    faces?: number;
    responsable?: string;
    filters?: any;
    service_id?: number;
    executive?: string;
    segments?: string;
}

export interface MetadataCampaign extends Campaign {
    period: string;
}

export interface ReportElement {
    unit: Partial<IUnit>;
    files: File[];
}

interface File {
    id: number;
    captured: Captured;
    path: string;
    art: Art;
    instruction: Instruction;
}

interface Captured {
    date: string;
    timestamp: string;
}

interface Instruction {
    id: number;
    name: string;
}

export interface CreateReport {
    url: string;
}
