/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute } from '@angular/router';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import {
    facesColumns,
    facesServiceParams,
    unitsColumns,
    unitsServiceParams,
} from '@modules/admin/apps/task/settings/licences/unassigned/unassigned.model';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep } from 'lodash-es';
import { Subject } from 'rxjs';

@Component({
    selector: 'task-licences-unassigned',
    templateUrl: './unassigned.component.html',
    imports: [
        NgClass,
        ReactiveFormsModule,
        MatPaginatorModule,
        MatMenuModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatRadioModule,
        MatFormFieldModule,
        MatInputModule,
        MatDatepickerModule,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
    ],
})
export class UnassignedComponent implements OnInit, OnDestroy {
    @Input() reload = new Subject<void>();
    @Input() loading = new Map<number, boolean>();

    @Output() add = new EventEmitter<any>();
    @Output() typeChange = new EventEmitter<'units' | 'faces'>();

    public search: string | null = null;
    public selectedOption: 'units' | 'faces' = 'units';
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public columns: Columns[] = cloneDeep(unitsColumns);
    public serviceParams: ServiceParams = cloneDeep(unitsServiceParams);
    public selectionOptions: ('units' | 'faces')[] = ['units', 'faces'];

    public disabledRow = (row: any): boolean => (this.selectedOption === 'units' ? !row.routes : !row.route);

    /**
     * Constructor
     */
    constructor(private activatedRoute: ActivatedRoute) {}

    ngOnInit(): void {
        this.activatedRoute.queryParamMap.subscribe((params) => {
            this.search = params.get('from');
        });

        this.reload.subscribe(() => {
            this.serviceParams = cloneDeep(this.serviceParams);
        });
    }

    ngOnDestroy(): void {
        this.reload.unsubscribe();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(search: string | null): void {
        this.search = search;
    }

    public getSort(sort: Sort): void {
        this.sort = sort;
    }

    public onTypeChange(type: 'units' | 'faces'): void {
        this.selectedOption = type;

        if (type === 'units') {
            this.columns = cloneDeep(unitsColumns);
            this.serviceParams = cloneDeep(unitsServiceParams);
        }

        if (type === 'faces') {
            this.columns = cloneDeep(facesColumns);
            this.serviceParams = cloneDeep(facesServiceParams);
        }

        this.typeChange.emit(type);
    }
}
