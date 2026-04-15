import { Panel } from '@shared/models/panel.models';

export const panelList: Panel[] = [
    {
        id: 'general',
        icon: 'heroicons_outline:cog',
        title: 'general.label',
        description: 'settings.general_nucleooh',
    },
    {
        id: 'opportunity_types',
        icon: 'heroicons_outline:document',
        title: 'opportunity_types.label',
        description: 'opportunity_types.description',
    },
    {
        id: 'flows',
        icon: 'feather:git-branch',
        title: 'flows.label',
        description: 'flows.description',
    },
    {
        id: 'forms',
        icon: 'mat_outline:dynamic_form',
        title: 'forms.label',
        description: 'forms.description',
    },
    {
        id: 'form-categories',
        icon: 'mat_outline:folder',
        title: 'form_categories.label',
        description: 'form_categories.description',
    },
    {
        id: 'inputs',
        icon: 'mat_outline:keyboard',
        title: 'form_inputs.label',
        description: 'form_inputs.description',
    },

    {
        id: 'closure_reasons',
        icon: 'heroicons_outline:chat-bubble-bottom-center',
        title: 'closure_reason.label',
        description: 'closure_reason.description',
    },
];
