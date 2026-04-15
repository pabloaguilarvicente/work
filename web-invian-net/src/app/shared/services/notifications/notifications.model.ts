/* eslint-disable @typescript-eslint/no-explicit-any */
import { Client as Organization } from '@modules/pages/organization/organization.models';

export interface Notification {
    id: number;
    notification: NotificationDetail;
    user: User;
    client: Client;
    service: null;
    generated_at: string;
    read_at: null;
    created_at: string;
    updated_at: string;
}

export interface Client extends Pick<Organization, 'id' | 'name' | 'business_name'> {
    logo_url: string;
    icon_url: string;
}

export interface NotificationDetail {
    id: number;
    type: string;
    reference_id: number;
    data: NotificationData | any;
    generated_at: string;
    created_at: string;
    created_by: number | null;
}

export enum NotificationType {
    AFFECTED_CAMPAIGN = 'affected_campaign',
    CAMPAIGN_DETAIL = 'campaign_detail',
    CAMPAIGN_DIVISIONS = 'campaign_divisions',
    AFFECTED_CAMPAIGNS_SUMMARY = 'affected_campaigns_summary',
}

export interface NotificationData {
    creator: User;
    responsable: User;
    campaign: Campaign;
    approved_campaign: Campaign;
    affected_units_faces_ids: number[]; // id de caras
    affected_campaigns_units_faces_ids: number[]; // id de registro de caras afectadas
}

export interface Campaign {
    id: number;
    name: string;
    status: string;
    advertiser: Advertiser;
}

export interface Advertiser {
    name: string;
}

export interface User {
    id: number;
    name: string;
    lastname: string;
    avatar_url: string;
    persons_id?: number;
    email?: string;
}

export interface NotificationUpdate {
    read?: boolean;
    all?: boolean;
    ids?: number[];
}
