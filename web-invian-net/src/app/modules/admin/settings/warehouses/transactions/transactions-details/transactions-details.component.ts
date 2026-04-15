/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { TransactionCategory } from '@modules/admin/settings/warehouses/transaction-categories/transaction-categories.model';
import { TransactionMaterialDetail } from '@modules/admin/settings/warehouses/transactions/services/materials/materials-details/materials-details.model';
import { TransactionsMaterialsDetailsService } from '@modules/admin/settings/warehouses/transactions/services/materials/materials-details/materials-details.service';
import { TransactionsMaterialsService } from '@modules/admin/settings/warehouses/transactions/services/materials/materials.service';
import { Transaction } from '@modules/admin/settings/warehouses/transactions/services/transactions.model';
import { TransactionsService } from '@modules/admin/settings/warehouses/transactions/services/transactions.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { Observable, catchError, concat, map, of } from 'rxjs';

@Component({
    selector: 'app-transactions-details',
    templateUrl: './transactions-details.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianFormSelectFieldComponent,
    ],
})
export class TransactionsDetailsComponent implements OnInit, IDeactivateComponent {
    private id?: number;
    public campaign_id?: number;
    public transactionsMaterialsDetail?: TransactionMaterialDetail;
    public transaction?: Transaction;
    public transactionFormGroup!: FormGroup;
    public materialFormControl = new FormControl<number | null>(null, [Validators.required]);
    public artFormControl = new FormControl<number | null>({ value: null, disabled: true }, [Validators.required]);
    public measureFormControl = new FormControl<number | null>({ value: null, disabled: true }, [Validators.required]);
    public totalFormControl = new FormControl<number | null>(null, [Validators.required, Validators.min(0)]);

    public loading = {
        submit: false,
        transaction: true,
        transactionsMaterialsDetail: true,
    };

    public transactionTypesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'name',
        },
        dataSource: [
            {
                key: 'in',
                name: 'inbound.label',
            },
            {
                key: 'out',
                name: 'outbound.label',
            },
        ],
    };

    public transactionCategoriesSelectorConfig: SelectorConfig<TransactionCategory | null> = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'transactions/categories',
            params: {
                fields: [],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
            },
        },
        dataSource: [],
    };

    public seriesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => row?.name + ' | ' + row?.prefix,
            captions: 'description',
        },
        serviceParams: {
            route: 'series',
            params: {
                fields: ['id', 'name', 'prefix', 'description'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
        dataSource: [],
    };

    public warehousesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'code',
        },
        serviceParams: {
            route: 'warehouses',
            params: {
                fields: [],
                contains: { fields: ['name', 'code'] },
                sort: { id: SortDirection.DESC },
            },
        },
        dataSource: [],
    };

    public userSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'user.id',
            avatar: 'avatar_url',
            labels: (row) => `${row.name} ${row.lastname}`,
            captions: 'email',
        },
        serviceParams: {
            route: 'persons',
            params: {
                fields: ['id', 'name', 'lastname', 'email', 'avatar_url', 'user.id'],
                contains: { fields: ['fullname', 'email'] },
                sort: { name: SortDirection.ASC },
            },
        },
    };

    public materialsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'materials',
            params: {
                fields: [],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
            },
        },
        dataSource: [],
    };

    public artsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => row.name + (row.media_id ? ` (${row.media_id})` : ''),
            captions: (row) => {
                let caption = '';
                if (row?.advertiser?.name) caption += row.advertiser.name;
                if (row?.advertiser?.name && row?.campaign?.name) caption += ' - ';
                if (row?.campaign?.name) caption += row.campaign.name;
                return caption;
            },
            settings: {
                image: { value: 'path' },
            },
        },
        serviceParams: {
            route: 'arts',
            params: {
                fields: ['id', 'media_id', 'name', 'path', 'advertiser.name', 'campaign.name'],
                contains: { fields: ['media_id', 'name'] },
                sort: { created_at: SortDirection.DESC },
            },
        },
    };

    public measuresSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => `${row.area} ${row.unit}²`,
            captions: (row) => `${row.aspect_ratio} | ${row.width} x ${row.height} ${row.unit}`,
        },
        serviceParams: {
            route: 'units/faces/types/measures',
            params: {
                fields: [],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
            },
        },
        dataSource: [],
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private invianMessages: InvianMessagesService,
        private transactionsService: TransactionsService,
        private transactionsMaterialsService: TransactionsMaterialsService,
        private transactionsMaterialsDetailsService: TransactionsMaterialsDetailsService,
        private invianConfirmation: InvianConfirmationService
    ) {
        this.formInit();

        this.activatedRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
            }
        });

        this.activatedRoute.queryParams.subscribe((params) => {
            if (params['campaign_id']) {
                this.campaign_id = parseInt(params['campaign_id']);
            }
        });
    }

    ngOnInit(): void {
        this.getTransactionsMaterialsDetails();
    }

    // --------------------------------------------------------------------------------------------
    // @ Private methods
    // --------------------------------------------------------------------------------------------

    private formInit(): void {
        this.transactionFormGroup = new FormGroup({
            transactions_type: new FormControl<string | null>(null, [Validators.required]),
            categories_id: new FormControl<number | null>(null, [Validators.required]),
            series_id: new FormControl<number | null>({ value: null, disabled: true }, [Validators.required]),
            warehouses_id: new FormControl<number | null>(null, [Validators.required]),
            users_id: new FormControl<number | null>(null, [Validators.nullValidator]),
            description: new FormControl<string | null>(null, [Validators.maxLength(250)]),
        });
    }

    private getTransactionsMaterialsDetails(): void {
        if (!this.id) return;

        this.loading.transactionsMaterialsDetail = true;

        this.transactionsMaterialsDetailsService.get(this.id).subscribe({
            next: (response) => {
                this.transactionsMaterialsDetail = response.data;

                if (!this.transactionsMaterialsDetail) return;

                if (this.transactionsMaterialsDetail.material) {
                    this.materialsSelectorConfig.dataSource = [this.transactionsMaterialsDetail.material];
                    this.materialFormControl.setValue(this.transactionsMaterialsDetail.material.id);
                }

                if (this.transactionsMaterialsDetail.art) {
                    this.artsSelectorConfig.dataSource = [this.transactionsMaterialsDetail.art];
                    this.artFormControl.setValue(this.transactionsMaterialsDetail.art.id);
                }

                if (this.transactionsMaterialsDetail.measure) {
                    this.measuresSelectorConfig.dataSource = [this.transactionsMaterialsDetail.measure];
                    this.measureFormControl.setValue(this.transactionsMaterialsDetail.measure.id);
                }

                this.totalFormControl.setValue(this.transactionsMaterialsDetail.total);

                this.loading.transactionsMaterialsDetail = false;

                this.getTransaction(response.data.transaction.id);
            },
            error: () => {
                this.loading.transactionsMaterialsDetail = false;
            },
        });
    }

    private getTransaction(id: number): void {
        this.loading.transaction = true;

        this.transactionsService.get(id).subscribe({
            next: (response) => {
                this.transaction = response.data;

                if (!this.transaction) return;

                if (this.transaction.category) {
                    this.transactionCategoriesSelectorConfig.dataSource = [this.transaction.category];
                }

                if (this.transaction.serie) {
                    this.seriesSelectorConfig.dataSource = [this.transaction.serie];
                }

                if (this.transaction.warehouse) {
                    this.warehousesSelectorConfig.dataSource = [this.transaction.warehouse];
                }

                this.transactionFormGroup.patchValue({
                    transactions_type: this.transaction.transactions_type,
                    categories_id: this.transaction.category.id,
                    series_id: this.transaction.serie.id,
                    warehouses_id: this.transaction.warehouse.id,
                    users_id: this.transaction.user?.users_id ?? null,
                    description: this.transaction.description,
                });

                this.loading.transaction = false;
            },
            error: () => {
                this.loading.transaction = false;
            },
        });
    }

    private updateTransaction(): Observable<any> {
        if (!this.transaction) return of(null);

        const params = this.transactionFormGroup.getRawValue();
        return this.transactionsService.update(this.transaction.id, params);
    }

    private updateTransactionMaterial(): Observable<any> {
        if (
            !this.materialFormControl.value ||
            !this.transactionsMaterialsDetail ||
            !this.transactionsMaterialsDetail.transactions_materials_id
        )
            return of(null);

        const params = {
            materials_id: this.materialFormControl.value,
        };
        return this.transactionsMaterialsService.update(
            this.transactionsMaterialsDetail.transactions_materials_id,
            params
        );
    }

    private updateTransactionMaterialDetail(): Observable<any> {
        if (!this.totalFormControl.value || !this.id) return of(null);

        const params = {
            total: this.totalFormControl.value,
        };
        return this.transactionsMaterialsDetailsService.update(this.id, params);
    }

    // --------------------------------------------------------------------------------------------
    // @ Public methods
    // --------------------------------------------------------------------------------------------

    public cancel(): void {
        this.router.navigate([
            this.campaign_id
                ? 'settings/warehouses/materials-reception/details/' + this.campaign_id
                : 'settings/warehouses/materials-reception',
        ]);
    }

    public submit(): void {
        this.loading.submit = true;

        this.transactionFormGroup.disable();
        this.materialFormControl.disable();
        this.totalFormControl.disable();

        const observables: Observable<any>[] = [];
        const errors: HttpErrorResponse[] = [];

        if (this.transactionFormGroup.dirty) {
            observables.push(
                this.updateTransaction().pipe(
                    catchError((error: HttpErrorResponse) => {
                        errors.push(error);
                        return [];
                    })
                )
            );
        }

        if (this.materialFormControl.dirty) {
            observables.push(
                this.updateTransactionMaterial().pipe(
                    catchError((error: HttpErrorResponse) => {
                        errors.push(error);
                        return [];
                    })
                )
            );
        }

        if (this.totalFormControl.dirty) {
            observables.push(
                this.updateTransactionMaterialDetail().pipe(
                    catchError((error: HttpErrorResponse) => {
                        errors.push(error);
                        return [];
                    })
                )
            );
        }

        concat(...observables).subscribe({
            complete: () => {
                if (errors.length === 0) {
                    this.invianMessages.success('updated.success');
                }

                this.transactionFormGroup.enable();
                this.transactionFormGroup.controls['series_id'].disable();
                this.materialFormControl.enable();
                this.totalFormControl.enable();
                this.transactionFormGroup.markAsPristine();
                this.materialFormControl.markAsPristine();
                this.totalFormControl.markAsPristine();

                this.loading.submit = false;
            },
        });
    }

    /**
     * Alert User Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.transactionFormGroup?.dirty) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }
}
