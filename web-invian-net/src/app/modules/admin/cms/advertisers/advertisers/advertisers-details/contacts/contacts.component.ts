import { AsyncPipe, LowerCasePipe, NgClass } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianUserComponent } from '@invian/components/user/user.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ContactDialogComponent } from '@modules/admin/cms/advertisers/advertisers/advertisers-details/contacts/dialog/dialog.component';
import { AdvertisingEntity, Contact } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { AdvertisersService } from '@modules/admin/cms/advertisers/advertisers/advertisers.service';
import { TranslateModule } from '@ngx-translate/core';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';

@Component({
    selector: 'advertisers-contacts',
    templateUrl: './contacts.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatPaginatorModule,
        TranslateModule,
        InvianUserComponent,
        InvianTableComponent,
    ],
})
export class AdvertisersContactsComponent implements OnChanges {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    public resultsLength = 0;
    public viewMode: 'grid' | 'list' = 'grid';
    public contacts: Contact[] = [];
    public contactsAreLoading = true;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public rowsBeingDeleted = new Set<number>();

    public columns: Columns[] = [
        {
            header: { key: 'avatar_url', label: 'photo.label' },
            cell: 'avatar_url',
            type: 'avatar',
            sortable: true,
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
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    @Input() id?: number | null;
    @Input() entityType: AdvertisingEntity = AdvertisingEntity.Advertiser;

    @Output() loadData = new EventEmitter<number>();

    /**
     * Constructor
     */
    constructor(
        private advertiserService: AdvertisersService,
        private invianConfirmation: InvianConfirmationService,
        private matDialog: MatDialog,
        private invianMessages: InvianMessagesService,
        public pageSizeService: PageSizeService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['id']?.currentValue) {
            this.getContacts();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get contacts from the API
     */
    private getContacts(): void {
        const params: QueryParams = {
            fields: ['id', 'name', 'lastname', 'email', 'phone', 'avatar_url', 'gender', 'created_at'],
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
            sort: { [this.sort.active]: this.sort.direction },
            advertisers: this.id,
        };
        this.advertiserService.getAdvertiserContacts(params).subscribe((response) => {
            this.contacts = response.data;
            this.resultsLength = response.meta.total;

            this.loadData.emit(this.resultsLength);
            this.contactsAreLoading = false;
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onPageChange(): void {
        this.getContacts();
    }

    /**
     * Sort table
     * @param value : Sort - sort value
     */
    public getSort(value: Sort): void {
        this.sort = value;
    }

    /**
     * Open a dialog to edit a contact
     * @param contact : Contact - Contact to edit
     */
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
                    typeAdv: this.entityType,
                    advertiserId: this.id,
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
    public openDialogToDelete(id: number) {
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.deleteContact(id);
                }
            });
    }

    /**
     * Calls the service to delete a contact
     * @param id : number - Id of the contact to delete
     */
    public deleteContact(id: number): void {
        this.rowsBeingDeleted.add(id);
        this.advertiserService.deleteAdvertiserContact(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.rowsBeingDeleted.delete(id);
                this.getContacts();
            },
            error: () => {
                this.rowsBeingDeleted.delete(id);
            },
        });
    }

    /**
     * Open a dialog to add a new contact
     */
    public addNewContact(): void {
        this.matDialog
            .open(ContactDialogComponent, {
                width: '95%',
                maxWidth: '600px',
                maxHeight: '90vh',
                disableClose: true,
                autoFocus: false,
                data: {
                    typeAdv: this.entityType,
                    advertiserId: this.id,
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
     * Change view to list or grid
     * @param mode : number - View mode
     */
    public toggleViewMode(mode: 'grid' | 'list'): void {
        if (this.viewMode === mode) return;
        this.viewMode = mode;
    }
}
