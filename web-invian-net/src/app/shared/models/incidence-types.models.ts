export interface IncidenceType {
    id: string;
    name: string;
    description: string;
}

export type IncidencesTypes =
    | 'connection_network'
    | 'connection_cms'
    | 'connection_pc'
    | 'black_list'
    | 'white_list'
    | 'manual'
    | 'screen'
    | 'schedule'
    | 'camera';

export const incidenceTypes = [
    {
        id: 'camera',
        name: 'camera.label',
        description: 'camera.description',
    },
    {
        id: 'connection_cms',
        name: 'connection_cms.label',
        description: 'connection_cms.description',
    },
    {
        id: 'connection_network',
        name: 'connection_network.label',
        description: 'connection_network.description',
    },
    {
        id: 'connection_pc',
        name: 'connection_pc.label',
        description: 'connection_pc.description',
    },
    {
        id: 'manual',
        name: 'manual.label',
        description: 'manual.description',
    },
    {
        id: 'schedule',
        name: 'schedule.label',
        description: 'schedule.description',
    },
    {
        id: 'screen',
        name: 'screen.label',
        description: 'screen.description',
    },
    {
        id: 'white_list',
        name: 'white_list.label',
        description: 'white_list.description',
    },
    {
        id: 'black_list',
        name: 'black_list.label',
        description: 'black_list.description',
    },
];
