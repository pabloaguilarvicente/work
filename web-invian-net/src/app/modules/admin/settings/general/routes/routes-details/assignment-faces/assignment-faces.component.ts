/* eslint-disable @typescript-eslint/no-explicit-any */
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { AsyncPipe } from '@angular/common';
import {
    AfterViewInit,
    Component,
    ElementRef,
    Input,
    OnChanges,
    OnDestroy,
    OnInit,
    SimpleChanges,
    ViewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { filterPredicate } from '@invian/components/table/table.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { UnassignedFacesDialogComponent } from '@modules/admin/settings/general/routes/routes-details/assignment-faces/dialogs/unassigned-faces-dialog/unassigned-faces-dialog.component';
import { UnassignedUnitsDialogComponent } from '@modules/admin/settings/general/routes/routes-details/assignment-faces/dialogs/unassigned-units-dialog/unassigned-units-dialog.component';
import { LocationMapComponent } from '@modules/admin/settings/general/routes/routes-details/assignment-faces/location-map/location-map.component';
import { RouteFace, RouteUnit, Routes } from '@modules/admin/settings/general/routes/routes.model';
import { RoutesService } from '@modules/admin/settings/general/routes/routes.service';
import { TranslateModule } from '@ngx-translate/core';
import { RelocateDialogComponent } from '@shared/components/dialogs/relocate/relocate-dialog.component';
import { SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { toLower } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'routes-assignment-faces',
    templateUrl: './assignment-faces.component.html',
    imports: [
        AsyncPipe,
        MatButtonModule,
        MatTooltipModule,
        MatIconModule,
        MatMenuModule,
        MatSidenavModule,
        MatTableModule,
        MatPaginatorModule,
        DragDropModule,
        TranslateModule,
        LocationMapComponent,
        InvianSearchOptionComponent,
    ],
})
export class AssignmentFacesComponent implements OnInit, OnChanges, AfterViewInit, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;
    @ViewChild(MatSort, { static: true }) matSort!: MatSort;
    @ViewChild('input', { static: true }) input?: ElementRef;

    private dataSourceByUnits: RouteUnit[] = [];
    private dataSourceByFaces: RouteFace[] = [];
    private routeId?: number;
    private onDestroy = new Subject<void>();

    public filterDataSourceByUnits = new MatTableDataSource<RouteUnit>();
    public filterDataSourceByFaces = new MatTableDataSource<RouteFace>();
    public loading = false;
    public viewMode: 'units' | 'faces' = 'units';
    public displayedColumns: string[] = ['position', 'unit.name', 'type_unit.name', 'city.name', 'options'];
    public idsLoading = new Set<number>();

    @Input() route!: Routes;

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private dialog: MatDialog,
        public pageSizeService: PageSizeService,
        public routesService: RoutesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.routesService.onAssignedFace.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            if (!value) return;

            switch (this.viewMode) {
                case 'units':
                    this.getRoutesUnits();
                    break;
                case 'faces':
                    this.getRoutesFaces();
                    break;
            }
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['route']?.currentValue) {
            this.routeId = changes['route']?.currentValue.id;
            this.onViewModeChange(changes['route']?.currentValue.type);

            switch (this.viewMode) {
                case 'units':
                    this.getRoutesUnits();
                    break;
                case 'faces':
                    this.getRoutesFaces();
                    break;
            }
        }
    }

    ngAfterViewInit(): void {
        // add accessors to filteredDataSource
        this.addAccessorsFilteredDataSource();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * add accessors to filteredDataSource
     */
    private addAccessorsFilteredDataSource(): void {
        this.filterDataSourceByUnits.sort = this.matSort;
        this.filterDataSourceByFaces.sort = this.matSort;

        if (this.matPaginator) {
            this.filterDataSourceByUnits.paginator = this.matPaginator;
            this.filterDataSourceByFaces.paginator = this.matPaginator;
        }

        // filter the data
        this.filterDataSourceByUnits.filterPredicate = (data: any, filter: string) => {
            return filterPredicate(data, filter, 'include', ['unit.name']);
        };

        this.filterDataSourceByFaces.filterPredicate = (data: any, filter: string) => {
            return filterPredicate(data, filter, 'include', ['unit.name']);
        };
    }

    private getRoutesUnits(reloadPagination?: boolean) {
        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading = true;

        const params = {
            sort: { position: SortDirection.ASC },
            paginate: false,
            routes: this.routeId,
            service: 'route',
            deprecated: false,
        };

        this.routesService.getRoutesUnits(params).subscribe({
            next: (response) => {
                this.dataSourceByUnits = response.data.map((unit: RouteUnit, index: number) => {
                    unit.index = index;
                    return unit;
                });

                this.filterDataSourceByUnits.data = this.dataSourceByUnits;
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private getRoutesFaces(reloadPagination?: boolean): void {
        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading = true;

        const params = {
            sort: { position: SortDirection.ASC },
            paginate: false,
            route: this.routeId,
            service: 'route',
        };

        this.routesService.getRoutesFaces(params).subscribe({
            next: (response) => {
                this.dataSourceByFaces = response.data.map((face: RouteFace, index: number) => {
                    face.index = index;
                    return face;
                });

                this.filterDataSourceByFaces.data = this.dataSourceByFaces;
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private updateUnitPosition(route_id: number, position: number): void {
        this.loading = true;

        const params = {
            position: position,
        };
        this.routesService.updateUnitPosition(route_id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);

                this.getRoutesUnits();

                //Update map view
                this.routesService.onChangueMapView(this.viewMode);
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private updateFacePosition(id: number, position: number): void {
        this.loading = true;

        const params = {
            position: position,
            deprecated: false,
        };
        this.routesService.updateFacePosition(id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);

                this.getRoutesFaces();

                //Update map view
                this.routesService.onChangueMapView(this.viewMode);
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private moveItemInArray(type: 'faces' | 'units', previousIndex: number, currentIndex: number): void {
        switch (type) {
            case 'faces':
                moveItemInArray(this.dataSourceByFaces, previousIndex, currentIndex);
                this.filterDataSourceByFaces.data = this.dataSourceByFaces;
                break;
            case 'units':
                moveItemInArray(this.dataSourceByUnits, previousIndex, currentIndex);
                this.filterDataSourceByUnits.data = this.dataSourceByUnits;
                break;
        }
    }

    private onViewModeChange(viewMode: 'units' | 'faces') {
        const index = this.displayedColumns.indexOf('type_face.name');

        switch (viewMode) {
            case 'units':
                if (index > -1) {
                    this.displayedColumns.splice(index, 1);
                }
                break;
            case 'faces':
                if (index === -1) {
                    this.displayedColumns.splice(2, 0, 'type_face.name');
                }
                break;
        }

        this.viewMode = viewMode;
        this.routesService.onChangueMapView(viewMode);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value?: string): void {
        this.matPaginator.firstPage();

        switch (this.viewMode) {
            case 'units':
                this.filterDataSourceByUnits.filter = toLower(value || '');
                break;
            case 'faces':
                this.filterDataSourceByFaces.filter = toLower(value || '');
                break;
        }
    }

    public openAssignFacesDialog() {
        switch (this.viewMode) {
            case 'units':
                this.dialog.open(UnassignedUnitsDialogComponent, {
                    maxHeight: '90vh',
                    data: {
                        routeId: this.routeId,
                    },
                    autoFocus: false,
                });
                break;
            case 'faces':
                this.dialog.open(UnassignedFacesDialogComponent, {
                    maxHeight: '90vh',
                    data: {
                        routeId: this.routeId,
                    },
                    autoFocus: false,
                });
                break;
        }
    }

    /**
     * Track by function for ngFor loops
     *
     * @param index
     * @param item
     */
    trackByFn(index: number, item: any): any {
        return item.id || index;
    }

    /**
     * Handle event when user drag a face to relocate it
     * @param event : CdkDragDrop<string[]>
     */
    public onListDropFaces(event: CdkDragDrop<any>): void {
        if (event.previousIndex === event.currentIndex) return;

        const previousElement = event.container.data[event.previousIndex];
        const currentElement = event.container.data[event.currentIndex];

        this.moveItemInArray('faces', previousElement.index, currentElement.index);

        this.updateFacePosition(previousElement.id, currentElement.position);
    }

    /**
     * Handle event when user drag a unit to relocate it
     * @param event : CdkDragDrop<string[]>
     */
    public onListDropUnits(event: CdkDragDrop<any>): void {
        if (event.previousIndex === event.currentIndex || !this.routeId) return;

        const previousElement = event.container.data[event.previousIndex];
        const currentElement = event.container.data[event.currentIndex];

        this.moveItemInArray('units', previousElement.index, currentElement.index);

        this.updateUnitPosition(previousElement.id, currentElement.position);
    }

    public openRelocationDialog(row: RouteUnit | RouteFace): void {
        const type = this.viewMode;

        const dialogRef = this.dialog.open(RelocateDialogComponent, {
            data: {
                position: row.position,
                total: type === 'units' ? this.dataSourceByUnits.length : this.dataSourceByFaces.length,
            },
            width: '500px',
            maxHeight: '90vh',
            autoFocus: false,
        });

        dialogRef.afterClosed().subscribe((newPosition) => {
            if (!newPosition || !this.routeId) return;

            newPosition = parseInt(newPosition);

            if (newPosition === 0) {
                return;
            }

            this.moveItemInArray(type, row.position - 1, newPosition - 1);

            if (type === 'units') {
                this.updateUnitPosition(row.id, newPosition);
            } else {
                this.updateFacePosition(row.id, newPosition);
            }
        });
    }

    public onUnassignedFace(unitFace: RouteFace): void {
        this.idsLoading.add(unitFace.id);
        this.routesService.deleteFaceRoute(unitFace.id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.idsLoading.delete(unitFace.id);

                this.getRoutesFaces();
                this.getRoutesUnits();

                //Update map view
                this.routesService.onChangueMapView(this.viewMode);
            },
            error: () => {
                this.idsLoading.delete(unitFace.id);
            },
        });
    }

    public onUnassignedUnit(unit: RouteUnit): void {
        this.idsLoading.add(unit.id);
        this.routesService.deleteUnitRoute(unit.id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.idsLoading.delete(unit.id);

                this.getRoutesUnits();
                this.getRoutesFaces();

                //Update map view
                this.routesService.onChangueMapView(this.viewMode);
            },
            error: () => {
                this.idsLoading.delete(unit.id);
            },
        });
    }

    public setPageSize(event: PageEvent): void {
        this.pageSizeService.setPageSize(event.pageSize);
    }
}
