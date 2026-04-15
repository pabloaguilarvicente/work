import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Options, ViiaTaskSettings } from '@modules/admin/apps/task/settings/general/general.model';
import { GeneralSettingsTaskService } from '@modules/admin/apps/task/settings/general/general.service';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { SortDirection } from '@shared/models/query-params';
import { get, isArray, isBoolean, merge } from 'lodash-es';

@Component({
    selector: 'app-general-task',
    templateUrl: './general.component.html',
    imports: [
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
        MatSlideToggleModule,
        MatSelectModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
    ],
})
export class GeneralComponent {
    private settings?: ViiaTaskSettings;

    public formGroup!: FormGroup;

    public settingsGroupingTypeFilter: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [
            {
                id: 'single',
                name: 'grouping_type.single',
            },
            {
                id: 'grouped',
                name: 'grouping_type.grouped',
            },
        ],
    };

    public settingsSerieByDefaultFilter: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => `${row.name} (${row.prefix})`,
            captions: 'description',
        },
        serviceParams: {
            route: 'series',
            params: {
                paginate: false,
                sort: { name: SortDirection.ASC },
                contains: { fields: ['name', 'prefix'] },
            },
        },
    };

    public settingsCategoryFilter: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        serviceParams: {
            route: 'task/categories/workorders',
            params: {
                paginate: false,
                sort: { name: SortDirection.ASC },
                contains: { fields: ['name'] },
            },
        },
    };

    /**
     * constructor
     */
    constructor(
        private viiaTaskService: GeneralSettingsTaskService,
        private invianMessages: InvianMessagesService
    ) {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            notify_on_order_creation: new FormControl(true),
            notify_on_order_finalization: new FormControl(true),
            wo_list_default: new FormControl('single'),
            serie_by_default: new FormControl(null),
            wo_category_by_default: new FormControl(null),
            pop_integrations: new FormGroup({}),
            board_integrations: new FormGroup({}),
        });
        this.getSettings();
    }

    private setSettings(): void {
        if (this.settings?.options && isArray(this.settings?.options)) {
            this.settings.options = {} as Options;
        }

        if (isBoolean(get(this.settings, 'options.notify_on_order_creation'))) {
            this.formGroup.controls['notify_on_order_creation'].setValue(
                get(this.settings, 'options.notify_on_order_creation')
            );
        }

        if (isBoolean(get(this.settings, 'options.notify_on_order_finalization'))) {
            this.formGroup.controls['notify_on_order_finalization'].setValue(
                get(this.settings, 'options.notify_on_order_finalization')
            );
        }

        this.formGroup.controls['wo_list_default'].setValue(get(this.settings, 'options.wo_list_default', 'single'));

        this.formGroup.controls['serie_by_default'].setValue(get(this.settings, 'options.serie_by_default', null));

        this.formGroup.controls['wo_category_by_default'].setValue(
            get(this.settings, 'options.wo_category_by_default', null)
        );

        this.formGroup.enable();
        this.formGroup.markAsPristine();
    }

    private updateSetting(): void {
        this.formGroup.disable();

        if (!this.settings) {
            return;
        }

        this.settings = merge(this.settings, {
            options: {
                notify_on_order_creation: this.formGroup.controls['notify_on_order_creation'].value,
                notify_on_order_finalization: this.formGroup.controls['notify_on_order_finalization'].value,
                wo_list_default: this.formGroup.controls['wo_list_default'].value,
                serie_by_default: this.formGroup.controls['serie_by_default'].value,
                wo_category_by_default: this.formGroup.controls['wo_category_by_default'].value,
            },
        });

        const params = {
            options: this.settings.options,
        };

        this.viiaTaskService.updateSettings<ViiaTaskSettings>(this.settings.id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getSettings();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSettings(): void {
        this.viiaTaskService.getSettings<ViiaTaskSettings[]>().subscribe({
            next: (response) => {
                if (response.data?.length > 0) {
                    this.settings = response.data[0];

                    this.setSettings();
                }
            },
        });
    }

    public submit(): void {
        trimForm(this.formGroup);
        this.updateSetting();
    }
}
