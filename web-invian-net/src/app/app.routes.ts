import { Routes } from '@angular/router';
import { AuthGuard } from '@core/auth/guards/auth.guard';
import { NoAuthGuard } from '@core/auth/guards/no-auth.guard';
import { permissionGuard } from '@core/auth/guards/permission.guard';
import { LayoutComponent } from '@layout/layout.component';
import { initialDataResolver } from 'app/app.resolvers';

export const routes: Routes = [
    // Redirect empty path to '/home'
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'home',
    },

    // Redirect signed in user to the '/home'
    //
    // After the user signs in, the sign in page will redirect the user to the 'signed-in-redirect'
    // path. Below is another redirection for that path to redirect the user to the desired
    // location. This is a small convenience to keep all main routes together here on this file.
    {
        path: 'signed-in-redirect',
        pathMatch: 'full',
        redirectTo: 'home',
    },

    // Auth routes for guests
    {
        path: '',
        canActivate: [NoAuthGuard],
        canActivateChild: [NoAuthGuard],
        component: LayoutComponent,
        data: {
            layout: 'empty',
        },
        children: [
            {
                path: 'confirmation-required',
                loadChildren: () => import('@modules/auth/confirmation-required/confirmation-required.routes'),
            },
            {
                path: 'forgot-password',
                loadComponent: () =>
                    import('@modules/auth/forgot-password/forgot-password.component').then(
                        (m) => m.AuthForgotPasswordComponent
                    ),
            },
            {
                path: 'reset-password',
                loadComponent: () =>
                    import('@modules/auth/reset-password/reset-password.component').then(
                        (m) => m.AuthResetPasswordComponent
                    ),
            },
            {
                path: 'sign-in',
                loadComponent: () =>
                    import('@modules/auth/sign-in/sign-in.component').then((m) => m.AuthSignInComponent),
            },
        ],
    },

    // Auth routes for authenticated users
    {
        path: '',
        canActivate: [AuthGuard],
        canActivateChild: [AuthGuard],
        component: LayoutComponent,
        data: {
            layout: 'empty',
        },
        children: [
            {
                path: 'sign-out',
                loadComponent: () =>
                    import('@modules/auth/sign-out/sign-out.component').then((m) => m.AuthSignOutComponent),
            },
            {
                path: 'unlock-session',
                loadChildren: () => import('@modules/auth/unlock-session/unlock-session.routes'),
            },
        ],
    },

    // Admin routes
    {
        path: '',
        canActivate: [AuthGuard, permissionGuard],
        canActivateChild: [AuthGuard, permissionGuard],
        component: LayoutComponent,
        resolve: {
            initialData: initialDataResolver,
        },
        children: [
            // Home
            {
                path: 'home',
                loadComponent: () => import('@modules/pages/home/home.component').then((m) => m.LandingHomeComponent),
            },

            // Profile
            {
                path: 'profile',
                loadChildren: () => import('@modules/pages/profile/profile.routes'),
            },

            // Organization
            {
                path: 'organization',
                loadChildren: () => import('@modules/pages/organization/organization.routes'),
            },

            // Dashboard
            {
                path: 'dashboard',
                children: [
                    {
                        path: 'general',
                        loadChildren: () => import('@modules/admin/dashboard/general/general.routes'),
                    },
                    {
                        path: 'incidences',
                        loadChildren: () => import('@modules/admin/dashboard/incidences/incidences.routes'),
                    },
                    {
                        path: 'reports-log',
                        loadChildren: () => import('@modules/admin/dashboard/reports-log/reports-log.routes'),
                    },
                ],
            },

            // CMS
            {
                path: 'cms',
                children: [
                    {
                        path: 'campaigns',
                        loadChildren: () => import('@modules/admin/cms/campaigns/campaigns.routes'),
                    },
                    {
                        path: 'arts',
                        loadChildren: () => import('@modules/admin/cms/arts/arts.routes'),
                    },
                    {
                        path: 'availability',
                        loadChildren: () => import('@modules/admin/cms/availability/availability.routes'),
                    },
                    {
                        path: 'playlist',
                        loadChildren: () => import('@modules/admin/cms/playlist/playlist.routes'),
                    },
                    {
                        path: 'reports',
                        loadChildren: () => import('@modules/admin/cms/reports/reports.routes'),
                    },
                    {
                        path: 'advertisers',
                        children: [
                            {
                                path: 'advertisers',
                                loadChildren: () =>
                                    import('@modules/admin/cms/advertisers/advertisers/advertisers.routes'),
                            },
                            {
                                path: 'agencies',
                                loadChildren: () =>
                                    import('@modules/admin/cms/advertisers/advertisers/advertisers.routes'),
                            },
                            {
                                path: 'contacts',
                                loadChildren: () => import('@modules/admin/cms/advertisers/contacts/contacts.routes'),
                            },
                            {
                                path: 'advertiser-types',
                                loadChildren: () =>
                                    import('@modules/admin/cms/advertisers/advertiser-types/advertiser-types.routes'),
                            },
                        ],
                    },
                ],
            },

            // Apps
            {
                path: 'apps',
                children: [
                    {
                        path: 'nucleooh',
                        children: [
                            {
                                path: 'dashboard',
                                loadChildren: () => import('@modules/admin/apps/nucleooh/dashboard/dashboard.routes'),
                            },
                            {
                                path: 'requests',
                                loadChildren: () => import('@modules/admin/apps/nucleooh/requests/requests.routes'),
                            },
                            {
                                path: 'settings',
                                children: [
                                    {
                                        path: 'general',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/nucleooh/settings/general/general.routes'),
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        path: 'nucleooh_v2',
                        children: [
                            {
                                path: 'settings',
                                children: [
                                    {
                                        path: 'general',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/nucleooh_v2/settings/general/general.routes'),
                                    },
                                ],
                            },
                            {
                                path: 'opportunities',
                                loadChildren: () =>
                                    import('@modules/admin/apps/nucleooh_v2/opportunities/opportunities.routes'),
                            },
                            {
                                path: 'dashboard',
                                loadChildren: () =>
                                    import('@modules/admin/apps/nucleooh_v2/dashboard/dashboard.routes'),
                            },
                        ],
                    },
                    {
                        path: 'mercadooh',
                        children: [
                            {
                                path: 'campaigns',
                                loadChildren: () => import('@modules/admin/apps/mercadooh/campaigns/campaigns.routes'),
                            },
                            {
                                path: 'advertisers',
                                loadChildren: () =>
                                    import('@modules/admin/apps/mercadooh/advertiser/advertiser.routes'),
                            },
                            {
                                path: 'settings',
                                children: [
                                    {
                                        path: 'licences',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/mercadooh/settings/licences/licences.routes'),
                                    },
                                    {
                                        path: 'general',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/mercadooh/settings/general/general.routes'),
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        path: 'smart_player',
                        children: [
                            {
                                path: 'status',
                                loadComponent: () =>
                                    import(
                                        '@modules/admin/apps/smart_player/status/status-list/status-list.component'
                                    ).then((m) => m.StatusListComponent),
                            },
                            {
                                path: 'settings',
                                children: [
                                    {
                                        path: 'licences',
                                        loadChildren: () =>
                                            import(
                                                '@modules/admin/apps/smart_player/settings/licences/licences.routes'
                                            ),
                                    },
                                    {
                                        path: 'layouts',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/smart_player/settings/layouts/layouts.routes'),
                                    },
                                    {
                                        path: 'general',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/smart_player/settings/general/general.routes'),
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        path: 'pop',
                        children: [
                            {
                                path: 'reports',
                                loadChildren: () => import('@modules/admin/apps/pop/files/files.routes'),
                            },
                            {
                                path: 'status',
                                loadChildren: () => import('@modules/admin/apps/pop/status/status.routes'),
                            },
                            {
                                path: 'tracking',
                                loadComponent: () =>
                                    import('@modules/admin/apps/pop/tracking/tracking.component').then(
                                        (m) => m.TrackingComponent
                                    ),
                            },
                            {
                                path: 'work-orders',
                                loadChildren: () => import('@modules/admin/apps/pop/work-orders/work-orders.routes'),
                            },
                            {
                                path: 'settings',
                                children: [
                                    {
                                        path: 'licences',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/pop/settings/licences/licences.routes'),
                                    },
                                    {
                                        path: 'general',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/pop/settings/general/general.routes'),
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        path: 'pop_v1',
                        children: [
                            {
                                path: 'proofs',
                                children: [
                                    {
                                        path: 'general',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/pop_old/proofs/general/general.routes'),
                                    },
                                    {
                                        path: 'board',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/pop_old/proofs/board/board.routes'),
                                    },
                                    {
                                        path: 'checking',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/pop_old/proofs/checking/checking.routes'),
                                    },
                                ],
                            },
                            {
                                path: 'settings',
                                children: [
                                    {
                                        path: 'licences',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/pop_old/settings/licences/licences.routes'),
                                    },
                                    {
                                        path: 'general',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/pop_old/settings/general/general.routes'),
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        path: 'live',
                        children: [
                            {
                                path: 'status',
                                loadChildren: () => import('@modules/admin/apps/live/status/status.routes'),
                            },
                            {
                                path: 'settings',
                                children: [
                                    {
                                        path: 'licences',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/live/settings/licences/licences.routes'),
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        path: 'health',
                        children: [
                            {
                                path: 'status',
                                loadChildren: () => import('@modules/admin/apps/health/monitoring/monitoring.routes'),
                            },
                            {
                                path: 'settings',
                                children: [
                                    {
                                        path: 'licences',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/health/settings/licences/licences.routes'),
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        path: 'screen',
                        children: [
                            {
                                path: 'settings',
                                children: [
                                    {
                                        path: 'licences',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/screen/settings/licences/licences.routes'),
                                    },
                                    {
                                        path: 'settings',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/screen/settings/settings/settings.routes'),
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        path: 'task',
                        children: [
                            {
                                path: 'dashboard',
                                loadChildren: () => import('@modules/admin/apps/task/dashboard/dashboard.routes'),
                            },
                            {
                                path: 'status',
                                loadChildren: () => import('@modules/admin/apps/task/status/status.routes'),
                            },
                            {
                                path: 'work-orders',
                                loadChildren: () => import('@modules/admin/apps/task/work-orders/work-orders.routes'),
                            },
                            {
                                path: 'work-order-results',
                                loadChildren: () =>
                                    import('@modules/admin/apps/task/work-order-results/work-order-results.routes'),
                            },
                            {
                                path: 'settings',
                                children: [
                                    {
                                        path: 'licences',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/task/settings/licences/licences.routes'),
                                    },
                                    {
                                        path: 'general',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/task/settings/general/general.routes'),
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        path: 'audiences',
                        children: [
                            {
                                path: 'settings/licences',
                                loadChildren: () =>
                                    import('@modules/admin/apps/vehicles/settings/licences/licences.routes'),
                            },
                        ],
                    },
                    {
                        path: 'board',
                        children: [
                            {
                                path: 'dashboard',
                                loadChildren: () => import('@modules/admin/apps/board/dashboard/dashboard.routes'),
                            },
                            {
                                path: 'settings',
                                children: [
                                    {
                                        path: 'licences',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/board/settings/licences/licences.routes'),
                                    },
                                    {
                                        path: 'general',
                                        loadChildren: () =>
                                            import('@modules/admin/apps/board/settings/general/general.routes'),
                                    },
                                ],
                            },
                            {
                                path: 'installations',
                                children: [
                                    {
                                        path: 'dashboard',
                                        loadChildren: () =>
                                            import(
                                                '@modules/admin/apps/board/installations/dashboard/dashboard.routes'
                                            ),
                                    },
                                    {
                                        path: 'installations',
                                        loadChildren: () =>
                                            import(
                                                '@modules/admin/apps/board/installations/installations/installations.routes'
                                            ),
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },

            // Settings
            {
                path: 'settings',
                children: [
                    {
                        path: 'inventory',
                        children: [
                            {
                                path: 'units',
                                loadChildren: () =>
                                    import('@modules/admin/settings/inventory/units/units-routing.routes'),
                            },
                            {
                                path: 'faces',
                                loadChildren: () => import('@modules/admin/settings/inventory/faces/faces.routes'),
                            },
                            {
                                path: 'unit-types',
                                loadChildren: () =>
                                    import('@modules/admin/settings/inventory/unit-types/unit-types.routes'),
                            },
                            {
                                path: 'face-types',
                                loadChildren: () =>
                                    import('@modules/admin/settings/inventory/face-types/face-types.routes'),
                            },
                            {
                                path: 'measures',
                                loadChildren: () =>
                                    import('@modules/admin/settings/inventory/measures/measures.routes'),
                            },
                            {
                                path: 'restrictions',
                                loadChildren: () =>
                                    import('@modules/admin/settings/inventory/restrictions/restrictions.routes'),
                            },
                            {
                                path: 'tags',
                                loadChildren: () => import('@modules/admin/settings/inventory/tags/tags.routes'),
                            },
                        ],
                    },
                    {
                        path: 'warehouses',
                        children: [
                            {
                                path: 'warehouses',
                                loadChildren: () =>
                                    import('@modules/admin/settings/warehouses/warehouses/warehouses.routes'),
                            },
                            {
                                path: 'transaction-categories',
                                loadChildren: () =>
                                    import(
                                        '@modules/admin/settings/warehouses/transaction-categories/transaction-categories.routes'
                                    ),
                            },
                            {
                                path: 'transactions',
                                loadChildren: () =>
                                    import('@modules/admin/settings/warehouses/transactions/transactions.routes'),
                            },
                            {
                                path: 'materials-reception',
                                loadChildren: () =>
                                    import(
                                        '@modules/admin/settings/warehouses/materials-reception/materials-reception.routes'
                                    ),
                            },
                        ],
                    },
                    {
                        path: 'users',
                        children: [
                            {
                                path: 'users',
                                loadChildren: () => import('@modules/admin/settings/users/users/users.routes'),
                            },
                            {
                                path: 'roles',
                                loadChildren: () => import('@modules/admin/settings/users/roles/roles.routes'),
                            },
                            {
                                path: 'categories',
                                loadChildren: () =>
                                    import('@modules/admin/settings/users/categories/categories.routes'),
                            },
                            {
                                path: 'actions-log',
                                loadChildren: () =>
                                    import('@modules/admin/settings/users/actions-logs/actions-logs.routes'),
                            },
                        ],
                    },
                    {
                        path: 'rules',
                        children: [
                            {
                                path: 'rules',
                                loadChildren: () => import('@modules/admin/settings/rules/rules/rules.routes'),
                            },
                            {
                                path: 'actions',
                                loadChildren: () => import('@modules/admin/settings/rules/actions/actions.routes'),
                            },
                            {
                                path: 'conditions',
                                loadChildren: () =>
                                    import('@modules/admin/settings/rules/conditions/conditions.routes'),
                            },
                        ],
                    },
                    {
                        path: 'general',
                        children: [
                            {
                                path: 'schedules',
                                loadChildren: () =>
                                    import('@modules/admin/settings/general/schedules/schedules.routes'),
                            },
                            {
                                path: 'diagnostics',
                                loadChildren: () =>
                                    import('@modules/admin/settings/general/diagnostics/diagnostics.routes'),
                            },
                            {
                                path: 'operation-types',
                                loadChildren: () =>
                                    import('@modules/admin/settings/general/operation-types/operation-types.routes'),
                            },
                            {
                                path: 'distribution-types',
                                loadChildren: () =>
                                    import(
                                        '@modules/admin/settings/general/distribution-types/distribution-types.routes'
                                    ),
                            },
                            {
                                path: 'states',
                                loadChildren: () => import('@modules/admin/settings/general/states/states.routes'),
                            },
                            {
                                path: 'cities',
                                loadChildren: () => import('@modules/admin/settings/general/cities/cities.routes'),
                            },
                            {
                                path: 'routes',
                                loadChildren: () => import('@modules/admin/settings/general/routes/routes.routes'),
                            },
                            {
                                path: 'templates',
                                loadChildren: () =>
                                    import('@modules/admin/settings/general/templates/templates.routes'),
                            },
                            {
                                path: 'instructions',
                                loadChildren: () =>
                                    import('@modules/admin/settings/general/instructions/instructions.routes'),
                            },
                            {
                                path: 'period-types',
                                loadChildren: () =>
                                    import('@modules/admin/settings/general/period-types/period-types.routes'),
                            },
                            {
                                path: 'periods',
                                loadChildren: () => import('@modules/admin/settings/general/periods/periods.routes'),
                            },
                            {
                                path: 'materials',
                                loadChildren: () =>
                                    import('@modules/admin/settings/general/materials/materials.routes'),
                            },
                            {
                                path: 'costs',
                                loadChildren: () => import('@modules/admin/settings/general/costs/costs.routes'),
                            },
                            {
                                path: 'material-categories',
                                loadChildren: () =>
                                    import(
                                        '@modules/admin/settings/general/material-categories/material-categories.routes'
                                    ),
                            },
                            {
                                path: 'series',
                                loadChildren: () => import('@modules/admin/settings/general/series/series.routes'),
                            },
                            {
                                path: 'incidence-categories',
                                loadChildren: () =>
                                    import(
                                        '@modules/admin/settings/general/incidence-categories/incidence-categories.routes'
                                    ),
                            },
                            {
                                path: 'discount-categories',
                                loadChildren: () =>
                                    import(
                                        '@modules/admin/settings/general/discount-categories/discount-categories.routes'
                                    ),
                            },
                            {
                                path: 'discounts',
                                loadChildren: () =>
                                    import('@modules/admin/settings/general/discounts/discounts.routes'),
                            },
                        ],
                    },
                ],
            },

            // Nucleooh
            {
                path: 'nucleooh',
                children: [
                    {
                        path: 'requests',
                        loadChildren: () => import('@modules/nucleooh/requests/requests.routes'),
                    },
                    {
                        path: 'campaigns',
                        loadChildren: () => import('@modules/nucleooh/campaigns/campaigns.routes'),
                    },
                    {
                        path: 'opportunities',
                        loadChildren: () => import('@modules/nucleooh/opportunities/opportunities.routes'),
                    },
                ],
            },

            // Errors
            {
                path: 'errors',
                loadComponent: () =>
                    import('@modules/pages/error/errors/errors.component').then((m) => m.ErrorsComponent),
            },

            // 404 & Catch all
            {
                path: '404',
                pathMatch: 'full',
                loadComponent: () =>
                    import('@modules/pages/error/error-404/error-404.component').then((m) => m.Error404Component),
            },
            {
                path: '**',
                redirectTo: '404',
            },
        ],
    },
];
