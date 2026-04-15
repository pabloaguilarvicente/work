/* eslint-disable @typescript-eslint/no-explicit-any */
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { Template } from '@modules/admin/settings/general/templates/templates.models';
import { Service } from '@modules/pages/organization/organization.models';
import { DateBy } from '@shared/models/profile.models';

export interface DownloadLog {
    id: number;
    type: DownloadType;
    status: ProcessStatus;
    url: string;
    size: number;
    is_published: boolean;
    pending: DateBy;
    finalized: DateBy;
    published: DateBy;
    template: Template;
    campaign: Campaign;
    advertiser: Advertiser;
    service: Service;
    summary: DownloadSummary;
}

interface DownloadSummary {
    title: string;
    filters: {
        segments: number;
    };
    filename: any;
    timestamp: string;
}

export interface Checking {
    id: number;
    path: string;
    captured_at: string;
}

export enum DownloadType {
    PDF = 'pdf',
    XLSX = 'xlsx',
    PPTX = 'pptx',
    ZIP = 'zip',
    EXCEL = 'excel',
}

export type PopStatusCount = Record<string, number>;
