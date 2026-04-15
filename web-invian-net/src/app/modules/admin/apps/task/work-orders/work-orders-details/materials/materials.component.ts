/* eslint-disable @typescript-eslint/no-explicit-any */
import { AfterViewInit, Component, Input, OnDestroy } from '@angular/core';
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
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Activity, Materials } from '@modules/admin/apps/task/settings/general/general.model';
import { UsersGroupUser, UsersGroups } from '@modules/admin/apps/task/settings/general/users-groups/users-groups';
import { TaskLicence } from '@modules/admin/apps/task/settings/licences/licence.model';
import { WorkOrdersMaterialsService } from '@modules/admin/apps/task/work-orders/work-orders-details/materials/materials.service';
import { WorkOrdersDetailsService } from '@modules/admin/apps/task/work-orders/work-orders-details/work-orders-details.service';
import { CampaignsTask, RoutesTask } from '@modules/admin/apps/task/work-orders/work-orders.model';
import { MaterialCategoriesService } from '@modules/admin/settings/general/material-categories/material-categories.service';
import { MaterialsService } from '@modules/admin/settings/general/materials/materials.service';
import { TranslateModule } from '@ngx-translate/core';
import { ResponseI } from '@shared/models/response.models';
import { SimpleModel } from '@shared/models/simple.model';
import { set } from 'lodash-es';
import { Subject } from 'rxjs';

@Component({
    selector: 'work-orders-details-materials',
    templateUrl: './materials.component.html',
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
        MatSelectModule,
        MatDatepickerModule,
        TranslateModule,
        InvianTableComponent,
    ],
})
export class WODetailsMaterialsComponent implements AfterViewInit, OnDestroy {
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
            header: { key: 'quantity', label: 'cost.label' },
            cell: 'cost',
            type: 'text',
            sortable: false,
            hide: { label: 'cost.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
            settings: {
                disable: (row) => !this.isEditable || row.loading,
                tooltip: () => {
                    return !this.isEditable ? 'work_orders.can_not_edit' : 'delete.label';
                },
            },
        },
    ];

    public formGroup?: FormGroup;
    public materialCategories: SimpleModel[] = [];
    public materials: Materials[] = [];
    public materialsSelected: Materials[] = [];
    public loadingMaterial = false;

    private workOrder?: any;
    private activities: Activity[] = [];
    private users: UsersGroupUser[] = [];
    private usersGroups: UsersGroups[] = [];
    private units: TaskLicence[] = [];
    private routes: RoutesTask[] = [];
    private campaigns: CampaignsTask[] = [];

    @Input() workOrderId?: number;
    @Input() isEditable = false;

    private onDestroy = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private formBuilder: FormBuilder,
        private materialCategoriesService: MaterialCategoriesService,
        private materialsService: MaterialsService,
        public workOrdersDetailsService: WorkOrdersDetailsService,
        public workOrdersMaterialsService: WorkOrdersMaterialsService
    ) {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngAfterViewInit(): void {
        this.getMaterialCategories();
        this.workOrdersMaterials();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private workOrdersMaterials(): void {
        this.workOrdersMaterialsService
            .getWorkOrdersMaterials({
                work_orders: this.workOrderId,
                paginate: false,
                type_licences: 'all',
            })
            .subscribe({
                next: (response) => {
                    this.materialsSelected = response.data;
                },
            });
    }

    private formInit(): void {
        this.formGroup = this.formBuilder.group({
            category: [{ value: null, disabled: false }, Validators.required],
            material: [{ value: null, disabled: true }, Validators.required],
            count: [{ value: 0, disabled: true }, [Validators.required, Validators.min(1)]],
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

    private deleteMaterial(row: any): void {
        row.loading = true;
        this.workOrdersMaterialsService.deleteWorOrdersMaterial(row.id).subscribe({
            next: (response) => {
                this.materialsSelected = this.materialsSelected.filter((item) => item.id !== row.id);
                this.invianMessages.success(response.message);
            },
            error: () => {
                row.loading = false;
            },
        });
    }

    private complete(): void {
        this.formGroup?.disable();
        this.workOrder = set(this.workOrder, 'tasks_activities', this.activities);

        if (this.users.length > 0) {
            this.workOrder['groups_users'] = this.users;
        }

        if (this.usersGroups.length > 0) {
            const usersGroupsId: number[] = [];
            this.usersGroups.forEach((item: any) => {
                usersGroupsId.push(item.id);
            });
            this.workOrder['groups'] = usersGroupsId;
        }

        if (this.units.length > 0) {
            const unitsId: number[] = [];
            this.units.forEach((item: any) => {
                unitsId.push(item.id);
            });
            this.workOrder['licences'] = unitsId;
        }

        if (this.routes.length > 0) {
            const routesId: number[] = [];
            this.routes.forEach((item) => {
                routesId.push(item.id);
            });
            this.workOrder['routes'] = routesId;
            this.workOrder['type'] = 'unit';
        }

        if (this.campaigns.length > 0) {
            const campaignsId: number[] = [];
            this.campaigns.forEach((item) => {
                campaignsId.push(item.id);
            });
            this.workOrder['campaigns'] = campaignsId;
            this.workOrder['type'] = 'face';
        }

        this.workOrder['materials'] = this.materialsSelected;
    }

    private goForward(): void {
        this.workOrdersDetailsService.setCompleteStepObservable('materials');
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
            work_orders_id: this.workOrderId,
            materials_id: this.formGroup?.controls['material'].value.id,
            count: this.formGroup?.controls['count'].value,
            optional: false,
        };
        this.workOrdersMaterialsService.addWorOrdersMaterial(material).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.workOrdersMaterials();
                this.formGroup?.reset();
                this.formGroup?.markAsPristine();
                this.formGroup?.markAsUntouched();
            },
        });
    }
}
