import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import {
    SettingFormFlow,
    SettingsForm,
    SettingsFormFlowCreate,
} from '@modules/admin/apps/nucleooh_v2/settings/general/forms/settings-forms.model';
import { SettingsFormsService } from '@modules/admin/apps/nucleooh_v2/settings/general/forms/settings-forms.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'nucleooh-settings-forms',
    templateUrl: './forms.component.html',
    imports: [
        RouterLink,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianTableComponent,
        InvianFormSelectFieldComponent,
    ],
})
export class FormsComponent implements OnChanges {
    public columns: Columns[] = [
        {
            header: { key: 'form.name', label: 'name.label' },
            cell: 'form.name',
            type: 'template',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'form.description', label: 'description.label' },
            cell: 'form.description',
            type: 'text',
            sortable: true,
            hide: { label: 'description.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];
    public dataSource: SettingFormFlow[] = [];
    public flowFormControl = new FormControl<number | null>(null);
    public flowsConfig: SelectorConfig<SettingsForm> = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            disable: (row) => this.dataSource.some((item) => item.form.id === row?.id),
        },
        serviceParams: {
            route: 'nucleooh/v2/forms',
            params: {
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
            },
        },
    };
    public loading = false;
    public loadingFlows = new Set();
    public resultsLength = 0;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    @Input() public id?: number;

    @Output() public loadData = new EventEmitter<number>();

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private settingsFormsService: SettingsFormsService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['id']?.currentValue) {
            this.getSettingForms();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getSettingForms(): void {
        if (!this.id) return;

        this.loading = true;

        const params = {
            flows: this.id,
            sort: { position: SortDirection.ASC },
            paginate: false,
        };
        this.settingsFormsService.getFormFlows(params).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.loading = false;
                this.loadData.emit(response.data.length);
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public addFlow(): void {
        if (!this.id || !this.flowFormControl.value) return;

        this.loading = true;
        this.flowFormControl.disable();

        const params: SettingsFormFlowCreate = {
            flows_id: this.id,
            forms_id: this.flowFormControl.value,
        };

        this.settingsFormsService.createFormFlow(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.flowFormControl.setValue(null);
                this.flowFormControl.enable();
                this.loading = false;
                this.getSettingForms();
            },
            error: () => {
                this.flowFormControl.enable();
                this.loading = false;
            },
        });
    }

    public getSort(sort: Sort): void {
        this.sort = sort;
        this.getSettingForms();
    }

    public deleteItem(id: number): void {
        this.loadingFlows.add(id);
        this.settingsFormsService.deleteFormFlow(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.loadingFlows.delete(id);
                this.getSettingForms();
            },
            error: () => {
                this.loadingFlows.delete(id);
            },
        });
    }
}
