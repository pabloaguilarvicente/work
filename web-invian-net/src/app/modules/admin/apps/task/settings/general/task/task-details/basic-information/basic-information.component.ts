import { Component, EventEmitter, OnDestroy, Output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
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
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Tasks } from '@modules/admin/apps/task/settings/general/general.model';
import { TaskService } from '@modules/admin/apps/task/settings/general/task/task.service';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { SortDirection } from '@shared/models/query-params';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'vta-tasks-basic-information',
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
        MatSlideToggleModule,
        MatSelectModule,
        TranslateModule,
        InvianValidationErrorPipe,
        InvianFormSelectFieldComponent,
    ],
})
export class BasicInformationComponent implements OnDestroy {
    @Output() completed = new EventEmitter<boolean[]>();
    private taskId?: number;
    public basicInformation!: FormGroup;
    private taskSelected?: Tasks;
    public isLoading? = false;
    private onDestroy = new Subject<void>();

    public taskCategoriesFilter: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'task/categories/tasks',
            params: {
                fields: [],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
            },
        },
        dataSource: [],
    };

    constructor(
        private invianMessages: InvianMessagesService,
        private tasksService: TaskService
    ) {
        this.formInit();

        this.tasksService
            .getTaskId()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((id) => {
                this.taskId = id;

                if (this.taskId) {
                    this.getTask();
                }
            });
    }

    /**
     * On destroy
     */
    ngOnDestroy(): void {
        // Unsubscribe from all subscriptions
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.basicInformation = new FormGroup({
            name: new FormControl<string>('', [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
            categories_id: new FormControl('', [Validators.required]),
            description: new FormControl<string>('', [Validators.maxLength(250)]),
            favorite: new FormControl<boolean>(false),
        });
    }

    private setForm(): void {
        this.basicInformation.patchValue({
            name: this.taskSelected?.name,
            categories_id: this.taskSelected?.category?.id,
            description: this.taskSelected?.description,
            favorite: this.taskSelected?.favorite,
        });

        if (this.taskSelected?.category) {
            this.taskCategoriesFilter.dataSource = [this.taskSelected.category];
        }

        this.basicInformation.enable();
        this.basicInformation.markAllAsTouched();
        this.basicInformation.markAsPristine();
    }

    private saveTask(): void {
        if (!this.taskId || !this.taskSelected?.id) {
            return;
        }
        this.basicInformation.disable();
        const params = this.basicInformation.getRawValue();
        this.tasksService.editTask(this.taskSelected.id, params).subscribe({
            next: (response) => {
                this.taskSelected = response.data;
                this.tasksService.setTaskName(response.data.name);
                this.basicInformation.enable();
                this.invianMessages.success(response.message);
                this.basicInformation.markAsPristine();
                this.goForward();
            },
        });
    }

    private addTask(): void {
        this.basicInformation.disable();
        const params = this.basicInformation.getRawValue();
        this.tasksService.addTask(params).subscribe({
            next: (response) => {
                this.taskSelected = response.data;
                this.taskId = response.data.id;
                this.tasksService.setTaskId(this.taskId!);
                this.tasksService.setTaskName(response.data.name);
                this.invianMessages.success(response.message);
                this.basicInformation.enable();
                this.goForward();
            },
        });
    }

    private goForward(): void {
        this.completed.emit([true, true]);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getTask(): void {
        if (!this.taskId) return;

        this.isLoading = true;

        this.tasksService.getTask(this.taskId).subscribe({
            next: (response) => {
                this.taskSelected = response.data;

                if (this.taskSelected) {
                    this.setForm();
                    this.tasksService.setTaskName(this.taskSelected.name ?? '');
                }

                this.basicInformation.enable();
                this.isLoading = false;
            },
            error: () => {
                this.isLoading = false;
            },
        });
    }

    public submit(): void {
        trimForm(this.basicInformation);

        if (this.taskId) {
            this.saveTask();
        } else {
            this.addTask();
        }
    }
}
