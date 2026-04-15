export interface DistributionType {
    id: number;
    name: string;
    description: string | null;
    type: DistributionTypes;
    impact_availability: boolean;
}

export type DistributionTypes = 'immutable' | 'editable' | 'deletable';
