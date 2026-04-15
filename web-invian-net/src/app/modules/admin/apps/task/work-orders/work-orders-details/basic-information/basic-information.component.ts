import { Component, Input, OnDestroy, OnInit, ViewEncapsulation } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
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
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { WorkOrders } from '@modules/admin/apps/task/work-order-results/work-order-map.model';
import { WorkOrdersDetailsService } from '@modules/admin/apps/task/work-orders/work-orders-details/work-orders-details.service';
import { WorkOrdersService } from '@modules/admin/apps/task/work-orders/work-orders.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'work-orders-details-basic-information',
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
export class WODetailsBasicInformationComponent implements OnInit, OnDestroy {
    private workOrder?: WorkOrders;
    private onDestroy = new Subject<void>();

    public formGroup?: FormGroup;
    public isLoading = true;
    public allowedTypes = [...typeImage];
    public editable = true;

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
        dataSource: [],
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
                paginate: false,
                sort: { name: SortDirection.ASC },
                contains: { fields: ['name'] },
            },
        },
        dataSource: [],
    };

    @Input() set isEditable(data: boolean) {
        if (data === true) {
            this.formGroup?.controls['start_date'].enable();
            this.formGroup?.controls['start_time'].enable();
            this.formGroup?.controls['description'].enable();
            this.editable = data;
        } else {
            this.formGroup?.controls['description'].enable();
            this.editable = true;
        }
    }

    /**
     * Constructor
     */
    constructor(
        private formBuilder: FormBuilder,
        private invianMessages: InvianMessagesService,
        private workOrdersDetailsService: WorkOrdersDetailsService,
        private workOrdersService: WorkOrdersService
    ) {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getWorkOrder();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private Hooks methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = this.formBuilder.group({
            priority: new FormControl({ value: null, disabled: true }, [Validators.required]),
            series_id: new FormControl({ value: null, disabled: true }, [Validators.required]),
            categories_id: new FormControl({ value: null, disabled: true }, [Validators.required]),
            start_date: new FormControl({ value: null, disabled: true }, [Validators.nullValidator]),
            start_time: new FormControl({ value: null, disabled: true }, [Validators.nullValidator]),
            description: new FormControl({ value: null, disabled: true }, [Validators.maxLength(250)]),
            image_url: new FormControl({ value: null, disabled: true }),
        });
    }

    private getWorkOrder(): void {
        this.workOrdersDetailsService
            .getWorkOrderObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.workOrder = data;
                this.setForm();
            });
    }

    private setForm(): void {
        this.formGroup?.setValue({
            priority: this.workOrder?.priority,
            series_id: this.workOrder?.serie?.id,
            categories_id: this.workOrder?.category?.id,
            start_date: new Date(this.workOrder!.start_date!),
            start_time: this.workOrder?.start_time,
            description: this.workOrder?.description,
            image_url: BaseUrl.format(this.workOrder!.image_url!),
        });

        if (this.workOrder?.status === 'finalized') {
            this.formGroup?.disable();
            this.formGroup?.controls['description'].enable();
        }

        if (this.workOrder?.serie) {
            this.settingsWorkshopFilter.dataSource = [this.workOrder.serie];
        }

        if (this.workOrder?.category) {
            this.settingsCategoriesFilter.dataSource = [this.workOrder.category];
        }

        this.isLoading = false;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public Hooks methods
    // -----------------------------------------------------------------------------------------------------

    public goForward(): void {
        this.workOrdersDetailsService.setCompleteStepObservable('basic_information');
    }

    public submit(): void {
        if (!this.workOrder || !this.workOrder.id) return;

        this.isLoading = true;
        const formGroupValues = this.formGroup?.getRawValue();

        const params = {
            description: formGroupValues.description,
        };

        this.workOrdersService.editWorkOrder(params, this.workOrder.id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.isLoading = false;
            },
            error: () => {
                this.isLoading = false;
            },
        });
    }
}
