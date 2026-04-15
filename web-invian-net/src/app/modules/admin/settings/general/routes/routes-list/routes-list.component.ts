import { LowerCasePipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxChange, MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { InfoWindowsComponent } from '@modules/admin/settings/general/routes/routes-maps/info-windows/info-windows.component';
import { InvianGoogleMapRoutesComponent } from '@modules/admin/settings/general/routes/routes-maps/routes-maps/google-map-routes.component';
import {
    RouteMapMarkerData,
    formatRoute2RouteMapMarkerData,
} from '@modules/admin/settings/general/routes/routes-maps/routes-maps/google-map-routes.model';
import { Routes } from '@modules/admin/settings/general/routes/routes.model';
import { RoutesService } from '@modules/admin/settings/general/routes/routes.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'app-routes-list',
    templateUrl: './routes-list.component.html',
    imports: [
        LowerCasePipe,
        RouterLink,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatSidenavModule,
        MatCheckboxModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianBreadCrumbComponent,
        InvianTableComponent,
        InvianSearchOptionComponent,
        InvianGoogleMapRoutesComponent,
        InvianNumbersPipe,
        InfoWindowsComponent,
    ],
})
export class RoutesListComponent implements OnInit {
    private markersCounter = 0;

    public resultsLength = 0;
    public disableSelection = false;
    public filteredDataSource: Routes[] = [];
    public selectedRoutes = new Map<number, RouteMapMarkerData[]>();

    public search: string | null = null;
    public loading = true;

    public columns: Columns[] = [
        {
            header: { key: 'select', label: '' },
            cell: 'select',
            type: 'template',
            sortable: false,
            hide: { label: 'select.label', visible: true },
        },
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'total.units', label: 'quantity.label' },
            cell: 'total.units',
            type: 'template',
            sortable: true,
            hide: { label: 'quantity.label', visible: true },
        },
        {
            header: { key: 'type', label: 'type.label' },
            cell: 'type',
            type: 'translate',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
            settings: {
                tooltip: (row: Routes) => {
                    if (row.type === 'faces' && row.total?.faces > 0) {
                        return 'routes.delete_faces';
                    }
                    if (row.type === 'units' && row.total?.units > 0) {
                        return 'routes.delete_units';
                    }
                    return 'delete.label';
                },
                disable: (row: Routes) => {
                    if (row.type === 'faces' && row.total?.faces > 0) {
                        return true;
                    }
                    if (row.type === 'units' && row.total?.units > 0) {
                        return true;
                    }
                    return false;
                },
            },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'routes',
        params: {
            fields: [],
            contains: { fields: ['name'] },
            paginate: false,
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private routesService: RoutesService,
        private invianMessages: InvianMessagesService,
        private invianFiltersService: InvianFiltersService,
        private translateService: TranslateService
    ) {}

    ngOnInit(): void {
        this.recoverFilters();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private recoverFilters(): void {
        const savedFilters = this.invianFiltersService.getAll();

        if (!savedFilters) return;

        if (savedFilters.selectedRoutes) {
            for (const clave in savedFilters.selectedRoutes) {
                this.selectedRoutes.set(parseInt(clave), savedFilters.selectedRoutes[clave]);
            }
        }
    }

    private onSelectRoute(row: Routes): void {
        switch (row.type) {
            case 'faces':
                this.getRouteFaces(row);
                break;
            case 'units':
                this.getRouteUnits(row);
                break;
        }
    }

    private getRouteFaces(row: Routes): void {
        const params = {
            paginate: false,
            sort: { position: SortDirection.ASC },
            route: row.id,
            service: 'route',
        };
        this.routesService.getRoutesFaces(params).subscribe({
            next: (response) => {
                const routeMapMarkerData = formatRoute2RouteMapMarkerData(response.data, 'faces', row.id);

                if (this.isAboveLimit(routeMapMarkerData.length)) {
                    return;
                }

                this.selectedRoutes.set(row.id, routeMapMarkerData);
                this.setSelectedRoutes();
            },
        });
    }

    private getRouteUnits(row: Routes): void {
        const params = {
            paginate: false,
            sort: { position: SortDirection.ASC },
            routes: row.id,
            service: 'route',
            deprecated: false,
        };
        this.routesService.getRoutesUnits(params).subscribe({
            next: (response) => {
                const routeMapMarkerData = formatRoute2RouteMapMarkerData(response.data, 'units', row.id);

                if (this.isAboveLimit(routeMapMarkerData.length)) {
                    return;
                }

                this.selectedRoutes.set(row.id, routeMapMarkerData);
                this.setSelectedRoutes();
            },
        });
    }

    /**
     * The limit of markers is 200
     * @param amount : number - Amount of markers to add
     * @returns : boolean - If the limit is reached
     */
    private isAboveLimit(amount: number): boolean {
        this.markersCounter += amount;

        if (this.markersCounter >= 200) {
            this.invianMessages.open({
                message: this.translateService.instant('routes.limit_reached'),
                type: 'warning',
            });
            this.disableSelection = true;
            return true;
        }

        return false;
    }

    private setSelectedRoutes(): void {
        this.selectedRoutes = cloneDeep(this.selectedRoutes);
        this.invianFiltersService.set('selectedRoutes', Object.fromEntries(this.selectedRoutes));
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    /**
     * Delete a route
     * @param id : number - Route id
     */
    public deleteRoute(id: number): void {
        this.routesService.deleteRoute(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }

    public onSelectRow(data: Routes): void {
        this.router.navigate(['settings/general/routes/details', data.id]);
    }

    public getMarkerLocations(data: Map<number, RouteMapMarkerData[]>): RouteMapMarkerData[] {
        return (Array.from(data.values()) as RouteMapMarkerData[][]).flat();
    }

    public toggleRouteSelection($event: MatCheckboxChange, row: Routes): void {
        if ($event.checked) {
            this.onSelectRoute(row);
        } else {
            this.selectedRoutes.delete(row.id);
            this.setSelectedRoutes();
        }
    }
}
