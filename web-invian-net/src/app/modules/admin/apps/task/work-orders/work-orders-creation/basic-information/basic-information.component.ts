import { AfterViewInit, Component, ViewEncapsulation } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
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
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { typeImage } from '@invian/components/media-files/media-files.models';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianValidators } from '@invian/validators/validators';
import { Settings } from '@modules/admin/apps/task/settings/general/general.model';
import { GeneralSettingsTaskService } from '@modules/admin/apps/task/settings/general/general.service';
import { WorkOrdersCreationService } from '@modules/admin/apps/task/work-orders/work-orders-creation/work-orders-creation.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { format } from 'date-fns';
import { get } from 'lodash-es';

@Component({
    selector: 'work-orders-basic-information',
    templateUrl: './basic-information.component.html',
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
        TranslateModule,
        InvianValidationErrorPipe,
        InvianUploadComponent,
        InvianFormSelectFieldComponent,
    ],
    encapsulation: ViewEncapsulation.None,
})
export class WOCreationBasicInformationComponent implements AfterViewInit {
    public formGroup!: FormGroup;
    private file?: File | null;
    public loading = false;
    public allowedTypes = [...typeImage];
    public minDate = new Date();
    public minTime = format(this.minDate, DateFormat.HOUR_03);

    public settingsWorkshopFilter: SelectorConfig = {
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
    };

    public settingsCategoriesFilter: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        serviceParams: {
            route: 'task/categories/workorders',
            params: {
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
    };

    /**
     * constructor
     */
    constructor(
        private formBuilder: FormBuilder,
        private workOrdersCreationService: WorkOrdersCreationService,
        private generalSettingsTaskService: GeneralSettingsTaskService
    ) {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngAfterViewInit(): void {
        this.getSettings();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getSettings(): void {
        this.generalSettingsTaskService.getSettings<Settings[]>().subscribe({
            next: (response) => {
                if (response.data?.length > 0) {
                    this.setSettings(response.data[0]);
                }
            },
        });
    }

    private setSettings(data: Settings): void {
        this.formGroup.get('series_id')?.setValue(get(data, 'options.serie_by_default', null));
        this.formGroup.get('categories_id')?.setValue(get(data, 'options.wo_category_by_default', null));
    }

    private formInit(): void {
        this.formGroup = this.formBuilder.group({
            priority: ['low', Validators.required],
            series_id: [null, Validators.required],
            categories_id: [null, Validators.required],
            start_date: [this.minDate, [Validators.required, Validators.nullValidator]],
            start_time: [this.minTime, [Validators.nullValidator, InvianValidators.minTime(this.minTime)]],
            description: [null, Validators.maxLength(250)],
            file: [null, Validators.nullValidator],
            captured_at: [null, Validators.nullValidator],
        });
    }

    private goForward(): void {
        this.workOrdersCreationService.setCompleteStepObservable('basic_information');
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onEventFileUpload(files: File[]): void {
        this.file = files[0];
        this.formGroup.controls['file'].setValue(files[0]);
    }

    public onEventFileDelete(): void {
        this.file = null;
        this.formGroup.controls['file'].setValue(null);
    }

    public submit(): void {
        if (this.file) {
            this.formGroup.controls['file'].setValue(this.file);
        }

        if (!this.formGroup.controls['start_time'].value) {
            this.formGroup.controls['start_time'].setValue('00:00');
        }

        const start_date =
            `${Dates.format(this.formGroup.controls['start_date'].value, DateFormat.DATE_01)} ` +
            `${this.formGroup.controls['start_time'].value}:00`;

        this.formGroup.controls['start_date'].setValue(new Date(start_date));

        this.workOrdersCreationService.setWorkOrderObservable(this.formGroup.getRawValue());

        this.goForward();
    }

    public onDateChange(event: Date): void {
        this.formGroup.controls['start_time'].clearValidators();

        if (event > this.minDate) {
            this.minTime = '00:00';
        } else {
            this.minTime = format(this.minDate, DateFormat.HOUR_03);
        }

        this.formGroup.controls['start_time'].addValidators(InvianValidators.minTime(this.minTime));
        this.formGroup.controls['start_time'].updateValueAndValidity();
    }
}
