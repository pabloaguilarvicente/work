import { ExcludeRule } from '@modules/pages/error/errors/errors.model';

export const errorRequestUrlInclude: string[] = ['api.viiamanager.com'];

export const errorExclusionRules: ExcludeRule[] = [
    { request: '/session' },
    { request: '/session/profile' },
    { request: '/session/forgot_password' },
    { request: '/session/verify_token' },
    { request: '/session/reset_password' },
    { request: '/session/navigation' },
    { request: '/nucleooh/session' }, // Deprecated
    { request: '/nucleooh/v2/session' },
    { request: '/nucleooh/session/profile' }, // Deprecated
    { request: '/nucleooh/v2/session/profile' },
    { request: '/nucleooh/session/forgot_password' }, // Deprecated
    { request: '/nucleooh/v2/session/forgot_password' },
    { request: '/nucleooh/session/verify_token' }, // Deprecated
    { request: '/nucleooh/v2/session/verify_token' },
    { request: '/nucleooh/session/reset_password' }, // Deprecated
    { request: '/nucleooh/v2/session/reset_password' },
    { request: '/logger/error' },
    { request: '/nucleooh/v2/logger/error' },
    { request: '/roadmap' },
    { request: '/notifications/users', methods: ['get', 'put'] },
    { request: '/persons', methods: ['get'] },
    { request: '/units/campaigns/bulk_processor' },
    { request: '/reports', methods: ['post'], errors: [504] },
    { request: '/board/custom/campaigns/synchronize', methods: ['put'] },
    { request: '/integrations/verify', methods: ['get'] },
    { request: '/smart_player/licences/integration/verify', methods: ['get'] },
    {
        paths: ['/cms/campaigns/details', '/cms/campaigns/details/(\\d+)'],
        request: '/campaigns/arts',
        methods: ['post'],
        errors: [400],
    },
    {
        paths: ['/cms/campaigns/details', '/cms/campaigns/details/(\\d+)'],
        request: '/campaigns/units/faces/arts/dates',
        methods: ['post', 'put', 'delete'],
    },
    {
        path: '/apps/nucleooh_v2/opportunities',
        request: '/nucleooh/v2/opportunities/campaigns',
        methods: ['post'],
        errors: [406],
    },
    {
        paths: ['/apps/nucleooh_v2/opportunities'],
        request: '/nucleooh/v2/custom/opportunities/duplicate',
        methods: ['post'],
        errors: [406],
    },
    {
        paths: ['/apps/nucleooh_v2/opportunities/details/(\\d+)'],
        request: '/nucleooh/v2/opportunities/flows',
        methods: ['put'],
    },
    {
        path: '/apps/nucleooh_v2/opportunities/details/(\\d+)',
        request: '/nucleooh/v2/approvals/arts',
        methods: ['put'],
    },
    {
        path: '/cms/campaigns/division/(\\d+)',
        request: '/campaigns',
        methods: ['post', 'put'],
    },
    {
        path: '/cms/campaigns/division/(\\d+)',
        requests: ['/campaigns/arts', '/campaigns/units/faces', '/campaigns/units/faces/arts/dates'],
        methods: ['post', 'delete'],
    },
    {
        path: '/cms/campaigns/division/(\\d+)',
        request: '/campaigns/arts/dates',
        methods: ['get'],
    },
    {
        path: '/settings/inventory/units/details/(\\d+)',
        requests: ['/units', '/units/faces'],
        methods: ['put'],
    },
];
