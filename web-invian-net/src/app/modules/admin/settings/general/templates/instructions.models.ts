export interface TemplateInstructions {
    template: Template;
    instructions: BaseInstruction[];
}

export interface TemplateInstruction {
    id: number;
    template: Template;
    instruction: BaseInstruction;
    created_at: string;
}

export interface TemplateInstructionRequest {
    templates_id?: number;
    instructions_id?: number;
}

export interface BaseInstruction {
    id: number;
    name: string;
    description: string;
    enabled: boolean;
    type: string;
    created_at: string;
}

interface Template {
    id: number;
    name: string;
    description: string;
    translate: string;
}
