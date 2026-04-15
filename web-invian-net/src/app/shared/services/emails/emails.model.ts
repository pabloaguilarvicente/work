export interface EmailRequest<T = unknown> {
    service?: string | null;
    action: string;
    emails: string[];
    cc?: string[] | null;
    bcc?: string[] | null;
    subject?: string | null;
    message?: string | null;
    data?: T | null;
}

export enum EMAIL_NAMES {
    CAMPAIGN_DIVISIONS = 'campaign_divisions',
    CAMPAIGN_DETAIL = 'campaign_detail',
    AFFECTED_CAMPAIGNS_SUMMARY = 'affected_campaigns_summary',
}

export const EMAILS: Record<EMAIL_NAMES, EmailDecorator> = {
    [EMAIL_NAMES.CAMPAIGN_DIVISIONS]: {
        service: 'campaign',
        action: 'campaign_divisions',
    },
    [EMAIL_NAMES.CAMPAIGN_DETAIL]: {
        service: 'campaign',
        action: 'campaign_detail',
    },
    [EMAIL_NAMES.AFFECTED_CAMPAIGNS_SUMMARY]: {
        service: 'campaign',
        action: 'affected_campaigns_summary',
    },
};

export interface EmailDecorator {
    service?: string | null;
    action: string;
}
