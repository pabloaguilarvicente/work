/* eslint-disable @typescript-eslint/no-explicit-any */

export interface TasksActivity {
    id: number;
    activity_id: number;
    name: string;
    cost: string;
    description: string | null;
    type: any;
    options: any;
    position: number;
    enabled: boolean;
    visible: boolean;
    required: boolean;
    shortcut: boolean;
    task: Task;
    category: Category;
    created_at: string;
    updated_at: string;
    selected?: boolean;
    status?: string;
}

interface Task {
    id: number;
    name: string;
    description: string | null;
    favorite: boolean;
}

interface Category {
    id: number;
    name: string;
    description: string | null;
}
