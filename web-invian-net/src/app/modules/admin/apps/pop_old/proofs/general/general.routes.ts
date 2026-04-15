import { Route } from '@angular/router';
import { AddProofComponent } from '@modules/admin/apps/pop_old/proofs/general/add-proof/add-proof.component';
import { PopV1GeneralComponent } from '@modules/admin/apps/pop_old/proofs/general/general.component';

export default [
    {
        path: '',
        component: PopV1GeneralComponent,
    },
    {
        path: 'details',
        component: AddProofComponent,
    },
] satisfies Route[];
