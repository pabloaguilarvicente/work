import { DateRange } from '@invian/pipes/dates/dates.models';

export interface Ubication {
    latitude: number;
    longitude: number;
}

type LatLangCountry = Record<string, Ubication>;

export interface InfoWindowData {
    showAvailability?: boolean;
    showLock?: boolean;
    readonly?: boolean;
    type?: 'assigned' | 'unassigned';
    rangeDatesAvailability?: DateRange<string>;
    useDeprecatedLockService?: boolean;
    id?: number;
}

export interface MarkerData<T> {
    data: T;
    ubication: Ubication;
    label: string;
}

export const latLongCountries: LatLangCountry = {
    PE: { latitude: -12.04309158781776, longitude: -77.04448250043498 },
    MX: { latitude: 19.43271857431025, longitude: -99.12451373225328 },
    AR: { latitude: -31.400968208008585, longitude: -64.17578886507822 },
    CO: { latitude: 4.687431311520556, longitude: -74.09470792048162 },
    CH: { latitude: -33.449541435239304, longitude: -70.63365432147434 },
    ES: { latitude: 40.43286266228537, longitude: -3.679428279458199 },
    EC: { latitude: -0.17607113257663842, longitude: -78.48560830400119 },
    BR: { latitude: -15.799886770178762, longitude: -47.893212093827465 },
};

export const MAP_DARK_STYLE: google.maps.MapTypeStyle[] = [
    {
        elementType: 'geometry',
        stylers: [{ color: '#242f3e' }],
    },
    {
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#242f3e' }],
    },
    {
        elementType: 'labels.text.fill',
        stylers: [{ color: '#746855' }],
    },
    {
        featureType: 'administrative.locality',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#d59563' }],
    },
    {
        featureType: 'poi',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#d59563' }],
    },
    {
        featureType: 'poi.park',
        elementType: 'geometry',
        stylers: [{ color: '#263c3f' }],
    },
    {
        featureType: 'poi.park',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#6b9a76' }],
    },
    {
        featureType: 'road',
        elementType: 'geometry',
        stylers: [{ color: '#38414e' }],
    },
    {
        featureType: 'road',
        elementType: 'geometry.stroke',
        stylers: [{ color: '#212a37' }],
    },
    {
        featureType: 'road',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#9ca5b3' }],
    },
    {
        featureType: 'road.highway',
        elementType: 'geometry',
        stylers: [{ color: '#746855' }],
    },
    {
        featureType: 'road.highway',
        elementType: 'geometry.stroke',
        stylers: [{ color: '#1f2835' }],
    },
    {
        featureType: 'road.highway',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#f3d19c' }],
    },
    {
        featureType: 'transit',
        elementType: 'geometry',
        stylers: [{ color: '#2f3948' }],
    },
    {
        featureType: 'transit.station',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#d59563' }],
    },
    {
        featureType: 'water',
        elementType: 'geometry',
        stylers: [{ color: '#17263c' }],
    },
    {
        featureType: 'water',
        elementType: 'labels.text.fill',
        stylers: [{ color: '#515c6d' }],
    },
    {
        featureType: 'water',
        elementType: 'labels.text.stroke',
        stylers: [{ color: '#17263c' }],
    },
];

export const MAP_WITHOUT_POI: google.maps.MapTypeStyle[] = [
    {
        featureType: 'poi',
        elementType: 'labels',
        stylers: [
            {
                visibility: 'off',
            },
        ],
    },
];
