/* eslint-disable @typescript-eslint/no-explicit-any */
import { AsyncPipe } from '@angular/common';
import { Component, Inject, OnInit, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { AddRouteFaceInput } from '@modules/admin/settings/general/routes/routes.model';
import { RoutesService } from '@modules/admin/settings/general/routes/routes.service';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { TranslateModule } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { PageSizeService } from '@shared/services/page-size.service';
import { Observable } from 'rxjs';

@Component({
    selector: 'unassigned-faces-dialog',
    templateUrl: './unassigned-faces-dialog.component.html',
    imports: [
        AsyncPipe,
        TranslateModule,
        MatButtonModule,
        MatSortModule,
        MatTooltipModule,
        MatIconModule,
        MatTableModule,
        MatPaginatorModule,
        MatProgressSpinnerModule,
        MatDialogModule,
        InvianFilterOptionMenusComponent,
        InvianSearchOptionComponent,
    ],
})
export class UnassignedFacesDialogComponent implements OnInit {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    public displayedColumns: string[] = ['unit.name', 'options'];
    public dataSource = new MatTableDataSource<Face>();
    public isLoadingAssigment = false;
    public isLoadingUnnasignedFaces = false;
    public resultLength = 0;
    public routeId?: number;
    public selectedElementIds: Set<number> = new Set<number>();

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'element_types',
            label: 'element_type.label',
            cleanable: true,
            multiple: false,
            fieldConfig: {
                value: 'key',
                labels: 'name',
            },
            dataSource: [
                {
                    key: 'static',
                    name: 'static.label',
                },
                {
                    key: 'digital',
                    name: 'digital.label',
                },
            ],
        },
        {
            type: 'fast',
            filter: 'unit_types',
            label: 'unit_type.label',
            cleanable: true,
            multiple: false,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'units/types',
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    paginate: false,
                },
            },
        },
        {
            type: 'fast',
            filter: 'cities',
            label: 'city.label',
            cleanable: true,
            multiple: false,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'l10n/cities',
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    paginate: false,
                },
            },
        },
        {
            type: 'fast',
            filter: 'face_types',
            label: 'face_type.label',
            cleanable: true,
            multiple: false,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'units/faces/types',
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    paginate: false,
                },
            },
        },
    ];

    private params: QueryParams = {
        fields: [
            'id',
            'unit.name',
            'city.name',
            'type_unit.name',
            'unit.coordinates',
            'type_face.name',
            'type_element',
            'illuminated',
        ],
        service: 'route',
        assigned: { route: false },
    };

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: any,
        private dialogRef: MatDialogRef<UnassignedFacesDialogComponent>,
        private unitFacesService: UnitFacesService,
        public pageSizeService: PageSizeService,
        private invianMessages: InvianMessagesService,
        private routesService: RoutesService
    ) {}

    ngOnInit(): void {
        this.routeId = this.data.routeId;
        this.getUnitsFacesServiceUnasigned();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSelection(value: any) {
        this.matPaginator.firstPage();
        this.params = {
            ...this.params,
            ...value,
        };
        this.getUnitsFacesServiceUnasigned();
    }

    public getSearch(value: string | null) {
        this.matPaginator.firstPage();

        this.params = {
            ...this.params,
            contains: {
                fields: ['unit.name'],
                text: value,
            },
        };

        this.getUnitsFacesServiceUnasigned();
    }

    public isSelected(element: any): boolean {
        const elementId = element.id;
        return this.selectedElementIds.has(elementId);
    }

    public toggle(element: any) {
        const elementId = element.id;
        if (this.selectedElementIds.has(elementId)) {
            this.selectedElementIds.delete(elementId);
        } else {
            this.selectedElementIds.add(elementId);
        }
    }

    public getUnitsFacesServiceUnasigned() {
        this.dataSource = new MatTableDataSource();
        this.isLoadingUnnasignedFaces = true;

        const defaultParams = {
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
            sort: { created_at: SortDirection.DESC },
            route: this.routeId,
        };

        const params = setParams(defaultParams, this.params);

        this.unitFacesService.getUnitFaces(params).subscribe({
            next: (response) => {
                this.resultLength = response.meta.total;

                this.dataSource.data = response.data;
                this.isLoadingUnnasignedFaces = false;
            },
        });
    }

    public assignFace(): void {
        if (!this.routeId || this.selectedElementIds.size === 0) return;

        this.isLoadingAssigment = true;

        const observables: Observable<ResponseI>[] = [];

        this.selectedElementIds.forEach((elementId) => {
            const formattedUnitFace: AddRouteFaceInput = {
                routes_id: this.routeId!,
                units_faces_id: elementId,
                deprecated: undefined,
            };

            const observable = this.routesService.addFaceRoute(formattedUnitFace);
            observables.push(observable);
        });

        sendObservablesInSequence(observables).subscribe({
            next: (responses) => {
                this.invianMessages.success(responses[0].message);

                this.getUnitsFacesServiceUnasigned();
                this.routesService.assignedFaceObs(true);
                this.selectedElementIds.clear();

                this.isLoadingAssigment = false;

                this.dialogRef.close();
            },
            error: () => {
                this.isLoadingAssigment = false;
            },
        });
    }
}
