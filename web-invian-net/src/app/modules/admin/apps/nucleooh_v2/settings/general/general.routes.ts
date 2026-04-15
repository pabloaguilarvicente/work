import { Route } from '@angular/router';
import { DeactivateGuard } from '@core/auth/guards/deactivate.guard';
import { SettingsFormCategoriesDetailsComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/categories/details/details.component';
import { ClosureReasonsDetailsComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/closure-reasons/details/details.component';
import { FlowsDetailsComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/flows/details/details.component';
import { SettingsFormsDetailsComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/forms/details/details.component';
import { NucleoohGeneralComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/general.component';
import { SettingsInputDetailsComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/inputs/details/details.component';
import { OpportunityTypesDetailsComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/details/details.component';

export default [
    {
        path: '',
        component: NucleoohGeneralComponent,
    },
    {
        path: 'closure-reasons/details',
        component: ClosureReasonsDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'closure-reasons/details/:id',
        component: ClosureReasonsDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'opportunity-types/details',
        component: OpportunityTypesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'opportunity-types/details/:id',
        component: OpportunityTypesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'flows/details',
        component: FlowsDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'flows/details/:id',
        component: FlowsDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'inputs/details',
        component: SettingsInputDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'inputs/details/:id',
        component: SettingsInputDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'forms/details',
        component: SettingsFormsDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'forms/details/:id',
        component: SettingsFormsDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'form-categories/details',
        component: SettingsFormCategoriesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
    {
        path: 'form-categories/details/:id',
        component: SettingsFormCategoriesDetailsComponent,
        canDeactivate: [DeactivateGuard],
    },
] satisfies Route[];
