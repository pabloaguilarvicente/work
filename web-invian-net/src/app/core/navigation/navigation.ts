import { FuseNavigationItem } from '@fuse/components/navigation';

export const defaultNavigation: FuseNavigationItem[] = [
    {
        id: 'dashboard',
        title: 'dashboard.label',
        subtitle: 'dashboard.description',
        type: 'group',
        icon: 'heroicons_outline:chart-pie',
        children: [
            {
                id: 'dashboard.general',
                title: 'general.label',
                type: 'basic',
                icon: 'heroicons_outline:home',
                link: '/dashboard/general',
            },
            {
                id: 'dashboard.incidences',
                title: 'incidences.label',
                type: 'basic',
                icon: 'heroicons_outline:exclamation-triangle',
                link: '/dashboard/incidences',
            },
            {
                id: 'dashboard.reports_log',
                title: 'reports_log.label',
                type: 'basic',
                icon: 'heroicons_outline:document-chart-bar',
                link: '/dashboard/reports-log',
            },
        ],
    },
    {
        id: 'cms',
        title: 'cms.label',
        subtitle: 'cms.description',
        type: 'group',
        icon: 'heroicons_outline:megaphone',
        children: [
            {
                id: 'cms.campaigns',
                title: 'campaigns.label',
                type: 'basic',
                icon: 'heroicons_outline:megaphone',
                link: '/cms/campaigns',
            },
            {
                id: 'cms.arts',
                title: 'arts.label',
                type: 'basic',
                icon: 'heroicons_outline:photo',
                link: '/cms/arts',
            },
            {
                id: 'cms.availability',
                title: 'availability.label',
                type: 'basic',
                icon: 'mat_outline:view_comfy',
                link: '/cms/availability',
            },
            {
                id: 'cms.advertisers',
                title: 'advertisers.label',
                type: 'collapsable',
                icon: 'heroicons_outline:user-group',
                children: [
                    {
                        id: 'cms.advertisers.advertisers',
                        title: 'advertisers.label',
                        type: 'basic',
                        link: '/cms/advertisers/advertisers',
                    },
                    {
                        id: 'cms.advertisers.contacts',
                        title: 'contacts.label',
                        type: 'basic',
                        link: '/cms/advertisers/contacts',
                    },
                    {
                        id: 'cms.advertisers.advertiser_types',
                        title: 'advertiser_types.label',
                        type: 'basic',
                        link: '/cms/advertisers/advertiser-types',
                    },
                ],
            },
        ],
    },
    {
        id: 'apps',
        title: 'apps.label',
        subtitle: 'apps.description',
        type: 'group',
        icon: 'mat_outline:apps',
        children: [
            {
                id: 'apps.nucleooh',
                title: 'services.nucleooh',
                type: 'collapsable',
                icon: 'heroicons_outline:chat-bubble-left-ellipsis',
                children: [
                    {
                        id: 'apps.nucleooh.dashboard',
                        title: 'dashboard.label',
                        type: 'basic',
                        link: '/apps/nucleooh/dashboard',
                    },
                    {
                        id: 'apps.nucleooh.requests',
                        title: 'requests.label',
                        type: 'basic',
                        link: '/apps/nucleooh/requests',
                    },
                    {
                        id: 'apps.nucleooh.settings',
                        title: 'settings.label',
                        type: 'collapsable',
                        children: [
                            {
                                id: 'apps.nucleooh.settings.general',
                                title: 'general.label',
                                type: 'basic',
                                link: '/apps/nucleooh/settings/general',
                            },
                        ],
                    },
                ],
            },
            {
                id: 'apps.mercadooh',
                title: 'services.mercadooh',
                type: 'collapsable',
                icon: 'heroicons_outline:shopping-cart',
                children: [
                    {
                        id: 'apps.mercadooh.advertisers',
                        title: 'advertisers.label',
                        type: 'basic',
                        link: '/apps/mercadooh/advertisers',
                    },
                    {
                        id: 'apps.mercadooh.campaigns',
                        title: 'campaigns.label',
                        type: 'basic',
                        link: '/apps/mercadooh/campaigns',
                    },
                    {
                        id: 'apps.mercadooh.settings',
                        title: 'settings.label',
                        type: 'collapsable',
                        children: [
                            {
                                id: 'apps.mercadooh.settings.licences',
                                title: 'licences.label',
                                type: 'basic',
                                link: '/apps/mercadooh/settings/licences',
                            },
                            {
                                id: 'apps.mercadooh.settings.general',
                                title: 'general.label',
                                type: 'basic',
                                link: '/apps/mercadooh/settings/general',
                            },
                        ],
                    },
                ],
            },
            {
                id: 'apps.smart_player',
                title: 'services.smart_player',
                type: 'collapsable',
                icon: 'heroicons_outline:play-circle',
                children: [
                    {
                        id: 'apps.smart_player.reports',
                        title: 'reports.label',
                        type: 'basic',
                    },
                    {
                        id: 'apps.smart_player.settings',
                        title: 'settings.label',
                        type: 'collapsable',
                        children: [
                            {
                                id: 'apps.smart_player.settings.licences',
                                title: 'licences.label',
                                type: 'basic',
                                link: '/apps/smart_player/settings/licences',
                            },
                            {
                                id: 'apps.smart_player.settings.layouts',
                                title: 'layouts.label',
                                type: 'basic',
                                link: '/apps/smart_player/settings/layouts',
                            },
                        ],
                    },
                ],
            },
            {
                id: 'apps.pop',
                title: 'services.viia_pop',
                type: 'collapsable',
                icon: 'heroicons_outline:document-text',
                children: [
                    {
                        id: 'apps.pop.reports',
                        title: 'reports.label',
                        type: 'basic',
                        link: '/apps/pop/reports',
                    },
                    {
                        id: 'apps.pop.status',
                        title: 'status.label',
                        type: 'basic',
                        link: '/apps/pop/status',
                    },
                    {
                        id: 'apps.pop.settings',
                        title: 'settings.label',
                        type: 'collapsable',
                        children: [
                            {
                                id: 'apps.pop.settings.licences',
                                title: 'licences.label',
                                type: 'basic',
                                link: '/apps/pop/settings/licences',
                            },
                            {
                                id: 'apps.pop.settings.general',
                                title: 'general.label',
                                type: 'basic',
                                link: '/apps/pop/settings/general',
                            },
                        ],
                    },
                ],
            },
            {
                id: 'apps.live',
                title: 'services.viia_live',
                type: 'collapsable',
                icon: 'heroicons_outline:rss',
                children: [
                    {
                        id: 'apps.live.status',
                        title: 'status.label',
                        type: 'basic',
                        link: '/apps/live/status',
                    },
                    {
                        id: 'apps.live.settings',
                        title: 'settings.label',
                        type: 'collapsable',
                        children: [
                            {
                                id: 'apps.live.settings.licences',
                                title: 'licences.label',
                                type: 'basic',
                                link: '/apps/live/settings/licences',
                            },
                        ],
                    },
                ],
            },
            {
                id: 'apps.health',
                title: 'services.viia_health',
                type: 'collapsable',
                icon: 'heroicons_outline:heart',
                children: [
                    {
                        id: 'apps.health.dashboard',
                        title: 'dashboard.label',
                        type: 'basic',
                    },
                    {
                        id: 'apps.health.status',
                        title: 'status.label',
                        type: 'basic',
                        link: '/apps/health/status',
                    },
                    {
                        id: 'apps.health.settings',
                        title: 'settings.label',
                        type: 'collapsable',
                        children: [
                            {
                                id: 'apps.health.settings.licences',
                                title: 'licences.label',
                                type: 'basic',
                                link: '/apps/health/settings/licences',
                            },
                        ],
                    },
                ],
            },
            {
                id: 'apps.screen',
                title: 'services.viia_screen',
                type: 'collapsable',
                icon: 'heroicons_outline:video-camera',
                children: [
                    {
                        id: 'apps.screen.settings',
                        title: 'settings.label',
                        type: 'collapsable',
                        children: [
                            {
                                id: 'apps.screen.settings.licences',
                                title: 'licences.label',
                                type: 'basic',
                                link: '/apps/screen/settings/licences',
                            },
                            {
                                id: 'apps.screen.settings.settings',
                                title: 'settings.label',
                                type: 'basic',
                                link: '/apps/screen/settings/settings',
                            },
                        ],
                    },
                ],
            },
            {
                id: 'apps.task',
                title: 'services.viia_task',
                type: 'collapsable',
                icon: 'heroicons_outline:clipboard-check',
                children: [
                    {
                        id: 'apps.task.dashboard',
                        title: 'dashboard.label',
                        type: 'basic',
                        link: '/apps/task/dashboard',
                    },
                    {
                        id: 'apps.task.status',
                        title: 'status.label',
                        type: 'basic',
                        link: '/apps/task/status',
                    },
                    {
                        id: 'apps.task.work_orders',
                        title: 'work_orders.label',
                        type: 'basic',
                        link: '/apps/task/work-orders',
                    },
                    {
                        id: 'apps.task.work_order_results',
                        title: 'work_orders.result_short',
                        type: 'basic',
                        link: '/apps/task/work-order-results',
                    },
                    {
                        id: 'apps.task.settings',
                        title: 'settings.label',
                        type: 'collapsable',
                        children: [
                            {
                                id: 'apps.task.settings.licences',
                                title: 'licences.label',
                                type: 'basic',
                                link: '/apps/task/settings/licences',
                            },
                            {
                                id: 'apps.task.settings.general',
                                title: 'general.label',
                                type: 'basic',
                                link: '/apps/task/settings/general',
                            },
                        ],
                    },
                ],
            },
            {
                id: 'apps.audiences',
                title: 'services.audiences',
                type: 'collapsable',
                icon: 'mat_outline:drive_eta',
                children: [
                    {
                        id: 'apps.audiences.status',
                        title: 'status.label',
                        type: 'basic',
                    },
                    {
                        id: 'apps.audiences.reports',
                        title: 'reports.label',
                        type: 'basic',
                    },
                    {
                        id: 'apps.audiences.settings',
                        title: 'settings.label',
                        type: 'collapsable',
                        children: [
                            {
                                id: 'apps.audiences.settings.licences',
                                title: 'licences.label',
                                type: 'basic',
                            },
                        ],
                    },
                ],
            },
        ],
    },
    {
        id: 'settings',
        title: 'settings.label',
        subtitle: 'settings.description',
        type: 'group',
        icon: 'heroicons_outline:cog-8-tooth',
        children: [
            {
                id: 'settings.inventory',
                title: 'inventory.label',
                type: 'collapsable',
                icon: 'heroicons_outline:map-pin',
                children: [
                    {
                        id: 'settings.inventory.units',
                        title: 'units.label',
                        type: 'basic',
                        link: '/settings/inventory/units',
                    },
                    {
                        id: 'settings.inventory.faces',
                        title: 'faces.label',
                        type: 'basic',
                        link: '/settings/inventory/faces',
                    },
                    {
                        id: 'settings.inventory.unit_types',
                        title: 'unit_types.label',
                        type: 'basic',
                        link: '/settings/inventory/unit-types',
                    },
                    {
                        id: 'settings.inventory.face_types',
                        title: 'face_types.label',
                        type: 'basic',
                        link: '/settings/inventory/face-types',
                    },
                    {
                        id: 'settings.inventory.measures',
                        title: 'measures.label',
                        type: 'basic',
                        link: '/settings/inventory/measures',
                    },
                    {
                        id: 'settings.inventory.restrictions',
                        title: 'restrictions.label',
                        type: 'basic',
                        link: '/settings/inventory/restrictions',
                    },
                    {
                        id: 'settings.inventory.tags',
                        title: 'tags.label',
                        type: 'basic',
                        link: '/settings/inventory/tags',
                    },
                ],
            },
            {
                id: 'settings.users',
                title: 'users.label',
                type: 'collapsable',
                icon: 'heroicons_outline:user',
                children: [
                    {
                        id: 'settings.users.users',
                        title: 'users.label',
                        type: 'basic',
                        link: '/settings/users/users',
                    },
                    {
                        id: 'settings.users.roles',
                        title: 'roles.label',
                        type: 'basic',
                        link: '/settings/users/roles',
                    },
                    {
                        id: 'settings.users.categories',
                        title: 'users.categories',
                        type: 'basic',
                        link: '/settings/users/categories',
                    },
                    {
                        id: 'settings.users.actions_log',
                        title: 'actions_log.label',
                        type: 'basic',
                        link: '/settings/users/actions-log',
                    },
                ],
            },
            {
                id: 'settings.general',
                title: 'general.label',
                type: 'collapsable',
                icon: 'heroicons_outline:cog-8-tooth',
                children: [
                    {
                        id: 'settings.general.schedules',
                        title: 'schedules.label',
                        type: 'basic',
                        link: '/settings/general/schedules',
                    },
                    {
                        id: 'settings.general.diagnostics',
                        title: 'diagnostics.label',
                        type: 'basic',
                        link: '/settings/general/diagnostics',
                    },
                    {
                        id: 'settings.general.operation_types',
                        title: 'operation_types.label',
                        type: 'basic',
                        link: '/settings/general/operation-types',
                    },
                    {
                        id: 'settings.general.distribution_types',
                        title: 'distribution_types.label',
                        type: 'basic',
                        link: '/settings/general/distribution-types',
                    },
                    {
                        id: 'settings.general.states',
                        title: 'states.label',
                        type: 'basic',
                        link: '/settings/general/states',
                    },
                    {
                        id: 'settings.general.cities',
                        title: 'cities.label',
                        type: 'basic',
                        link: '/settings/general/cities',
                    },
                    {
                        id: 'settings.general.routes',
                        title: 'routes.label',
                        type: 'basic',
                        link: '/settings/general/routes',
                    },
                    {
                        id: 'settings.general.templates',
                        title: 'templates.label',
                        type: 'basic',
                        link: '/settings/general/templates',
                    },
                    {
                        id: 'apps.pop.settings.instructions',
                        title: 'instructions.label',
                        type: 'basic',
                        link: '/settings/general/instructions',
                    },
                    {
                        id: 'settings.general.period_types',
                        title: 'period_types.label',
                        type: 'basic',
                        link: '/settings/general/period-types',
                    },
                    {
                        id: 'settings.general.periods',
                        title: 'periods.label',
                        type: 'basic',
                        link: '/settings/general/periods',
                    },
                    {
                        id: 'settings.general.materials',
                        title: 'materials.label',
                        type: 'basic',
                        link: '/settings/general/materials',
                    },
                    {
                        id: 'settings.general.material-categories',
                        title: 'material.categories',
                        type: 'basic',
                        link: '/settings/general/material-categories',
                    },
                ],
            },
        ],
    },
    // {
    //     id: 'nucleooh_campaigns',
    //     title: 'campaigns.label',
    //     type: 'basic',
    //     icon: 'heroicons_outline:megaphone',
    //     link: '/nucleooh/campaigns',
    // },
    // {
    //     id: 'nucleooh_requests',
    //     title: 'requests.label',
    //     type: 'basic',
    //     icon: 'heroicons_outline:chat-bubble-left-ellipsis',
    //     link: '/nucleooh/requests',
    // },
];

export const compactNavigation: FuseNavigationItem[] = [
    {
        id: 'dashboard',
        title: 'dashboard.label',
        tooltip: 'dashboard.label',
        type: 'aside',
        icon: 'heroicons_outline:chart-pie',
        children: [], // This will be filled from defaultNavigation so we don't have to manage multiple sets of the same navigation
    },
    {
        id: 'cms',
        title: 'cms.label',
        tooltip: 'cms.label',
        type: 'aside',
        icon: 'heroicons_outline:megaphone',
        children: [], // This will be filled from defaultNavigation so we don't have to manage multiple sets of the same navigation
    },
    {
        id: 'apps',
        title: 'apps.label',
        tooltip: 'apps.label',
        type: 'aside',
        icon: 'mat_outline:apps',
        children: [], // This will be filled from defaultNavigation so we don't have to manage multiple sets of the same navigation
    },

    {
        id: 'settings',
        title: 'settings.label',
        tooltip: 'settings.label',
        type: 'aside',
        icon: 'heroicons_outline:cog-8-tooth',
        children: [], // This will be filled from defaultNavigation so we don't have to manage multiple sets of the same navigation
    },
    {
        id: 'nucleooh_campaigns',
        title: 'campaigns.label',
        tooltip: 'campaigns.label',
        type: 'basic',
        icon: 'heroicons_outline:megaphone',
        link: '/nucleooh/campaigns',
    },
    {
        id: 'nucleooh_requests',
        title: 'requests.label',
        tooltip: 'requests.label',
        type: 'basic',
        icon: 'heroicons_outline:chat-bubble-left-ellipsis',
        link: '/nucleooh/requests',
    },
];

export const futuristicNavigation: FuseNavigationItem[] = [
    {
        id: 'dashboard',
        title: 'dashboard.label',
        type: 'group',
        children: [], // This will be filled from defaultNavigation so we don't have to manage multiple sets of the same navigation
    },
    {
        id: 'cms',
        title: 'cms.label',
        type: 'group',
        children: [], // This will be filled from defaultNavigation so we don't have to manage multiple sets of the same navigation
    },
    {
        id: 'apps',
        title: 'apps.label',
        type: 'group',
        children: [], // This will be filled from defaultNavigation so we don't have to manage multiple sets of the same navigation
    },
    {
        id: 'settings',
        title: 'settings.label',
        type: 'group',
        children: [], // This will be filled from defaultNavigation so we don't have to manage multiple sets of the same navigation
    },
    {
        id: 'nucleooh_campaigns',
        title: 'campaigns.label',
        type: 'basic',
        icon: 'heroicons_outline:megaphone',
        link: '/nucleooh/campaigns',
    },
    {
        id: 'nucleooh_requests',
        title: 'requests.label',
        type: 'basic',
        icon: 'heroicons_outline:chat-bubble-left-ellipsis',
        link: '/nucleooh/requests',
    },
];

export const horizontalNavigation: FuseNavigationItem[] = [
    {
        id: 'dashboard',
        title: 'dashboard.label',
        type: 'group',
        icon: 'heroicons_outline:chart-pie',
        children: [], // This will be filled from defaultNavigation so we don't have to manage multiple sets of the same navigation
    },
    {
        id: 'cms',
        title: 'cms.label',
        type: 'group',
        icon: 'heroicons_outline:megaphone',
        children: [], // This will be filled from defaultNavigation so we don't have to manage multiple sets of the same navigation
    },
    {
        id: 'apps',
        title: 'apps.label',
        type: 'group',
        icon: 'mat_outline:apps',
        children: [], // This will be filled from defaultNavigation so we don't have to manage multiple sets of the same navigation
    },
    {
        id: 'settings',
        title: 'settings.label',
        type: 'group',
        icon: 'heroicons_outline:cog-8-tooth',
        children: [], // This will be filled from defaultNavigation so we don't have to manage multiple sets of the same navigation
    },
    {
        id: 'nucleooh_campaigns',
        title: 'campaigns.label',
        type: 'basic',
        icon: 'heroicons_outline:megaphone',
        link: '/nucleooh/campaigns',
    },
    {
        id: 'nucleooh_requests',
        title: 'requests.label',
        type: 'basic',
        icon: 'heroicons_outline:chat-bubble-left-ellipsis',
        link: '/nucleooh/requests',
    },
];
