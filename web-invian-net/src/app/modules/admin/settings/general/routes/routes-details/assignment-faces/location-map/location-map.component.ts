import { Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges, ViewChild } from '@angular/core';
import { InfoWindowsComponent } from '@modules/admin/settings/general/routes/routes-maps/info-windows/info-windows.component';
import { InvianGoogleMapRoutesComponent } from '@modules/admin/settings/general/routes/routes-maps/routes-maps/google-map-routes.component';
import {
    RouteMapMarkerData,
    formatRoute2RouteMapMarkerData,
} from '@modules/admin/settings/general/routes/routes-maps/routes-maps/google-map-routes.model';
import { Routes } from '@modules/admin/settings/general/routes/routes.model';
import { RoutesService } from '@modules/admin/settings/general/routes/routes.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'routes-location-map',
    templateUrl: './location-map.component.html',
    imports: [TranslateModule, InvianGoogleMapRoutesComponent, InfoWindowsComponent],
})
export class LocationMapComponent implements OnInit, OnChanges, OnDestroy {
    @ViewChild('template') template?: InfoWindowsComponent;

    private onDestroy: Subject<void> = new Subject<void>();
    private routeId!: number;
    private typeMarker: 'faces' | 'units' = 'units';

    public routeMapMarkerData: RouteMapMarkerData[] = [];

    @Input() route?: Routes;

    /**
     * Constructor
     */
    constructor(private routesService: RoutesService) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.routesService.onAssignedFace.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.getRoutes();
        });

        this.routesService.onChangueView.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            this.typeMarker = value;
            this.getRoutes();
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['route']?.currentValue) {
            this.routeId = changes['route']?.currentValue.id;
            this.typeMarker = (changes['route']?.currentValue as Routes).type;
            this.getRoutes();
        }
    }

    ngOnDestroy(): void {
        // Unsubscribe from all subscriptions
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get routes depending on the type of marker
     */
    private getRoutes(): void {
        if (this.typeMarker === 'faces') {
            this.getRoutesFaces();
        }

        if (this.typeMarker === 'units') {
            this.getRouteUnits();
        }
    }

    private getRoutesFaces(): void {
        const params = {
            fields: ['id', 'face', 'unit', 'position', 'type_unit.name', 'type_face.name', 'illuminated', 'city'],
            sort: { position: SortDirection.ASC },
            paginate: false,
            route: this.routeId,
            service: 'route',
            assigned: false,
        };
        this.routesService.getRoutesFaces(params).subscribe({
            next: (response) => {
                if (response.data.length === 0) {
                    this.routeMapMarkerData = [];
                    return;
                }

                this.routeMapMarkerData = formatRoute2RouteMapMarkerData(response.data, 'faces', this.routeId);
            },
            error: () => {
                this.routeMapMarkerData = [];
            },
        });
    }

    private getRouteUnits(): void {
        const params = {
            sort: { position: SortDirection.ASC },
            paginate: false,
            routes: this.routeId,
            service: 'route',
            deprecated: false,
        };
        this.routesService.getRoutesUnits(params).subscribe({
            next: (response) => {
                if (response.data.length === 0) {
                    this.routeMapMarkerData = [];
                    return;
                }

                this.routeMapMarkerData = formatRoute2RouteMapMarkerData(response.data, 'units', this.routeId);
            },
            error: () => {
                this.routeMapMarkerData = [];
            },
        });
    }
}
