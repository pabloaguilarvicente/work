/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { SettingsFormsService } from '@modules/admin/apps/nucleooh_v2/settings/general/forms/settings-forms.service';
import { SettingsInputTypeOptions } from '@modules/admin/apps/nucleooh_v2/settings/general/inputs/settings-inputs.model';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';
import { Subject } from 'rxjs';

@Component({
    selector: 'form-input-unassigned',
    templateUrl: './unassigned.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinner,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
    ],
})
export class UnassignedComponent implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();

    @Input() formId?: number;
    @Input() subject? = new Subject<void>();
    @Output() reload = new EventEmitter<void>();

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'description', label: 'description.label' },
            cell: 'description',
            type: 'text',
            sortable: true,
            hide: { label: 'description.label', visible: true },
        },
        {
            header: { key: 'type', label: 'type.label' },
            cell: 'type',
            type: 'template',
            sortable: false,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'add', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: '', visible: true },
        },
    ];
    public dictionaryTypes: any = SettingsInputTypeOptions;
    loading = false;
    resultsLength = 0;
    public serviceParams: ServiceParams = {
        route: 'nucleooh/v2/inputs',
        params: {
            fields: [],
            contains: { fields: ['name'] },
            assigned: false,
            form_id: this.formId,
            paginate: true,
        },
    };

    constructor(private formsService: SettingsFormsService) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.form_id', this.formId));
        this.subject?.subscribe(() => {
            this.serviceParams = cloneDeep(this.serviceParams);
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public onAdd(id: number): void {
        if (!this.formId) return;
        this.formsService
            .createFormInput({
                forms_id: this.formId,
                inputs_id: id,
            })
            .subscribe({
                next: () => {
                    this.reload.emit();
                },
                error: () => {
                    this.serviceParams = cloneDeep(this.serviceParams);
                },
            });
    }
}
