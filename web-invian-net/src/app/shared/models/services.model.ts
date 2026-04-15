export enum ServiceId {
    BOARD = 1,
    POP = 2,
    HEALTH = 3,
    CHECKING = 4,
    VIDEO_CHECKING = 5,
    SCREEN = 6,
    LIVE = 7,
    VEHICLES = 8,
    TASK = 9,
    MERCADOOH = 10,
    POP_V2 = 11,
    NUCLEOOH = 12,
    SMART_PLAYER = 13,
}

export interface InvianService {
    id: ServiceId;
    name: string;
    abbr: string;
    description: string;
}
