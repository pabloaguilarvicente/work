import { FileTypes } from '@invian/components/media-files/media-files.models';
import { Instruction } from '@modules/admin/settings/general/instructions/instructions.model';
import { PersonBy } from '@shared/models/profile.models';

export interface PopWOInstruction {
    id: number;
    status: string;
    value: string | null;
    start_date: string;
    is_required: boolean;
    order: Order;
    instruction: Pick<Instruction, 'id' | 'name' | 'description' | 'type'>;
    art: Art;
    finalized: PersonBy | null;
    cancelled: PersonBy | null;
    created_by: number;
    updated_by: number;
    created_at: string;
    updated_at: string;
}

interface Art {
    id: number;
    name: string;
    media_id: string;
    origin: string;
    path: string;
    type: FileTypes;
    size: number;
    duration: number;
    description: string | null;
}

interface Order {
    id: number;
    description: string | null;
    status: string;
    start_date: string;
    licences_id: number;
    generated: PersonBy;
    finalized: PersonBy | null;
    cancelled: PersonBy | null;
}
