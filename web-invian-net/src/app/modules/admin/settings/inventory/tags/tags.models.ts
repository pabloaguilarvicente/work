export interface Tag {
    id: number;
    name: string;
    description: string | null;
    icon_url: string | null;
    parent_id: number | null;
}
