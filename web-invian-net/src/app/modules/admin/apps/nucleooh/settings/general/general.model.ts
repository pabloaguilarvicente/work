import { Contract } from '@modules/admin/apps/task/settings/general/general.model';
import { Client, Service } from '@modules/pages/organization/organization.models';
import { Panel } from '@shared/models/panel.models';

export const panelList: Panel[] = [
    {
        id: 'general',
        icon: 'heroicons_outline:cog',
        title: 'general.label',
        description: 'settings.general_nucleooh',
    },
    {
        id: 'closure_reasons',
        icon: 'heroicons_outline:document',
        title: 'request_closure_reason.label',
        description: 'request_closure_reason.description',
    },
];

export interface NucleoohSettings {
    id: number;
    enabled: boolean;
    options: Options;
    contract: Contract;
    client: Partial<Client>;
    service: Service;
    created_at: string;
    updated_at: string;
}

export interface Options {
    requests?: {
        notification_type_for_affected_faces?: string;
        notifications_schedules_id?: number;
        notifications_categories?: {
            approval_art?: number[];
            approval_campaign?: number[];
            quote?: number[];
            business_proposal?: number[];
        };
        approval_categories?: {
            approval_art?: number[];
            approval_campaign?: number[];
            quote?: number[];
            business_proposal?: number[];
        };
        default_closure_id?: number;
    };
    advertiser_contact?: {
        navigations?: {
            campaigns?: boolean;
            mercadooh?: boolean;
            requests?: boolean;
        };
        requests?: {
            allowed_types?: string[];
        };
    };
}
