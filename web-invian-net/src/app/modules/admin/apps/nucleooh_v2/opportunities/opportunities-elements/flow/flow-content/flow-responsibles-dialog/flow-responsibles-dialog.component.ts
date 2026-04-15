/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { OpportunityFlow } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/opportunities-flow.model';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { Category } from '@modules/admin/settings/general/routes/routes.model';
import { CategoriesService } from '@modules/admin/settings/users/categories/categories.service';
import { TranslateModule } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { Person } from '@shared/models/person.model';
import { SortDirection } from '@shared/models/query-params';
import { PersonService } from '@shared/services/person.service';
import { unionBy } from 'lodash';
import { map, Observable, of, tap } from 'rxjs';

interface PersonInFlow extends Person {
    tag?: string;
}
@Component({
    selector: 'app-flow-responsibles-dialog',
    templateUrl: './flow-responsibles-dialog.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        TranslateModule,
        InvianTableComponent,
        InvianSearchOptionComponent,
        FuseAlertComponent,
    ],
})
export class FlowResponsiblesDialogComponent implements OnInit {
    private search = signal<string | null>('');
    public sort = signal({ active: 'name', direction: SortDirection.ASC });

    private categoriesService = inject(CategoriesService);

    public columns: Columns[] = [
        {
            header: { key: 'avatar_url', label: 'photo.label' },
            cell: 'avatar_url',
            type: 'avatar',
            sortable: false,
            hide: { label: 'photo.label', visible: true },
            settings: {
                avatar: (row) => {
                    return {
                        id: row.user.id,
                        name: row.name,
                        lastname: row.lastname,
                        avatar_url: row.avatar_url === 'invian-sources/images/profile.png' ? undefined : row.avatar_url,
                    };
                },
            },
        },
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'lastname', label: 'lastname.label' },
            cell: 'lastname',
            type: 'text',
            sortable: true,
            hide: { label: 'lastname.label', visible: true },
        },
        {
            header: { key: 'email', label: 'email.label' },
            cell: 'email',
            type: 'text',
            sortable: true,
            hide: { label: 'email.label', visible: true },
        },
        {
            header: { key: 'tag', label: '' },
            cell: 'tag',
            type: 'template',
            sortable: false,
            hide: { label: '', visible: true },
        },
    ];

    public category = signal<Category | null>(null);

    public readonly data: OpportunityFlow = inject(MAT_DIALOG_DATA);
    private opportunityService = inject(OpportunitiesService);
    private router = inject(Router);
    private personsService = inject(PersonService);

    private opportunity: Opportunity | null = null;

    public loading = false;

    public datasource: PersonInFlow[] = [];

    private clipboard = inject(Clipboard);

    private invianMessages = inject(InvianMessagesService);

    public getSort(value: Sort): void {
        this.sort.set(value);
    }

    ngOnInit(): void {
        this.opportunityService.opportunity.subscribe((opportunity) => {
            this.opportunity = opportunity;
        });

        this.getCategory().subscribe(() => {
            this.getDatasource();
        });
    }

    private getCategory(): Observable<any> {
        if (!this.data.flow.user_category_id) return of(void 0);
        return this.categoriesService.get(this.data.flow.user_category_id).pipe(
            tap((response) => {
                this.category.set(response.data);
            })
        );
    }

    private getSaleExecutive(): Observable<PersonInFlow | null> {
        if (!this.data.flow.options?.approve_by_creator) return of(null);
        if (!this.opportunity?.responsable) return of(null);
        return this.personsService.getPerson<Person>(this.opportunity.responsable.id).pipe(
            map((response) => {
                return {
                    ...response.data,
                    tag: 'sales_executive',
                };
            })
        );
    }

    private getCreator(): Observable<PersonInFlow | null> {
        if (!this.data.flow.options?.approve_by_creator) return of(null);
        if (!this.opportunity?.generated.id) return of(null);
        if (this.opportunity.generated.id === this.opportunity.responsable.users_id) return of(null);
        return this.personsService
            .getPersons({
                users: this.opportunity.generated.id,
            })
            .pipe(
                map((response) => {
                    return {
                        ...response.data[0],
                        tag: 'creator',
                    };
                })
            );
    }

    private getPersonsWithCategory(): Observable<PersonInFlow[]> {
        if (!this.data.flow.user_category_id) return of([]);
        return this.personsService
            .getPersons({
                fields: [
                    'id',
                    'name',
                    'lastname',
                    'email',
                    'description',
                    'created_at',
                    'avatar_url',
                    'job_title',
                    'role',
                    'user.id',
                ],
                contains: { fields: ['fullname', 'name', 'lastname', 'email'], text: this.search() },
                sort: { [this.sort().active]: this.sort().direction },
                categories: [this.data.flow.user_category_id],
                paginate: false,
            })
            .pipe(
                map((response) =>
                    response.data.map((person) => {
                        return {
                            ...person,
                            tag: this.category()?.name || '',
                        };
                    })
                )
            );
    }

    private getDatasource(): void {
        this.loading = true;
        const saleExecutive = this.getSaleExecutive();
        const creator = this.getCreator();
        const personsWithCategory = this.getPersonsWithCategory();

        sendObservablesInSequence([saleExecutive, creator, personsWithCategory]).subscribe({
            next: ([salesExecutivePerson, creatorPerson, list]) => {
                const extras = [salesExecutivePerson, creatorPerson].filter((person) => person !== null);
                this.datasource = unionBy(list, extras, 'id') as PersonInFlow[];

                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    public copyEmails(): void {
        const emails = this.datasource.map((person) => person.email).filter((email) => email);

        this.clipboard.copy(emails.join(', '));
        this.invianMessages.success('copy_to_clipboard.copied');
    }

    public goToFlowConfiguration(): void {
        const url = this.router.serializeUrl(
            this.router.createUrlTree(['/apps/nucleooh_v2/settings/general/flows/details', this.data.flow.id])
        );
        window.open(url, '_blank', 'noopener,noreferrer');
    }

    public getSearch(value: string | null): void {
        this.search.set(value);
    }
}
