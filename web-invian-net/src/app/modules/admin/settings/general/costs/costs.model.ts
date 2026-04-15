export interface Costs {
    id: number;
    name: string;
    description: string | null;
    with_materials: boolean;
    amount: number;
}

export interface CostsPayload {
    name: string;
    amount: number;
    description: string | null;
}

export interface CostsSettings {
    mode: 'create' | 'update';
    editable: {
        basicInformation: boolean;
        faces: boolean;
        materials: boolean;
    };
    fullfilled: {
        basicInformation: boolean;
        faces: number;
        materials: number;
    };
}

export type CostsTabsName = 'basicInfo' | 'faces' | 'materials';
