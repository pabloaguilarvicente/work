import { Route } from '@angular/router';
import { ContactsListComponent } from '@modules/admin/cms/advertisers/contacts/contacts-list/contacts-list.component';

export default [
    {
        path: '',
        component: ContactsListComponent,
    },
] satisfies Route[];
