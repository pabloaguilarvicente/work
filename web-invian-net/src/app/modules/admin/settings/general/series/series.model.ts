export interface Serie {
    id: number;
    name: string;
    description: string | null;
    prefix: string;
    length: number;
    initial: number;
    current: number;
}
