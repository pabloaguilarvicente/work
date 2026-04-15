export interface Diagnostic {
    id: number;
    name: string;
    description: string | null;
    indicator: boolean;
    is_default: boolean;
    type: string;
}
