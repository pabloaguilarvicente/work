import { OpportunityType } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.model';
import { Service } from '@modules/pages/organization/organization.models';
import { Client } from '@shared/services/queue-processes/queue-processes.model';

export interface NucleoohNotification {
    id: number;
    notification: Notification;
    user: User;
    client: Client;
    service: Service;
    generated_at: string;
    read_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface NucleoohNotificationOpportunity {
    read?: boolean;
    all?: boolean;
    ids?: number[];
}

interface Notification {
    id: number;
    type: NotificationType;
    data: Data;
    generated_at: string;
}

type NotificationType = 'affected_opportunity' | 'opportunity_status';

interface Data {
    user: DataUser;
    creator: DataUser;
    responsable?: DataUser;
    approver: DataUser;
    opportunity: Opportunity;
    approved_opportunity: Opportunity;
    affected_units_faces_ids: number[];
}

interface DataUser {
    name: string;
    lastname: string;
    avatar_url: string;
}

interface Opportunity {
    id: number;
    name: string;
    type: OpportunityType;
    status: Status;
}

enum Status {
    Approved = 'approved',
    Observed = 'observed',
    Rejected = 'rejected',
}

interface User {
    id: number;
    name: string;
    lastname: string;
    email: string;
    avatar_url: string;
}
