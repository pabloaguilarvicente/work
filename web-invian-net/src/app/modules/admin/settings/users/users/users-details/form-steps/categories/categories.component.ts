import { Component, OnInit } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { ClientCategory } from '@modules/admin/settings/users/categories/categories.model';
import { CategoriesService } from '@modules/admin/settings/users/categories/categories.service';
import { PersonCategory } from '@modules/admin/settings/users/users/users-details/form-steps/categories/categories.model';
import { UsersCategoriesService } from '@modules/admin/settings/users/users/users-details/form-steps/categories/categories.service';
import { ResponsableDialogComponent } from '@modules/admin/settings/users/users/users-details/responsable-dialog/responsable-dialog.component';
import { UsersService } from '@modules/admin/settings/users/users/users.service';
import { TranslateModule } from '@ngx-translate/core';
import { Profile } from '@shared/models/profile.models';
import { SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { ProfileService } from '@shared/services/profile.service';
import { Dictionary } from 'lodash';
import { keyBy } from 'lodash-es';
import { Observable, forkJoin, take } from 'rxjs';

interface ClientCategorySelection extends ClientCategory {
    // Indicates if the category is selected
    selected: boolean;
    // Id of the person category. Used to remove the category from the persor
    id_cat_per: number;
}

@Component({
    selector: 'users-categories',
    templateUrl: './categories.component.html',
    imports: [
        ReactiveFormsModule,
        FormsModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        TranslateModule,
        MatTabsModule,
        MatSelectModule,
        MatIconModule,
        MatDialogModule,
        MatTooltipModule,
        MatCheckboxModule,
        InvianSearchOptionComponent,
    ],
})
export class CategoriesComponent implements OnInit {
    /**
     * Indicates if a checkbox has been changed
     */
    public checkBoxDirty = false;
    public categoriesList?: ClientCategorySelection[] = [];
    public filteredCategoriesList?: ClientCategorySelection[] = [];
    public isLoading = false;
    public searchTerm: string | null = null;
    private clientCategories?: ClientCategory[];
    private personId!: number;
    private profile!: Profile;
    public salesExecutivesIds = new Set<number>();
    private currentPersonCategories = new Set<number>();

    /**
     * Constructor
     */
    constructor(
        private usersCategoriesService: UsersCategoriesService,
        private usersService: UsersService,
        private categoriesService: CategoriesService,
        private profileService: ProfileService,
        private matDialog: MatDialog,
        private campaignService: CampaignsService,
        private invianMessages: InvianMessagesService
    ) {}

    ngOnInit(): void {
        this.profileService.profile.client?.settings.campaigns_categories_responsables_id.map((id) => {
            this.salesExecutivesIds.add(id);
        });

        this.usersService
            .getPersonId()
            .pipe(take(1))
            .subscribe((personId) => {
                this.personId = personId;
                this.getClientCategories();
            });

        this.getProfile();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get all the categories available for the client
     */
    private getClientCategories(): void {
        this.isLoading = true;
        this.checkBoxDirty = false;
        const params = {
            sort: { name: SortDirection.ASC },
            paginate: false,
        };
        this.categoriesService.getAll(params).subscribe({
            next: (response) => {
                this.clientCategories = response.data;

                if (this.personId) this.getPersonCategories();
            },
        });
    }

    /**
     * Get profile information
     */
    private getProfile(): void {
        this.profile = this.profileService.profile;
    }

    /**
     * Get categories of the person
     */
    private getPersonCategories(): void {
        const params = {
            sort: { name: SortDirection.ASC },
            paginate: false,
        };
        this.usersCategoriesService.getAll(this.personId, params).subscribe({
            next: (response) => {
                const personCategories = keyBy(response.data, 'category.id');
                this.currentPersonCategories = new Set(Object.keys(personCategories).map((key) => parseInt(key)));
                this.setPersonCategories(personCategories);

                if (this.personId === this.profile.person.id) {
                    this.profile.categories = response.data.map((item) => item.category);
                    this.profileService.profile = this.profile;
                }
            },
        });
    }

    /**
     * Establish the selected categories and the not selected categories.
     */
    private setPersonCategories(personCategories: Dictionary<PersonCategory>): void {
        this.categoriesList = this.clientCategories?.map((item) => {
            const category = personCategories[item.id];

            if (category) {
                return {
                    ...item,
                    selected: true,
                    id_cat_per: category.id,
                };
            }
            return { ...item, selected: false, id_cat_per: 0 };
        });

        const saved = this.searchTerm;
        const term = (saved || '').trim().toLowerCase();
        if (term) {
            this.applyCategoriesFilter(term);
        } else {
            this.filteredCategoriesList = this.categoriesList ? [...this.categoriesList] : [];
        }
        this.isLoading = false;
    }

    private applyCategoriesFilter(term: string): void {
        if (!term) {
            this.filteredCategoriesList = this.categoriesList ? [...this.categoriesList] : [];
            return;
        }
        this.filteredCategoriesList = (this.categoriesList || []).filter((c) => c.name.toLowerCase().includes(term));
    }

    private getCampaignsWherePersonIsSalesExecutive(): Observable<ResponseI<Campaign[]>> {
        return this.campaignService.getCampaigns({
            fields: [
                'id',
                'name',
                'advertiser.name',
                'operation.name',
                'responsable',
                'origin',
                'start_date',
                'finish_date',
                'amount',
                'status',
                'created_at',
                'total',
            ],
            custom_status: {
                scheduled: Dates.format(new Date(), DateFormat.DATE_01),
                active: Dates.format(new Date(), DateFormat.DATE_01),
            },
            paginate: false,
            responsables: this.personId,
            sort: {
                name: SortDirection.ASC,
            },
        });
    }

    private updateUserCategories(observables: Observable<ResponseI>[]): void {
        if (observables.length > 0) {
            forkJoin(observables).subscribe({
                next: (responses) => {
                    this.isLoading = false;
                    this.checkBoxDirty = false;
                    this.invianMessages.success(responses[0].message);
                    this.getPersonCategories();
                },
                error: () => {
                    this.getPersonCategories();
                },
            });
        } else {
            this.isLoading = false;
            this.checkBoxDirty = false;
        }
    }

    private addCategory(id: number): Observable<ResponseI<PersonCategory>> {
        const params = {
            clients_categories: [
                {
                    id: id,
                    enabled: true,
                },
            ],
        };
        return this.usersCategoriesService.create(this.personId, params);
    }

    private removeCategory(personCategoryId: number): Observable<ResponseI<boolean>> {
        return this.usersCategoriesService.delete(this.personId, personCategoryId);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public cancel(): void {
        this.getPersonCategories();
    }

    public submit(): void {
        this.isLoading = true;
        const observables: Observable<ResponseI>[] = [];

        const removedSalesExecutiveCategories: number[] = [];

        this.categoriesList?.forEach((category) => {
            if (category.selected && !this.currentPersonCategories.has(category.id)) {
                observables.push(this.addCategory(category.id));
            }

            if (!category.selected && this.currentPersonCategories.has(category.id)) {
                if (this.salesExecutivesIds.has(category.id)) {
                    removedSalesExecutiveCategories.push(category.id_cat_per);
                } else {
                    observables.push(this.removeCategory(category.id_cat_per));
                }
            }
        });

        if (removedSalesExecutiveCategories.length === 0) {
            this.updateUserCategories(observables);
            return;
        }

        this.getCampaignsWherePersonIsSalesExecutive().subscribe({
            next: (response) => {
                if (response.data.length === 0) {
                    removedSalesExecutiveCategories.forEach((id) => {
                        observables.push(this.removeCategory(id));
                    });
                    this.updateUserCategories(observables);
                    return;
                }

                this.matDialog
                    .open(ResponsableDialogComponent, {
                        data: {
                            personId: this.personId,
                            campaigns: response.data,
                        },
                        autoFocus: false,
                        width: '100%',
                        maxWidth: '800px',
                    })
                    .afterClosed()
                    .subscribe((result: boolean | undefined) => {
                        // If its TRUE, the user has replaced the sales executive from the campaigns where the sales executive
                        // was the person being edited.
                        // If its FALSE, the sales executive category won't be removed.
                        // If its UNDEFINED, the user cancelled the dialog, do nothing.
                        if (result === undefined) {
                            this.isLoading = false;
                            this.checkBoxDirty = false;
                            this.getPersonCategories();

                            return;
                        }

                        if (result) {
                            removedSalesExecutiveCategories.forEach((id) => {
                                observables.push(this.removeCategory(id));
                            });
                            this.updateUserCategories(observables);
                            return;
                        }

                        // result === false
                        this.categoriesList?.forEach((category) => {
                            if (!category.selected && removedSalesExecutiveCategories.includes(category.id_cat_per)) {
                                category.selected = true;
                            }
                        });
                        this.updateUserCategories(observables);
                    });
            },
            error: () => {
                this.isLoading = false;
                this.updateUserCategories(observables);
            },
        });
    }

    public getSearch(value: string | null): void {
        this.searchTerm = value;
        this.applyCategoriesFilter((value || '').trim().toLowerCase());
    }
}
