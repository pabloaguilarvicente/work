import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';

export interface AdvertiserGroup {
    id: number;
    parent: Pick<
        Advertiser,
        | 'id'
        | 'name'
        | 'business_name'
        | 'priority'
        | 'type'
        | 'tin'
        | 'icon_url'
        | 'email'
        | 'phone'
        | 'origin'
        | 'is_agency'
    >;
    advertiser: Pick<
        Advertiser,
        | 'id'
        | 'name'
        | 'business_name'
        | 'priority'
        | 'type'
        | 'tin'
        | 'icon_url'
        | 'email'
        | 'phone'
        | 'origin'
        | 'is_agency'
    >;
}

export interface AdvertiserGroupPayload {
    agencies_id: number;
    advertisers_id: number;
}
