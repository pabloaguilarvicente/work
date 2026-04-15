import { Component, Inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ArtDates } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.model';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { TransactionMaterialDetail } from '@modules/admin/settings/warehouses/transactions/services/materials/materials-details/materials-details.model';
import { TransactionsService } from '@modules/admin/settings/warehouses/transactions/services/transactions.service';
import { TranslateModule } from '@ngx-translate/core';
import { Person } from '@shared/models/person.model';
import { SortDirection, TimestampsBy } from '@shared/models/query-params';
import { PersonService } from '@shared/services/person.service';

interface TransactionDialogData {
    campaign: Campaign;
    art: ArtDates;
    transactions: (TransactionMaterialDetail & TimestampsBy)[];
}

@Component({
    selector: 'app-transactions-dialog',
    templateUrl: './transactions-dialog.component.html',
    imports: [
        MatDialogModule,
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianTableComponent,
    ],
})
export class TransactionsDialogComponent {
    public columns: Columns[] = [
        {
            header: { key: 'transaction.code', label: 'code.label' },
            cell: 'transaction.code',
            type: 'text',
            sortable: true,
            hide: { label: 'code.label', visible: true },
        },
        {
            header: { key: 'transaction.transactions_type', label: 'type.label' },
            cell: 'transaction.transactions_type',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'transaction.category.name', label: 'transaction_category.label' },
            cell: 'transaction.category.name',
            type: 'text',
            sortable: true,
            hide: { label: 'transaction_category.label', visible: true },
        },
        {
            header: { key: 'transaction.description', label: 'description.label' },
            cell: 'transaction.description',
            type: 'text',
            sortable: true,
            hide: { label: 'description.label', visible: true },
        },
        {
            header: { key: 'warehouse.id', label: 'warehouse.label' },
            cell: 'warehouse.id',
            type: 'template',
            sortable: true,
            hide: { label: 'warehouse.label', visible: true },
        },
        {
            header: { key: 'measure.id', label: 'measure.label' },
            cell: 'measure.id',
            type: 'template',
            sortable: true,
            hide: { label: 'measure.label', visible: true },
        },
        {
            header: { key: 'total', label: 'total.label' },
            cell: 'total',
            type: 'text',
            sortable: true,
            hide: { label: 'total.label', visible: true },
        },
        {
            header: { key: 'transaction.user', label: 'user.label' },
            cell: 'transaction.user',
            type: 'avatar',
            sortable: true,
            hide: { label: 'user.label', visible: true },
            settings: {
                tooltip: (row) => {
                    if (row.transaction.user) {
                        return row.transaction.user.name + ' ' + row.transaction.user.lastname;
                    }
                    return null;
                },
                avatar: (row) => {
                    if (row.transaction.user) {
                        return {
                            id: row.transaction.user.id,
                            name: row.transaction.user.name,
                            lastname: row.transaction.user.lastname,
                            avatar_url:
                                row.transaction.user.avatar_url === 'invian-sources/images/profile.png'
                                    ? undefined
                                    : (row.transaction.user.avatar_url ?? undefined),
                        };
                    }
                    return null;
                },
            },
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
            cell: 'options',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    public createdBy = new Map<number, Person>();
    public loading = new Set<number>();

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        @Inject(MAT_DIALOG_DATA) public data: TransactionDialogData,
        private dialogRef: MatDialogRef<TransactionsDialogComponent>,
        private personService: PersonService,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private transactionsService: TransactionsService
    ) {
        this.getPersons();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getPersons(): void {
        const userIds = new Set<number>(this.data.transactions.map((transaction) => transaction.created_by));

        userIds.forEach((id) => {
            if (this.createdBy.has(id)) {
                userIds.delete(id);
            }
        });

        if (userIds.size === 0) return;

        const params = {
            fields: ['id', 'name', 'lastname', 'avatar_url', 'user.id'],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
            users: Array.from(userIds),
        };

        this.personService.getPersons(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    response.data.forEach((person) => {
                        this.createdBy.set(person.user.id, person);
                    });
                }
            },
        });
    }

    private onDeleteRow(id: number): void {
        this.transactionsService.delete(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.data.transactions = this.data.transactions.filter((t) => t.id !== id);
                this.loading.delete(id);
                this.dialogRef.close('deleted');
            },
            error: () => {
                this.loading.delete(id);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public goToDetails(data: TransactionMaterialDetail): void {
        this.dialogRef.close();
        this.router.navigate(['/settings/warehouses/transactions/details/' + data.id], {
            queryParams: {
                campaign_id: this.data.campaign.id,
            },
        });
    }

    public openDialogToDelete(data: TransactionMaterialDetail): void {
        this.loading.add(data.id);

        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.onDeleteRow(data.id);
                } else {
                    this.loading.delete(data.id);
                }
            });
    }
}
