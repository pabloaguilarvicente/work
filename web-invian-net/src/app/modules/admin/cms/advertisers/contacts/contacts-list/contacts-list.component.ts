import { AsyncPipe, LowerCasePipe, NgClass, NgTemplateOutlet } from '@angular/common';
import { AfterViewInit, Component, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianOrderOptionComponent } from '@invian/components/filter-menu/order-option-menu/order-option-menu.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianUserComponent } from '@invian/components/user/user.component';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ContactDialogComponent } from '@modules/admin/cms/advertisers/advertisers/advertisers-details/contacts/dialog/dialog.component';
import { Advertiser, Contact } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { AdvertisersService } from '@modules/admin/cms/advertisers/advertisers/advertisers.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { set } from 'lodash-es';

interface Filters {
    advertisers?: number[];
}

@Component({
    selector: 'app-contacts-list',
    templateUrl: './contacts-list.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        LowerCasePipe,
        NgTemplateOutlet,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatPaginatorModule,
        MatMenuModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianFilterSimpleMenusComponent,
        InvianOrderOptionComponent,
        InvianHideOptionComponent,
        InvianUserComponent,
        InvianTableComponent,
        InvianNumbersPipe,
    ],
})
export class ContactsListComponent implements AfterViewInit {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private search?: string | null = null;
    private filtersSelected: Filters = {};

    public advertisersContacts: Contact[] = [];
    public loading = true;
    public resultsLength = 0;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public rowsBeingDeleted = new Set<number>();
    public viewMode: 'grid' | 'list' = 'grid';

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
                        id: row.id,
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
            header: { key: 'phone', label: 'phone.label' },
            cell: 'phone',
            type: 'text',
            sortable: true,
            hide: { label: 'phone.label', visible: true },
        },
        {
            header: { key: 'advertiser.name', label: 'advertiser.label' },
            cell: 'advertiser.name',
            type: 'text',
            sortable: true,
            hide: { label: 'advertiser.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public filterColumns: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row: Advertiser | null) => {
                if (row?.is_agency) {
                    return this.translateService.instant('agency.media');
                } else {
                    return row?.agency
                        ? this.translateService.instant('by.label') + ' ' + row.agency?.name
                        : this.translateService.instant('advertiser.label');
                }
            },
            settings: {
                image: {
                    value: 'icon_url',
                    hidden: (row: Advertiser | null) => !row?.icon_url,
                },
                icon: {
                    value: (row: Advertiser | null) =>
                        row?.is_agency ? 'heroicons_outline:building-office' : 'heroicons_outline:user',
                    hidden: (row: Advertiser | null) => Boolean(row?.icon_url),
                },
            },
            tooltip: (row: Advertiser | null) =>
                !row?.enabled ? this.translateService.instant('advertiser.disabled.label') : null,
            disable: (row: Advertiser | null) => !row?.enabled,
        },
        serviceParams: {
            route: 'advertisers',
            params: {
                fields: ['id', 'name', 'icon_url', 'is_agency', 'agency', 'enabled'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: true,
                type: 'all',
            },
        },
    };

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private translateService: TranslateService,
        private advertisersService: AdvertisersService,
        private router: Router,
        private invianFiltersService: InvianFiltersService,
        private matDialog: MatDialog,
        private invianConfirmation: InvianConfirmationService,
        private advertiserService: AdvertisersService,
        private invianMessages: InvianMessagesService
    ) {}

    ngAfterViewInit(): void {
        this.recoverFilters();
        this.getContacts();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Recover filters from filter service
     */
    private recoverFilters(): void {
        const savedFilters = this.invianFiltersService.getAll();

        if (!savedFilters) return;

        if (this.matPaginator) {
            if (savedFilters.offset) {
                this.matPaginator.pageIndex = (savedFilters.offset ?? 1) - 1;
            }

            if (savedFilters.limit) {
                this.matPaginator.pageSize = savedFilters.limit;
            }
        }

        this.filtersSelected = savedFilters.filtersSelected ?? this.filtersSelected;
        this.sort = savedFilters.sort ?? this.sort;
        this.search = savedFilters.search ?? this.search;
        this.viewMode = savedFilters.viewMode ?? this.viewMode;
    }

    /**
     * Get contacts of the unit
     * @param search : string - search text
     * @param offset : number - offset of the pagination
     */
    private getContacts(reloadPagination?: boolean): void {
        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading = true;

        this.advertisersService.getAdvertiserContacts(this.getParams()).subscribe({
            next: (response) => {
                this.advertisersContacts = response.data;
                this.loading = false;
                this.resultsLength = response.meta.total;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private getParams() {
        const queryParams: QueryParams = {
            fields: [],
            contains: {
                fields: ['email', 'phone', 'fullname'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        const value = setParams(queryParams, this.filtersSelected);

        this.invianFiltersService.set('sort', this.sort);
        this.invianFiltersService.set('offset', this.matPaginator.pageIndex + 1);
        this.invianFiltersService.set('limit', this.matPaginator.pageSize);
        this.invianFiltersService.set('filtersSelected', this.filtersSelected);

        return value;
    }

    /**
     * Calls the service to delete a contact
     * @param id : number - Id of the contact to delete
     */
    private deleteContact(contact: Contact): void {
        this.rowsBeingDeleted.add(contact.id);
        this.advertiserService.deleteAdvertiserContact(contact.id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.rowsBeingDeleted.delete(contact.id);
                this.getContacts();
            },
            error: () => {
                this.rowsBeingDeleted.delete(contact.id);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(search: string | null): void {
        this.search = search;
        this.matPaginator.pageIndex = 0;
        this.getContacts(true);
    }

    public onSelectionChange(value: Advertiser[]): void {
        set(
            this.filtersSelected,
            'advertisers',
            value.map((x) => x.id)
        );

        this.getContacts(true);
    }

    /**
     * Sort table
     * @param sort : Sort - sort object
     */
    public getSort(value: Sort): void {
        this.sort = value;
        this.getContacts(true);
    }

    /**
     * Change view mode
     * @param mode : number - 1 = Grid Mode, 2 = List Mode
     */
    public toggleViewMode(mode: 'grid' | 'list'): void {
        if (this.viewMode === mode) {
            return;
        }

        this.invianFiltersService.set('viewMode', mode);
        this.viewMode = mode;
    }

    public goToAdvertiser(contact: Contact) {
        if (contact.advertiser.is_agency) {
            this.router.navigate(['cms/advertisers/agencies/agencies-details', contact.advertiser.id], {
                queryParams: { contacts: true },
            });
        } else {
            this.router.navigate(['cms/advertisers/advertisers/advertisers-details', contact.advertiser.id], {
                queryParams: { contacts: true },
            });
        }
    }

    public onEdit(contact: Contact): void {
        this.matDialog
            .open(ContactDialogComponent, {
                width: '95%',
                maxWidth: '600px',
                maxHeight: '90vh',
                disableClose: true,
                autoFocus: false,
                data: {
                    contact: contact,
                    typeAdv: contact.advertiser.is_agency ? 'agency' : 'advertiser',
                    advertiserId: contact.advertiser.id,
                },
            })
            .afterClosed()
            .subscribe((response) => {
                if (response) {
                    this.getContacts();
                }
            });
    }

    /**
     * Open a dialog to delete a contact
     * @param id : number - Id of the contact to delete
     */
    public openDialogToDelete(contact: Contact) {
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.deleteContact(contact);
                }
            });
    }

    /**
     * Get contacts of the page selected
     * @param $page : PageEvent - page properties
     */
    public onPageChange(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);
        this.getContacts();
    }
}
