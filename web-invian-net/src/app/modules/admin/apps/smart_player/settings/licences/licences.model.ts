/* eslint-disable @typescript-eslint/no-explicit-any */
import { PlaylistSortType } from '@modules/admin/apps/smart_player/settings/general/general/general.model';
import { Art } from '@modules/admin/cms/arts/arts.model';
import { Schedule } from '@modules/admin/settings/general/schedules/schedules.model';
import { Display } from '@shared/models/unit-device-display.model';

export interface SmartPlayerLicence {
    id: number;
    enabled: boolean;
    visible: boolean;
    reload_playlist_days: number;
    display_index: number;
    playlist_sort_type: PlaylistSortType;
    is_active: boolean;
    last_checked_at: string | null;
    screen_position: ScreenPosition;
    dimension: Dimension;
    default_art: ConfigurationArt;
    device: LicenceDevice;
    unit: Unit;
    face: Face;
    schedule: Schedule;
    created_at: string;
    updated_at: string;
}

export interface SmartPlayerLicenceRequest {
    enabled?: boolean;
    visible?: boolean;
    playlist_sort_type?: PlaylistSortType;
    devices_faces_id?: number;
    display_index?: number;
    screen_position?: ScreenPosition;
    dimension?: Dimension;
    default_art_id?: number;
}

export interface LicenceDevice {
    id: number;
    name: string;
    status: string;
    enabled: boolean;
    face: DeviceFace;
    display: Display | null;
}

interface DeviceFace {
    id: number;
    status: string;
    options: any;
}

interface Unit {
    id: number;
    name: string;
    description: string | null;
    address: string;
    coordinates: number[];
    type_element: string;
    type: UnitType;
    city: City;
}

interface UnitType {
    id: number;
    name: string;
}

interface City {
    id: number;
    name: string;
}

interface Face {
    id: number;
    image_url: null;
    type_element: string;
    rating: string;
    description: string | null;
    type: FaceType;
    measure: FaceMeasure;
}

interface FaceType {
    id: number;
    name: string;
}

interface FaceMeasure {
    id: number;
    unit: string;
    width: number;
    height: number;
}

export interface SmartPlayerArt {
    playlists_id: number;
    date_at: string;
    licences_id: number;
    units_faces_id: number;
    downloaded_at: string | null;
    art: Art;
    created_at: string;
    updated_at: string;
}

export interface ScreenPosition {
    x: number;
    y: number;
}

export interface Dimension {
    width: number;
    height: number;
}

export interface ConfigurationArt {
    id: number;
    name: string;
    media_id: string;
    path: string;
    type: string;
    size: number | null;
    duration: number | null;
    description: string | null;
}
