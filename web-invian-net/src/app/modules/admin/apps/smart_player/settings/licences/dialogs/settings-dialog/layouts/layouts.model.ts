import { Layout } from '@modules/admin/apps/smart_player/settings/layouts/layouts.model';
import { SmartPlayerLicence } from '@modules/admin/apps/smart_player/settings/licences/licences.model';

export interface LicenceLayout {
    id: number;
    licence: Pick<SmartPlayerLicence, 'id' | 'reload_playlist_days' | 'enabled' | 'visible'>;
    layout: Layout;
    created_at: string;
    updated_at: string;
}

export interface LicenceLayoutRequest {
    licences_id?: number;
    layouts_id?: number;
}
