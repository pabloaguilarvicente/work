export interface State {
    id: number;
    name: string;
    country: Country;
}

export interface StateRequest {
    name: string;
    countries_id: number;
}

export interface Country {
    id: number;
    name: string;
    abbr: string;
}
