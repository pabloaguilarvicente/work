/* eslint-disable @typescript-eslint/no-explicit-any */
import { AsyncPipe } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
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
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { Materials } from '@modules/admin/apps/task/settings/general/general.model';
import { TasksActivity } from '@modules/admin/apps/task/settings/general/task/task-details/activities/activities.model';
import { UsersGroupUser, UsersGroups } from '@modules/admin/apps/task/settings/general/users-groups/users-groups';
import { TaskLicence } from '@modules/admin/apps/task/settings/licences/licence.model';
import { WorkOrdersCreationService } from '@modules/admin/apps/task/work-orders/work-orders-creation/work-orders-creation.service';
import { CampaignsTask, RoutesTask } from '@modules/admin/apps/task/work-orders/work-orders.model';
import { MaterialCategoriesService } from '@modules/admin/settings/general/material-categories/material-categories.service';
import { MaterialsService } from '@modules/admin/settings/general/materials/materials.service';
import { TranslateModule } from '@ngx-translate/core';
import { ResponseI } from '@shared/models/response.models';
import { SimpleModel } from '@shared/models/simple.model';
import { cloneDeep, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'work-orders-materials',
    templateUrl: './materials.component.html',
    imports: [
        AsyncPipe,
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
        MatSelectModule,
        MatDatepickerModule,
        TranslateModule,
        InvianTableComponent,
    ],
})
export class WOCreationMaterialsComponent implements OnInit, OnDestroy {
    public columns: Columns[] = [
        {
            header: { key: 'category', label: 'category.label' },
            cell: 'category.name',
            type: 'text',
            sortable: false,
            hide: { label: 'category.label', visible: true },
        },
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: false,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'description', label: 'description.label' },
            cell: 'description',
            type: 'text',
            sortable: false,
            hide: { label: 'description.label', visible: true },
        },
        {
            header: { key: 'quantity', label: 'value.label' },
            cell: 'count',
            type: 'text',
            sortable: false,
            hide: { label: 'value.label', visible: true },
        },
        {
            header: { key: 'option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
            settings: {
                delete_modal: false,
            },
        },
    ];

    public formGroup?: FormGroup;
    public materialCategories: SimpleModel[] = [];
    public materials: Materials[] = [];
    public materialsSelected: Materials[] = [];
    public loadingMaterial = false;

    private workOrder?: any;
    private activities: TasksActivity[] = [];
    private tasks: any[] = [];
    private users: UsersGroupUser[] = [];
    private usersGroups: UsersGroups[] = [];
    private units: TaskLicence[] = [];
    private routes: RoutesTask[] = [];
    private campaigns: CampaignsTask[] = [];

    private onDestroy = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private formBuilder: FormBuilder,
        private router: Router,
        private materialCategoriesService: MaterialCategoriesService,
        private materialsService: MaterialsService,
        public workOrdersCreationService: WorkOrdersCreationService
    ) {
        this.formInit();

        this.getWorkOrderObservable();
        this.getActivitiesObservable();
        this.getTasksObservable();
        this.getUsersObservable();
        this.getUsersGroupsObservable();
        this.getUnitsObservable();
        this.getRoutesObservable();
        this.getCampaignsObservable();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getMaterialCategories();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = this.formBuilder.group({
            category: [{ value: null, disabled: false }, Validators.required],
            material: [{ value: null, disabled: true }, Validators.required],
            count: [{ value: 0, disabled: true }, [Validators.required, Validators.min(1)]],
        });
    }

    private getWorkOrderObservable(): void {
        this.workOrdersCreationService
            .getWorkOrderObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.workOrder = data;
            });
    }

    private getActivitiesObservable(): void {
        this.workOrdersCreationService
            .getActivitiesObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.activities = data.filter((element) => element['selected'] === true);
            });
    }

    private getTasksObservable(): void {
        this.workOrdersCreationService
            .getTasksObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.tasks = data.filter((element) => element['selected'] === true);
            });
    }

    private getUsersObservable(): void {
        this.workOrdersCreationService
            .getUsersObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.users = data.filter((element) => element['selected'] === true);
            });
    }

    private getUsersGroupsObservable(): void {
        this.workOrdersCreationService
            .getUsersGroupsObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.usersGroups = data.filter((element) => element['selected'] === true);
            });
    }

    private getUnitsObservable(): void {
        this.workOrdersCreationService
            .getUnitsObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.units = data.filter((element) => element['selected'] === true);
            });
    }

    private getRoutesObservable(): void {
        this.workOrdersCreationService
            .getRoutesObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.routes = data.filter((element) => element['selected'] === true);
            });
    }

    private getCampaignsObservable(): void {
        this.workOrdersCreationService
            .getCampaignsObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.campaigns = data.filter((element) => element['selected'] === true);
            });
    }

    private getMaterialCategories(): void {
        const params = {
            paginate: false,
        };
        this.materialCategoriesService.getAll(params).subscribe({
            next: (response: ResponseI) => {
                this.materialCategories = response.data;
            },
        });
    }

    private addWorkOrder(newWorkOder: any): void {
        this.workOrdersCreationService.addWorkOrder(newWorkOder).subscribe({
            next: () => {
                this.workOrdersCreationService.loading = false;
                this.router.navigate(['apps/task/work-orders']);
            },
            error: () => {
                this.formGroup?.enable();
                this.workOrdersCreationService.loading = false;
            },
        });
    }

    private uploadWorkOrder(newWorkOder: any): void {
        this.workOrder['image_url'] = true;
        this.workOrder['image_extension'] = this.workOrder.file.name.split('.').pop();

        const formData = new FormData();

        formData.append('file', this.workOrder.file);
        formData.append('captured_at', Dates.format(new Date(), DateFormat.DATETIME_01));

        this.workOrdersCreationService.uploadWorkOrder(formData).subscribe({
            next: (response) => {
                this.workOrdersCreationService.loading = false;
                set(newWorkOder, 'image_url', response.data.path);
                set(newWorkOder, 'captured_at', null);
                this.addWorkOrder(newWorkOder);
            },
            error: () => {
                this.formGroup?.enable();
                this.workOrdersCreationService.loading = false;
            },
        });
    }

    private getMaterials(id: number): void {
        const params = {
            categories: id,
            paginate: false,
        };
        this.materialsService.getAll(params).subscribe({
            next: (response: ResponseI) => {
                this.materials = response.data;
                this.materials.forEach((data) => {
                    const materialsSelected = this.materialsSelected.find((item) => item.id === data.id);
                    if (materialsSelected) data.selected = true;
                });
                this.formGroup?.controls['material'].enable();
                this.loadingMaterial = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public selectCategory(id: number): void {
        this.loadingMaterial = true;
        this.formGroup?.controls['material'].disable();
        this.formGroup?.controls['count'].disable();
        this.materials = [];
        this.formGroup?.controls['material'].reset();
        this.formGroup?.controls['count'].setValue(0);
        this.getMaterials(id);
    }

    public selectMaterial(): void {
        this.formGroup?.controls['count'].setValue(0);
        this.formGroup?.controls['count'].enable();
    }

    public addMaterial(): void {
        const material = {
            ...this.formGroup?.controls['material'].value,
            count: this.formGroup?.controls['count'].value,
        };
        this.materialsSelected = this.materialsSelected.concat(material);

        this.formGroup?.reset();
    }

    public deleteMaterial(data: number): void {
        this.materialsSelected = this.materialsSelected.filter((item) => item.id !== data);
    }

    public complete(): void {
        this.formGroup?.disable();
        const newWorkOder = cloneDeep(this.workOrder);

        set(newWorkOder, 'series_id', this.workOrder.series_id);
        set(newWorkOder, 'categories_id', this.workOrder.categories_id);
        set(newWorkOder, 'start_date', Dates.format(this.workOrder.start_date, DateFormat.DATETIME_01));

        if (this.activities.length > 0) {
            set(newWorkOder, 'tasks_activities', this.activities);
        }

        if (this.tasks.length > 0) {
            const activities = this.tasks.reduce((result, task) => {
                result.push(...task.activities);
                return result;
            }, []);
            set(newWorkOder, 'tasks_activities', activities);
        }

        if (this.users.length > 0) {
            const users = this.users.map((obj: any) => ({
                id: obj.id,
                manager: obj.manager ?? false,
            }));
            set(newWorkOder, 'groups_users', users);
        }

        if (this.usersGroups.length > 0) {
            const usersGroupsId: number[] = [];
            this.usersGroups.forEach((item: any) => {
                usersGroupsId.push(item.id);
            });
            set(newWorkOder, 'groups', usersGroupsId);
        }

        if (this.units.length > 0) {
            const unitsId: number[] = [];
            this.units.forEach((item: any) => {
                unitsId.push(item.id);
            });
            set(newWorkOder, 'licences', unitsId);
        }

        if (this.routes.length > 0) {
            const routesId: number[] = [];
            this.routes.forEach((item) => {
                routesId.push(item.id);
            });
            set(newWorkOder, 'routes', routesId);
            set(newWorkOder, 'type', 'unit');
        }

        if (this.campaigns.length > 0) {
            const campaignsId: number[] = [];
            this.campaigns.forEach((item) => {
                campaignsId.push(item.id);
            });
            set(newWorkOder, 'campaigns', campaignsId);
            set(newWorkOder, 'type', 'face');
        }

        if (this.materialsSelected.length > 0) {
            const materials = this.materialsSelected.map((item) => ({
                id: item.id,
                count: item.count,
            }));
            set(newWorkOder, 'materials', materials);
        }

        this.workOrdersCreationService.loading = true;

        if (!this.workOrder.file) {
            this.addWorkOrder(newWorkOder);
        } else {
            this.uploadWorkOrder(newWorkOder);
        }
    }
}
