/* eslint-disable @typescript-eslint/no-explicit-any */
import { AsyncPipe, NgClass } from '@angular/common';
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { environment } from '@environment';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { MercadoohService } from '@modules/admin/apps/mercadooh/mercadooh.service';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'mercadooh-potential-clients',
    templateUrl: './potential-clients.component.html',
    imports: [AsyncPipe, NgClass, MatPaginatorModule, InvianTableComponent, InvianSearchOptionComponent],
})
export class PotentialClientsComponent implements OnInit, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) paginator!: MatPaginator;

    public isLoading = false;
    public resultsLength = 0;
    private search!: string;
    private pageSize?: number;
    public dataSource: any[] = [];
    public columns: Columns[] = [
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
    ];

    private serviceParams: ServiceParams = {
        route: environment.mercadoohUrl + '/viiamanager/users',
        params: {
            fields: [
                'id',
                'name',
                'lastname',
                'company_name',
                'email',
                'image_url',
                'phone',
                'address',
                'enabled',
                'is_verified',
                'created_at',
            ],
            contains: {
                fields: ['name', 'lastname'],
            },
            is_potencial: true,
        },
    };

    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    private onDestroy = new Subject<void>();

    /**
     * constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private mercadoohService: MercadoohService
    ) {
        this.pageSizeService
            .getPageSize()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((pageSize: number) => {
                this.pageSize = pageSize;
            });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    ngOnInit() {
        this.getAdvertiser();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    private getParams(): QueryParams {
        const defaultParams = {
            contains: {
                text: this.search || '',
            },
            sort: { [this.sort.active || 'id']: this.sort.direction || SortDirection.DESC },
            offset: this.paginator.pageIndex + 1,
            limit: this.paginator.pageSize === undefined ? this.pageSize : this.paginator.pageSize,
        };
        return setParams(defaultParams, this.serviceParams?.params || {});
    }

    private getAdvertiser() {
        this.isLoading = true;
        this.mercadoohService.getUsers(this.getParams()).subscribe({
            next: (response: any) => {
                this.dataSource = response.data;
                this.resultsLength = response.total;
                this.isLoading = false;
            },
            error: () => {
                this.isLoading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.search = value!;
        this.paginator.firstPage();
        this.getAdvertiser();
    }

    public setPageSize(value: number): void {
        this.pageSizeService.setPageSize(value);
        this.getAdvertiser();
    }
}
