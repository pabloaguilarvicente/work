/* eslint-disable @typescript-eslint/no-empty-function */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { AfterViewInit, Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { CitiesService } from '@modules/admin/settings/general/cities/cities.service';
import { Routes } from '@modules/admin/settings/general/routes/routes.model';
import { UnitType } from '@modules/admin/settings/inventory/unit-types/unit-types.model';
import { UnitTypesService } from '@modules/admin/settings/inventory/unit-types/unit-types.service';
import { ClientCategory } from '@modules/admin/settings/users/categories/categories.model';
import { CategoriesService } from '@modules/admin/settings/users/categories/categories.service';
import {
    ElementTypes,
    NotificationTypes,
    notificationTypes,
} from '@modules/pages/organization/notifications/notifications.models';
import { OrganizationComponent } from '@modules/pages/organization/organization.component';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ClientSettings } from '@shared/models/client-settings.models';
import { IncidenceNotification } from '@shared/models/incidence-notification.models';
import { IncidencesTypes, IncidenceType, incidenceTypes } from '@shared/models/incidence-types.models';
import { SortDirection } from '@shared/models/query-params';
import { ClientsService } from '@shared/services/clients.service';
import { IncidenceNotificationsService } from '@shared/services/incidence-notifications.service';
import { RoutesService } from '@shared/services/routes.service';
import { map, Observable } from 'rxjs';

@Component({
    selector: 'notifications',
    templateUrl: './notifications.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatCheckboxModule,
        MatSelectModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianNumbersPipe,
    ],
})
export class NotificationsComponent implements OnInit, AfterViewInit, IDeactivateComponent {
    private settings?: ClientSettings;
    private incidenceNotifications: IncidenceNotification[] = [];

    public incidenceTypesList: IncidenceType[] = [];
    public notificationTypesList: NotificationTypes[] = [];
    public elementTypes: string[] = [];
    public categories: ClientCategory[] = [];
    public unitTypes: UnitType[] = [];
    public cities: City[] = [];
    public routes: Routes[] = [];
    public formGroup!: FormGroup;
    public pageView: 'reader' | 'editor' = 'reader';

    public usersCategoriesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
    };

    public scheduleSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row) => {
                switch (row?.type) {
                    case 'single':
                        return this.translateService.instant('simple.label');
                    case 'range':
                        return this.translateService.instant('range.label');
                }
            },
            disable: (row) => row?.type !== 'range',
            tooltip: (row) => (row?.type != 'range' ? this.translateService.instant('schedule.only_range_type') : null),
        },
        serviceParams: {
            route: 'schedules',
            params: {
                sort: { name: SortDirection.ASC },
                fields: ['id', 'type', 'name'],
                contains: { fields: ['name'] },
            },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private clientsService: ClientsService,
        private categoriesService: CategoriesService,
        private unitTypesService: UnitTypesService,
        private citiesService: CitiesService,
        private routesService: RoutesService,
        private incidenceNotificationsService: IncidenceNotificationsService,
        private organizationComponent: OrganizationComponent,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private translateService: TranslateService
    ) {
        this.formInit();
    }

    ngOnInit(): void {
        this.getIncidenceTypes();
        this.getNotificationTypes();
        this.getElementTypes();
        this.getUnitTypes();
        this.getCities();
        this.getRoutes();
        this.getCategories();
    }

    ngAfterViewInit(): void {
        this.getClientSettings();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            incidences_notification: new FormGroup({}),
            status_categories_to_notify: new FormControl<number | null>(null),
            status_schedule_to_notify: new FormControl<number | null>(null),
            incidences_notification_type: new FormControl<number | null>(null, [Validators.required]),
            types_element: new FormGroup({}),
            types_units: new FormGroup({}),
            cities: new FormGroup({}),
            routes: new FormGroup({}),
        });

        this.formGroup.disable();
    }

    private getIncidenceTypes(): void {
        this.incidenceTypesList = incidenceTypes;
        this.incidenceTypesList.forEach((each) => {
            (this.formGroup.get('incidences_notification') as FormGroup).addControl(
                each.id.toString(),
                new FormControl<boolean>({ value: false, disabled: this.formGroup.disabled })
            );
        });
    }

    private getNotificationTypes(): void {
        this.notificationTypesList = notificationTypes;
    }

    private getElementTypes(): void {
        this.elementTypes = Object.values(ElementTypes);
        this.elementTypes.forEach((each) => {
            (this.formGroup.get('types_element') as FormGroup).addControl(
                each,
                new FormControl<number | null>({ value: null, disabled: this.formGroup.disabled })
            );
        });
    }

    private getUnitTypes(): void {
        const params = {
            sort: { ['name']: SortDirection.ASC },
        };
        this.unitTypesService.getAll(params).subscribe({
            next: (response) => {
                this.unitTypes = response.data;
                this.unitTypes.forEach((each) => {
                    (this.formGroup.get('types_units') as FormGroup).addControl(
                        each.id!.toString(),
                        new FormControl<number | null>({ value: null, disabled: this.formGroup.disabled })
                    );
                });
            },
            error: () => {
                this.unitTypes = [];
            },
        });
    }

    private getCities(): void {
        this.citiesService.getAll().subscribe({
            next: (response) => {
                this.cities = response.data;
                this.cities.forEach((each) => {
                    (this.formGroup.get('cities') as FormGroup).addControl(
                        each?.id!.toString(),
                        new FormControl<number | null>({ value: null, disabled: this.formGroup.disabled })
                    );
                });
            },
            error: () => {
                this.cities = [];
            },
        });
    }

    private getRoutes(): void {
        this.routesService.getRoutesI<Routes[]>().subscribe({
            next: (response) => {
                this.routes = response.data;
                this.routes.forEach((each) => {
                    (this.formGroup.get('routes') as FormGroup).addControl(
                        each?.id!.toString(),
                        new FormControl<number | null>({ value: null, disabled: this.formGroup.disabled })
                    );
                });
            },
            error: () => {
                this.routes = [];
            },
        });
    }

    private getCategories(): void {
        this.categoriesService.getAll().subscribe({
            next: (response) => {
                this.categories = response.data;
            },
            error: () => {
                this.categories = [];
            },
        });
    }

    private setClientSettings(data: ClientSettings): void {
        if (data.incidences_notification_type) {
            this.formControls['incidences_notification_type'].setValue(data.incidences_notification_type);
        }

        if (data.status_categories_to_notify && data.status_categories_to_notify.length > 0) {
            this.formControls['status_categories_to_notify'].setValue(data.status_categories_to_notify[0]);
        }

        if (data.status_schedule_to_notify) {
            this.formControls['status_schedule_to_notify'].setValue(data.status_schedule_to_notify);
        }

        if (data.incidences_notification) {
            for (const key in data.incidences_notification) {
                (this.formGroup.get('incidences_notification') as FormGroup)
                    .get(key)!
                    .setValue(data.incidences_notification[key as IncidencesTypes] as boolean);
            }
        }

        this.getIncidenceNotifications();
    }

    private getIncidenceNotifications(): void {
        this.incidenceNotificationsService.getIncidenceNotifications<IncidenceNotification[]>().subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.incidenceNotifications = response.data;
                    this.setIncidenceNotifications(response.data);
                }
            },
            error: () => {
                this.incidenceNotifications = [];
            },
        });
    }

    private setIncidenceNotifications(data: IncidenceNotification[]): void {
        let incidence;
        switch (this.formControls['incidences_notification_type'].value) {
            case 'types_elements':
                incidence = data[0];

                (this.formGroup.get('types_element') as FormGroup)
                    .get(ElementTypes.digital)!
                    .setValue(incidence.digital[0]);

                (this.formGroup.get('types_element') as FormGroup)
                    .get(ElementTypes.static)!
                    .setValue(incidence.static[0]);

                (this.formGroup.get('types_element') as FormGroup)
                    .get(ElementTypes.mixed)!
                    .setValue(incidence.mixed[0]);

                break;
            case 'types_units':
                data.forEach((each) => {
                    (this.formGroup.get('types_units') as FormGroup)
                        .get(each.reference_id.toString())!
                        .setValue(each.mixed[0]);
                });
                break;
            case 'cities':
                data.forEach((each) => {
                    (this.formGroup.get('cities') as FormGroup)
                        .get(each.reference_id.toString())!
                        .setValue(each.mixed[0]);
                });
                break;
            case 'routes':
                data.forEach((each) => {
                    (this.formGroup.get('routes') as FormGroup)
                        .get(each.reference_id.toString())!
                        .setValue(each.mixed[0]);
                });
                break;
        }
    }

    private updateClientSettings(): void {
        this.formGroup.disable();
        const params: any = {};

        if (this.formGroup.get('incidences_notification')!.dirty) {
            params.incidences_notification = this.formGroup.get('incidences_notification')!.value;
        }

        if (this.formGroup.get('status_categories_to_notify')!.dirty) {
            params.status_categories_to_notify = [this.formGroup.get('status_categories_to_notify')!.value];
        }

        if (this.formGroup.get('status_schedule_to_notify')!.dirty) {
            params.status_schedule_to_notify = this.formGroup.get('status_schedule_to_notify')!.value;
        }

        if (this.formGroup.get('incidences_notification_type')!.dirty) {
            params.incidences_notification_type = this.formGroup.get('incidences_notification_type')!.value;
        }

        this.clientsService.updateClientSettings(this.settings!.id, params).subscribe({
            next: (response) => {
                this.settings = response.data;
                this.invianMessages.success(response.message);

                this.setIncidenceNotificationsParams();
            },
        });
    }

    private setIncidenceNotificationsParams(): void {
        let params;
        let options;
        switch (this.formControls['incidences_notification_type'].value) {
            case 'types_elements':
                params = {
                    digital: [(this.formGroup.get('types_element') as FormGroup).get(ElementTypes.digital)!.value],
                    static: [(this.formGroup.get('types_element') as FormGroup).get(ElementTypes.static)!.value],
                    mixed: [(this.formGroup.get('types_element') as FormGroup).get(ElementTypes.mixed)!.value],
                };

                if (this.incidenceNotifications.length > 0) {
                    const incidence = this.incidenceNotifications[0];
                    this.updateIncidenceNotifications(incidence.id, params);
                } else {
                    this.addIncidenceNotifications(params);
                }

                break;
            default:
                options = this.formGroup.get(this.formControls['incidences_notification_type'].value)!.value;

                for (const key in options) {
                    if (options[key]) {
                        const params = {
                            reference_id: key,
                            digital: [options[key]],
                            static: [options[key]],
                            mixed: [options[key]],
                        };

                        const incidence = this.incidenceNotifications.find(
                            (item) => item.reference_id.toString() === key
                        );

                        if (incidence) {
                            this.updateIncidenceNotifications(incidence.id, params);
                        } else {
                            this.addIncidenceNotifications(params);
                        }
                    }
                }

                break;
        }

        this.pageView = 'reader';
        this.formGroup.markAsPristine();
        this.getClientSettings();
    }

    private updateIncidenceNotifications(id: number, params: any): void {
        this.incidenceNotificationsService.updateIncidenceNotifications(id, params).subscribe({
            next: () => {},
            error: () => {},
        });
    }

    private addIncidenceNotifications(params: any): void {
        this.incidenceNotificationsService.addIncidenceNotifications(params).subscribe({
            next: () => {},
            error: () => {},
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formControls() {
        return this.formGroup.controls;
    }

    public submit(): void {
        this.updateClientSettings();
    }

    public getClientSettings(): void {
        this.clientsService.getClientSettings().subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.settings = response.data[0];
                    this.setClientSettings(response.data[0]);
                }
            },
            error: () => {
                this.settings = undefined;
            },
        });
    }

    public formReset(): void {
        this.incidenceNotifications = [];

        this.elementTypes.forEach((each) => {
            (this.formGroup.get('types_element') as FormGroup).get(each)!.setValue(null);
        });

        this.unitTypes.forEach((each) => {
            if (!each?.id) return;
            (this.formGroup.get('types_units') as FormGroup).get(each.id.toString())!.setValue(null);
        });

        this.cities.forEach((each) => {
            (this.formGroup.get('cities') as FormGroup).get(each?.id!.toString())!.setValue(null);
        });

        this.routes.forEach((each) => {
            (this.formGroup.get('routes') as FormGroup).get(each?.id!.toString())!.setValue(null);
        });
    }

    /**
     * Toggle the drawer
     */
    public toggleDrawer(): void {
        // Toggle the drawer
        this.organizationComponent.drawer.toggle();
    }

    public canExit(): Observable<boolean> | boolean {
        if (this.formGroup?.dirty) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }
}
