/* eslint-disable @typescript-eslint/no-explicit-any */
import {
    ApplicationRef,
    Component,
    ComponentFactoryResolver,
    ComponentRef,
    EventEmitter,
    Injector,
    Input,
    OnChanges,
    OnDestroy,
    OnInit,
    Output,
    SimpleChanges,
    TemplateRef,
    ViewChild,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MAP_DARK_STYLE, latLongCountries } from '@invian/components/google-map/google-map.model';
import { LoaderService } from '@invian/components/google-map/loader.service';
import { InfoWindowsComponent } from '@modules/admin/settings/general/routes/routes-maps/info-windows/info-windows.component';
import { RouteMapMarkerData } from '@modules/admin/settings/general/routes/routes-maps/routes-maps/google-map-routes.model';
import { TranslateModule } from '@ngx-translate/core';
import { LayoutInfoBodyComponent } from '@shared/components/layout-info-body/layout-info-body.component';
import { setInMapArray } from '@shared/functions/map-process';
import { ProfileService } from '@shared/services/profile.service';
import { ThemeService } from '@shared/services/theme.service';
import { cloneDeep, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'invian-google-map-routes',
    templateUrl: './google-map-routes.component.html',
    styleUrls: ['./google-map-routes.component.scss'],
    imports: [
        ReactiveFormsModule,
        TranslateModule,
        MatButtonModule,
        MatChipsModule,
        MatButtonModule,
        MatSelectModule,
        MatInputModule,
        MatTooltipModule,
        MatIconModule,
        MatTabsModule,
    ],
})
export class InvianGoogleMapRoutesComponent implements OnInit, OnChanges, OnDestroy {
    @ViewChild('infoWindows') infoWindows?: InfoWindowsComponent;
    @ViewChild('map', { static: true }) mapElement: any;

    private componentRef!: ComponentRef<LayoutInfoBodyComponent>;
    /** Store the id of the route id of the marker data selected */
    private currentMarkerSelected?: google.maps.Marker;
    private groupByRoutes!: Map<number, RouteMapMarkerData[]>;
    private infowindow!: google.maps.InfoWindow;
    private map!: google.maps.Map;

    /** Marker symbol template to be added on the markers */
    private markerSymbolDefault: google.maps.Symbol = {
        path: '',
    };
    private markers: google.maps.Marker[] = [];
    private onDestroy = new Subject<void>();

    /** Polyline list */
    private polyline: google.maps.Polyline[] = [];

    /** Properties for map, you can add more properties agreeing your needs */
    private mapProperties?: google.maps.MapOptions;

    @Input() markerLocations: RouteMapMarkerData[] = [];
    /** Template that will render into info windows dialog */
    @Input() template?: TemplateRef<any>;

    @Output() mapPropertiesChange = new EventEmitter<google.maps.MapOptions>();

    /**
     * Constructor
     */
    constructor(
        public dialog: MatDialog,
        private injector: Injector,
        private resolver: ComponentFactoryResolver,
        private appRef: ApplicationRef,
        private themeService: ThemeService,
        private loaderService: LoaderService,
        private profileService: ProfileService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.onLoadMapCore();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['markerLocations']?.currentValue && !changes['markerLocations']?.firstChange) {
            if (changes['markerLocations'].currentValue && changes['markerLocations'].currentValue.length > 0) {
                this.addMarkers(this.markerLocations);
            } else {
                this.clearAllMarkersAndPolylines();
            }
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

    private onLoadMapCore(): void {
        if (this.map) return;
        this.loaderService.load().then(() => {
            if (!this.mapProperties) {
                const latLang = latLongCountries[this.profileService.profile.client?.country!.abbr ?? 'PE'];
                this.mapProperties = {
                    center: new google.maps.LatLng(latLang.latitude, latLang.longitude),
                    zoom: 6,
                };
            }

            this.initMap();
            this.infowindow = new google.maps.InfoWindow();
        });
    }

    private initMap(): void {
        if (this.map) return;

        this.markerSymbolDefault = {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 17,
            fillColor: '#FFFFFF',
            fillOpacity: 0.8,
            strokeWeight: 1,
            strokeColor: '#FFFFFF',
        };

        const mapProperties = {
            mapTypeId: google.maps.MapTypeId.ROADMAP,
            streetViewControl: true,
            styles: this.themeService.isDarkTheme ? MAP_DARK_STYLE : [],
            ...this.mapProperties,
        };
        this.map = new google.maps.Map(this.mapElement.nativeElement, mapProperties);

        this.themeService.themeChange.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.map.set('styles', this.themeService.isDarkTheme ? MAP_DARK_STYLE : []);

            this.addMarkers(this.markerLocations);
        });

        google.maps.event.addListener(this.map, 'dragend', () => {
            this.mapProperties = {
                zoom: this.mapProperties!.zoom!,
                center: this.map.getCenter()!,
            };
            this.mapPropertiesChange.emit(this.mapProperties);
        });

        google.maps.event.addListener(this.map, 'zoom_changed', () => {
            this.mapProperties = {
                zoom: this.map.getZoom()!,
                center: this.map.getCenter()!,
            };
            this.mapPropertiesChange.emit(this.mapProperties);
        });

        if (this.markerLocations) {
            this.addMarkers(this.markerLocations);
        }
    }

    /**
     * Group points in the map by route and add the markers that represent the units, the markers that
     * represent the start adn end, and the lines that connect the markers.
     */
    private addMarkers(markersData: RouteMapMarkerData[]): void {
        this.groupByRoutes = this.groupRoutes(markersData);

        this.clearAllMarkersAndPolylines();

        Array.from(this.groupByRoutes.values()).forEach((value) => {
            this.drawUnitMarkers(value);
            this.drawStarEndMarkers(value);
            this.drawPathConnectingMarkers(value);
        });

        this.fitMap(this.markers);
    }

    /**
     * Markers are grouped by route id
     * @param markers : RouteMapMarkerData[] - The markers to be grouped
     * @returns - A map with the markers grouped by route id
     */
    private groupRoutes(markers: RouteMapMarkerData[]): Map<number, RouteMapMarkerData[]> {
        const groupByRoutes = new Map<number, RouteMapMarkerData[]>();

        for (const marker of markers) {
            setInMapArray(groupByRoutes, marker.routeId, marker);
        }

        return groupByRoutes;
    }

    /**
     * Draw the markers on the map
     * @param units : RouteMapMarkerData[] - The units to be drawn on the map
     */
    private drawUnitMarkers(units: RouteMapMarkerData[]): void {
        units.forEach((item: RouteMapMarkerData) => {
            const itemMarker = this.generateMarker(item);
            this.markers.push(itemMarker);
        });
    }

    /**
     * Add common properties to the marker and set it on the map
     * @param item : RouteMapMarkerData - The item to be drawn on the map
     * @returns - The marker to be drawn on the map
     */
    private generateMarker(item: RouteMapMarkerData): google.maps.Marker {
        const itemMarker = new google.maps.Marker();
        const markerIcon = cloneDeep(this.markerSymbolDefault);
        const colorMarker = this.themeService.isDarkTheme ? item.colors.dark.marker : item.colors.light.marker;

        itemMarker.setPosition(new google.maps.LatLng(item.coordinates.lat, item.coordinates.lng));
        itemMarker.setTitle(item.title);
        itemMarker.setLabel({
            text: item.label,
            color: 'white',
            fontWeight: 'bold',
            fontSize: '12px',
        });
        itemMarker.setIcon(set(markerIcon, 'fillColor', colorMarker));

        itemMarker.setAnimation();
        itemMarker.set('item', item);
        itemMarker.addListener('click', () => {
            this.onSelectMarker(itemMarker);
        });
        itemMarker.setMap(this.map);

        return itemMarker;
    }

    private onSelectMarker(clickedMarker: google.maps.Marker): void {
        const lat = clickedMarker.get('position').lat();
        const lng = clickedMarker.get('position').lng();

        if (this.currentMarkerSelected) {
            this.unselectMarker();
        }

        const markerIcon = cloneDeep(this.markerSymbolDefault);
        const item: RouteMapMarkerData = clickedMarker.get('item');
        const colorMarker = this.themeService.isDarkTheme ? item.colors.dark.marker : item.colors.light.marker;

        clickedMarker.setLabel({
            text: item.label,
            color: colorMarker,
            fontWeight: 'bold',
            fontSize: '12px',
        });
        clickedMarker.setIcon(set(markerIcon, 'strokeColor', colorMarker));

        this.currentMarkerSelected = clickedMarker;

        this.goToLocation(lat, lng);
        this.layoutInfoWindows(clickedMarker);
    }

    /**
     * Unselect the marker that was clicked
     */
    private unselectMarker(): void {
        if (!this.currentMarkerSelected) return;

        this.infowindow.close();

        const markerIcon = cloneDeep(this.markerSymbolDefault);
        const item: RouteMapMarkerData = this.currentMarkerSelected.get('item');
        const colorMarker = this.themeService.isDarkTheme ? item.colors.dark.marker : item.colors.light.marker;

        this.currentMarkerSelected.setLabel({
            text: item.label,
            color: 'white',
            fontWeight: 'bold',
            fontSize: '12px',
        });
        this.currentMarkerSelected.setIcon(set(markerIcon, 'fillColor', colorMarker));
    }

    private goToLocation(lat: number, lng: number): void {
        this.map.setCenter(new google.maps.LatLng(lat, lng));
    }

    /**
     * Make layout for infoWindows, this method make a dynamic component for render into infoWindows
     * @param marker : google.maps.MVCObject - The marker selected
     */
    private layoutInfoWindows(marker: google.maps.MVCObject): void {
        if (this.componentRef) {
            this.componentRef.destroy();
        }
        const compFactory = this.resolver.resolveComponentFactory(LayoutInfoBodyComponent);
        this.componentRef = compFactory.create(this.injector);
        this.componentRef.instance.template = this.template!;
        this.componentRef.instance.templateData = marker;
        this.appRef.attachView(this.componentRef.hostView);

        const div = document.createElement('div');
        div.appendChild(this.componentRef.location.nativeElement);

        this.infowindow = new google.maps.InfoWindow();
        this.infowindow.setContent(div);
        this.infowindow.open(this.map, marker);
        this.infowindow.addListener('closeclick', () => {
            this.unselectMarker();
        });
    }

    /**
     * Add start and end markers to the map. The start marker is an house icon and the end marker is a flag icon
     * @param value : RouteMapMarkerData[] - The value of the markers.
     */
    private drawStarEndMarkers(value: RouteMapMarkerData[]): void {
        const colorMarker = this.themeService.isDarkTheme ? value[0].colors.dark.marker : value[0].colors.light.marker;

        const startMarker = this.startOrEndMarker(
            value[value.length - 1].coordinates.lat,
            value[value.length - 1].coordinates.lng,
            'start',
            colorMarker
        );

        startMarker.setMap(this.map);
        this.markers.push(startMarker);

        const endMarker = this.startOrEndMarker(value[0].coordinates.lat, value[0].coordinates.lng, 'end', colorMarker);

        endMarker.setMap(this.map);
        this.markers.push(endMarker);
    }

    /**
     * Add a start or end marker to the map
     * @param lat : number - Latitude
     * @param lng : number - Longitude
     * @param label : 'start' | 'end' - Determines which icon to use
     * @param colorMarker : string - Color of the marker
     * @returns
     */
    private startOrEndMarker(
        lat: number,
        lng: number,
        label: 'start' | 'end',
        colorMarker: string
    ): google.maps.Marker {
        const markerProperties = {
            position: new google.maps.LatLng(lat, lng),
            label: {
                text: label === 'start' ? '\ue88a' : '\uf06e', // codepoint from https://fonts.google.com/icons
                fontFamily: 'Material Icons',
                color: colorMarker,
                fontSize: '28px',
                className: 'ml-1',
            },
            icon: {
                url: '',
                size: new google.maps.Size(80, 40),
                origin: new google.maps.Point(-15, -5),
                scaledSize: new google.maps.Size(30, 30),
                anchor: new google.maps.Point(0, 32),
            },
        };

        return new google.maps.Marker(markerProperties);
    }

    /**
     * Draw the path connecting the markers
     * @param value : RouteMapMarkerData[] - The value of the markers.
     */
    private drawPathConnectingMarkers(value: RouteMapMarkerData[]): void {
        const colorLine = this.themeService.isDarkTheme ? value[0].colors.dark.line : value[0].colors.light.line;
        const Icon = {
            path: 'M287.39 474c-14.43,6.01 -123.35,5.59 -143.03,2.18 -65.75,-11.37 -94.53,-74.16 -91.24,-120.57 1.46,-20.66 2.06,-47.56 18.27,-72.09 30.87,-46.73 74.34,-45.41 108.97,-49.08 24.02,-2.54 19.92,0.65 35.91,0.47 21.53,-0.24 54.03,-4.31 74.02,3.05 -15.37,37.24 -15.7,51.15 -15.87,87.35 -0.04,10.71 1.92,19.27 1.8,30.26 -0.24,23.88 -2.05,65.02 2.41,88.95 2.35,12.63 9.41,18 8.74,29.48zm881.41 -54.37c10.54,-6.28 21.17,-10.41 29.85,-20.68 10.03,-11.86 15.03,-22.01 16.17,-33.9 2.83,-29.56 -2.52,-37.5 -29.54,-64.6l-1.3 -1.31c-17.56,-17.56 -35.39,-12.65 -66.6,-12.65 -11.46,0 -20.89,0.4 -32.19,0.12 -16.55,-0.43 -18.1,-2.52 -28.06,-18 -23.74,-36.89 -51.26,-41.94 -94.97,-67.24 -26.36,-15.25 -25.67,-2.08 -34.08,-10.48 -7.03,-12.15 -0.42,-15.04 -14.18,-29.33 -1.11,-5.6 -7.36,-19.88 -9.89,-27.46 -12.01,-36.02 16.31,-62.23 -15.5,-88.55 -11.72,-9.69 -16.89,-5.87 -25.27,-21.14 -18.42,-33.56 -46.89,-19.74 -52.89,-9.82 -6.27,10.37 -3.36,20.65 -5.31,30.54 -80.33,15.89 -166.38,5.34 -255.56,65.15 -22.18,14.88 -17.63,26.5 -56.79,35.91l-85.19 28.91c-10.82,4.03 -17.51,9.26 -28.39,6.83 -13.95,-3.13 -53.63,-34.04 -141.98,-33.64 -36.64,0.17 -77.31,-2.68 -113.58,9.07 -40.71,13.19 -79.94,45.33 -102.75,88.43 -20.54,38.79 -17.45,74.61 -17.45,113.58 0,54.36 -2.84,62.77 22.23,113.58 22.21,45.04 56.66,66.98 101.77,82.08 47.41,15.87 172.99,11.21 227.16,-12.75 9.95,-4.4 18.72,-10.19 28.4,-11.47 10.43,-1.38 17.8,4.06 28.39,7.82 27.08,9.61 94.39,27.14 113.6,43.45 50.55,42.9 96.85,59.84 166.57,71.02 19.99,3.21 36.76,5.22 56.79,7.56 13.08,1.53 48.29,1.26 58.68,7.28 1.89,12.25 -6.82,28.61 14.99,37.48 36.3,14.78 36.93,-21.86 52.96,-31.31 35.09,-20.7 25.64,-22.92 30.08,-58.77 5.48,-21.05 -7.98,1.8 6.72,-42.06l12.05 -43.64c4.32,-15.42 14.88,-16.76 36.54,-19.93 79.41,-11.63 88.92,-80.39 121.14,-84.66l64.37 1.66c12.26,0.09 11.39,0.43 23.03,-7.08zm-493.39 39.07c1.43,-21.44 41.73,-65.46 18.77,-152.34 -5.09,-19.26 -14.1,-34.34 -22.39,-52.4 20.67,-4.88 57.76,13.15 74.78,27.4 47.04,39.38 48.84,106.22 2.81,147.09 -20.1,17.85 -53.17,31.43 -73.98,30.25zm37.62 -220.47c0.03,0.01 11.73,-1.34 18.13,-1.51 35.11,-0.92 118.32,-5.57 144.57,1.75 5.73,20.31 9.36,39.64 10.55,58.46 1.45,22.93 5.96,35.23 3.23,58.68 -1.4,12.06 3.66,26.49 -3.36,58.63 -4.71,21.55 -7.6,38.38 -9.26,58.64 -8.16,2.85 -139.2,3.07 -147.11,0.3 5.72,-10.73 20.57,-12.04 33.74,-19.93 77.96,-46.63 85.03,-126.82 22.48,-179.17 -32,-26.78 -49.79,-21.93 -72.98,-35.85zm-88.9 262.38c3.07,-10.52 -0.06,-12.25 1.39,-21.65 20.45,-4.12 42.28,0.4 62.04,-0.22 5.67,-0.18 25.93,5.12 62.56,5.06l126.83 -1.67c-10.41,8.72 -10.38,15.8 -6.36,24.64 -4.4,14.79 -9.08,31.74 -14.7,47.7 -4.97,14.14 -3.3,10.67 -14.85,17.46 -9.75,5.72 -11.33,14.1 -17.41,22.78 -39.96,-12.92 -184.2,-33.42 -199.51,-94.12zm246.1 -290.58c-5.82,12.15 0.54,7.63 2.29,19.96 -39.78,1.77 -81.66,0.33 -122.41,0.2 -39.74,-0.12 -83.99,6.22 -123.12,4.31 -1.64,-9.57 0.26,-9.71 -3.05,-18.81 6.64,-38.65 62.44,-61.79 94,-70.8 26.02,-7.43 84.97,-24.93 106.88,-24.93 25.63,42.03 24.14,13.37 33.12,42.47 4.87,15.79 9.76,31.79 12.3,47.59z',
            fillColor: colorLine,
            fillOpacity: 1,
            scale: 0.03,
            rotation: 270,
        };

        const lineSymbol = {
            path: 'M30,15V30h0L15,15,0,30V15L15,0Z',
            fillColor: '#FFFFFF',
            fillOpacity: 1,
            strokeOpacity: 0,
            scale: 0.3,
            anchor: new google.maps.Point(15, 15),
        };

        const path = value.map((item: RouteMapMarkerData) => {
            return {
                lat: item.coordinates.lat,
                lng: item.coordinates.lng,
            };
        });

        const polyline = new google.maps.Polyline({
            path: path,
            icons: [
                {
                    icon: lineSymbol,
                    repeat: '40px',
                },
            ],
            geodesic: true,
            strokeColor: colorLine,
            strokeOpacity: 1.0,
            strokeWeight: 10,
        });

        const polylineVehicle = new google.maps.Polyline({
            path: path,
            icons: [
                {
                    icon: Icon,
                    offset: '100%',
                },
            ],
            geodesic: true,
            strokeColor: colorLine,
            strokeOpacity: 0,
            strokeWeight: 0,
        });

        this.animateMotorcycle(polylineVehicle);
        polyline.setMap(this.map);
        polylineVehicle.setMap(this.map);

        this.polyline.push(polyline);
        this.polyline.push(polylineVehicle);
    }

    /**
     * Creates a motorcycle animation on the path connecting the markers
     * @param line : google.maps.Polyline - The path connecting to points
     */
    private animateMotorcycle(line: google.maps.Polyline): void {
        let count = 0;
        setInterval(() => {
            count = (count + 1) % 200;

            const icons = line.get('icons');
            icons[0].offset = count / 2 + '%';
            line.set('icons', icons);
        }, this.animationTimer());
    }

    /**
     * Compute the number of faces on the route multiplied by 5 to get the time in milliseconds for the motorcycle animation
     * @returns number - The time in milliseconds for the motorcycle animation
     */
    private animationTimer(): number {
        let faces = 0;

        this.markerLocations.forEach((element) => {
            faces += (element?.routeFaces?.length || 1) * 5;
        });
        return faces;
    }

    /**
     * Calculate the correct zoom and position to fit all the markers.
     * @param markers : google.maps.Marker[] - The markers of the map.
     */
    private fitMap(markers: google.maps.Marker[]): void {
        if (markers.length === 0 || !this.map) {
            return;
        }

        const bounds = new google.maps.LatLngBounds();
        markers.forEach((marker) => {
            bounds.extend(marker.getPosition()!);
        });

        this.map.fitBounds(bounds);
    }

    /**
     * Clear the markers and lines of the map
     */
    private clearAllMarkersAndPolylines(): void {
        this.polyline.forEach((line) => line.setMap(null));
        this.markers.forEach((marker) => marker.setMap(null));

        this.polyline = [];
        this.markers = [];
    }
}
