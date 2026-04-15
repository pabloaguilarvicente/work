/* eslint-disable @typescript-eslint/no-explicit-any */
import { Service } from '@modules/pages/organization/organization.models';

export interface SmartPlayerSettings {
    id: number;
    enabled: boolean;
    playlist_sort_type: PlaylistSortType;
    options: any;
    service: Pick<Service, 'id' | 'name' | 'abbr'>;
    contract: Contract;
}

export interface Contract {
    id: number;
    date_hire: string;
    expiration_date: string | null;
    enabled: boolean;
}

export type PlaylistSortType = 'ooh' | 'retail' | 'campaigns';
