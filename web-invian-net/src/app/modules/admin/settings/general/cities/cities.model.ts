import { Country, State } from '@modules/admin/settings/general/states/state.model';

export interface City {
    id: number;
    name: string;
    state: Pick<State, 'id' | 'name'>;
    country: Country;
    timezone: Timezone;
}

export interface CityRequest {
    name: string;
    states_id: number;
    timezones_id: number;
}

export interface Timezone {
    id: number;
    name: string;
    description: string;
    abbr: string;
    offset: string;
}
