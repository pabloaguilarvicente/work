import { RequestType } from '@modules/admin/apps/nucleooh/requests/requests.model';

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

export interface NucleoohNotificationRequest {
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

type NotificationType = 'affected_request' | 'request_status';

interface Data {
    user: DataUser;
    request: Request;
    approved_request: Request;
    affected_units_faces_ids: number[];
}

interface DataUser {
    name: string;
    lastname: string;
    avatar_url: string;
}

interface Request {
    id: number;
    name: string;
    type: RequestType;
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

interface Client {
    id: number;
    name: string;
    business_name: string;
    logo_url: string;
    icon_url: string;
}

interface Service {
    id: number;
    name: string;
    abbr: string;
}
