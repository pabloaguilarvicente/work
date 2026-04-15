export interface IncidenceGenerated {
    screenshot: File;
    screenshotURL: string;
    faceId: number;
    unitId: number;
    faceType: string;
    unitName: string;
}

export interface Timer {
    time: number;
    showAlert?: boolean;
}

export interface StatusFilters {
    cities: number[];
    type_units: number[];
}

export interface LiveStatusGrouped {
    status: 'error' | 'warning' | 'ok';
    total: number;
}
