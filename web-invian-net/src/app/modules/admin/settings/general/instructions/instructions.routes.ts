import { Route } from '@angular/router';
import { InstructionsDetailsComponent } from '@modules/admin/settings/general/instructions/instructions-details/instructions-details.component';
import { InstructionsListComponent } from '@modules/admin/settings/general/instructions/instructions-list/instructions-list.component';

export default [
    {
        path: '',
        component: InstructionsListComponent,
    },
    {
        path: 'details',
        component: InstructionsDetailsComponent,
    },
    {
        path: 'details/:id',
        component: InstructionsDetailsComponent,
    },
] satisfies Route[];
