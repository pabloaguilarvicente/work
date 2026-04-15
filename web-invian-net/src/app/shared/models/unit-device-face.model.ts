/* eslint-disable @typescript-eslint/no-explicit-any */

export interface UnitDeviceFace {
    id: number;
    status: string;
    enabled: boolean;
    options: any;
    with_camera: boolean;
    device: Device;
    service: Service;
    face: Face;
    unit: Unit;
    schedule: Schedule;
    city: City;
    created_at: string;
    updated_at: string;
}

interface Device {
    id: number;
    name: string;
    status: string;
    internet_connection_type: string;
}

interface Service {
    checking: boolean;
    screen: boolean;
    video_checking: boolean;
}

interface Face {
    id: number;
    image_url: null;
    type_element: string;
    enabled: boolean;
    type_face: FaceType;
}

interface FaceType {
    id: number;
    name: string;
}

interface Unit {
    id: number;
    name: string;
    description: string | null;
    address: string;
    coordinates: number[];
    type_element: string;
    enabled: boolean;
    type_unit: UnitType;
}

interface UnitType {
    id: number;
    name: string;
}

interface Schedule {
    id: number;
    name: string;
    type: string;
    week_init_day: string;
    enabled: boolean;
    visible: boolean;
}

interface City {
    id: number;
    name: string;
}
