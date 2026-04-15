/* eslint-disable @typescript-eslint/no-explicit-any */
import {
    Component,
    EventEmitter,
    Input,
    OnChanges,
    OnDestroy,
    OnInit,
    Output,
    SimpleChanges,
    ViewChild,
    ViewContainerRef,
} from '@angular/core';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MarkerClusterer } from '@googlemaps/markerclusterer';
import { AvailabilityType } from '@invian/components/availability/availability-progress/availability.model';
import {
    InfoWindowData,
    MAP_DARK_STYLE,
    MAP_WITHOUT_POI,
    latLongCountries,
} from '@invian/components/google-map/google-map.model';
import { InfoWindowComponent } from '@invian/components/google-map/invian-units-map/info-window/info-window.component';
import { MapSelectedFacesService } from '@invian/components/google-map/invian-units-map/map-selected-faces.service';
import { LoaderService } from '@invian/components/google-map/loader.service';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { PaginatedResponse } from '@shared/models/response.models';
import { GeneralService } from '@shared/services/general.service';
import { ProfileService } from '@shared/services/profile.service';
import { ThemeService } from '@shared/services/theme.service';
import { debounce } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

import { groupBySorted } from './invian-units-map.helper';

@Component({
    selector: 'invian-units-map',
    templateUrl: './invian-units-map.component.html',
    imports: [MatButtonModule, MatIconModule, MatBadgeModule, MatTooltipModule, MatMenuModule, TranslateModule],
})
export class InvianUnitsMapComponent implements OnInit, OnChanges, OnDestroy {
    private allUnitsFounded = false;
    private drawingManager!: google.maps.drawing.DrawingManager;
    private infoWindow!: google.maps.InfoWindow;
    private infoWindowsOpened?: number;
    private latitude = 0;
    private longitude = 0;
    private map?: google.maps.Map;
    private markerWithInfoWindowOpened?: google.maps.Marker;
    private markersSelected = new Set<google.maps.Marker>();
    private onDestroy = new Subject<void>();
    private thresholdDistance = 350;

    @Input() availabilityType?: AvailabilityType = AvailabilityType.PARTIAL;
    /**
     *  Formatter of the result of the services response. It is important to transform the result
     * to the Face model.
     * Requiered fields:
     *       type_face: FaceType,
     *       id: number,
     *       unit: Unit,
     *       campaign: {
     *           id: number,
     *       },
     */
    @Input() formatterToFace: (row: any) => Face = (row: Face) => row;
    @Input() infoWindowsSettings?: InfoWindowData;
    @Input() loading = false;
    @Input() mapOptions?: google.maps.MapOptions;
    @Input() reload = new Subject<boolean>();
    @Input() selectableFaces = '1';
    @Input() serviceParams!: ServiceParams;
    @Output() resultLength = new EventEmitter<number>();
    @Output() selectFaces = new EventEmitter<Face[]>();
    @Output() changeLockStatus = new EventEmitter<Record<number, boolean>>();
    @ViewChild('infoWindowTemplate', { read: ViewContainerRef }) infoWindowTemplate!: ViewContainerRef;
    @ViewChild(MatMenuTrigger) matMenuTrigger!: MatMenuTrigger;

    countryCode?: string;
    getNearestUnitDebounce = debounce(this.getNearestUnits, 500, {
        trailing: true,
        leading: false,
    });
    markerSymbolDefault: google.maps.Symbol = {
        path: '',
    };
    public markers?: google.maps.Marker[];
    selectedFaces: Face[] = [];

    private pagination: {
        offset: number;
        limit: number;
    } = {
        offset: 1,
        limit: 100,
    };

    constructor(
        private themeService: ThemeService,
        private loaderService: LoaderService,
        private mapSelectedFaces: MapSelectedFacesService,
        private generalService: GeneralService,
        private profileService: ProfileService
    ) {
        this.countryCode = this.profileService.profile.client?.country!.abbr ?? '';
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['serviceParams']?.currentValue && !changes['serviceParams']?.firstChange) {
            this.getNearestUnits(this.latitude, this.longitude, true);
        }

        if (changes['availabilityType']?.currentValue && !changes['availabilityType']?.firstChange) {
            if (this.infoWindowsOpened) {
                this.infoWindow.close();
                this.infoWindowTemplate.clear();
                this.infoWindowsOpened = undefined;
            }
        }
    }

    ngOnInit(): void {
        const latLong = latLongCountries[this.countryCode ?? 'PE'];

        if (latLong) {
            this.latitude = latLong.latitude;
            this.longitude = latLong.longitude;
        }

        this.loaderService.load().then(() => {
            this.initInfoWindow();
            this.initMap();
        });

        this.mapSelectedFaces.selectedFaces$.pipe(takeUntil(this.onDestroy)).subscribe((faces: any) => {
            this.selectFaces.emit(faces);
            this.selectedFaces = faces;
            // Optimizes this part. The objetive is to change the color of the markers when the user unselect markers
            // using the button on the left top corner of the map
            this.markers?.forEach((marker) => {
                const faces = marker.get('data') as Face[];
                if (faces.some((face) => this.mapSelectedFaces.isSelected(face))) {
                    marker.setIcon({
                        ...this.markerSymbolDefault,
                        fillColor: '#00C875',
                    });
                } else {
                    marker.setIcon(this.markerSymbolDefault);
                }
            });
            //If user clicked on the button of the info windows
            if (this.infoWindowsOpened && this.markerWithInfoWindowOpened) {
                if (!this.markersSelected.has(this.markerWithInfoWindowOpened)) {
                    this.markerWithInfoWindowOpened.setIcon({
                        ...this.markerSymbolDefault,
                        fillColor: '#00C875',
                    });

                    this.markersSelected.add(this.markerWithInfoWindowOpened);
                } else {
                    const faces = this.markerWithInfoWindowOpened.get('data') as Face[];
                    if (faces.some((face) => this.mapSelectedFaces.isSelected(face))) return;
                    this.markerWithInfoWindowOpened.setIcon(this.markerSymbolDefault);
                    this.markersSelected.delete(this.markerWithInfoWindowOpened);
                }
            }
        });

        this.reload.pipe(takeUntil(this.onDestroy)).subscribe((reload) => {
            for (const marker of Array.from(this.markersSelected.values())) {
                marker.setIcon(this.markerSymbolDefault);
            }

            this.markersSelected.clear();
            this.mapSelectedFaces.clearSelectedFaces();
            if (reload) this.getNearestUnits(this.latitude, this.longitude, true);
        });
    }

    ngOnDestroy(): void {
        // Unsubscribe from all subscriptions
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    /**
     * Retrieves the nearest units to a given latitude and longitude and generates markers for them on a map.
     * @param lat The latitude of the reference point.
     * @param lng The longitude of the reference point.
     * @param fitMap Whether to fit the map to the generated markers.
     */
    getNearestUnits(lat: number, lng: number, fitMap: boolean): void {
        if (this.loading) return;

        this.generalService
            .getService<any>(this.serviceParams.route, {
                reference_point: [lat, lng],
                ...this.serviceParams.params,
                sort: {
                    distance: SortDirection.ASC,
                },
                limit: this.pagination.limit,
                offset: this.pagination.offset,
            })
            .subscribe((res) => {
                this.handleGetNearestUnits(res, { fitMap, lat, lng });
            });
    }

    private handleGetNearestUnits(
        response: PaginatedResponse,
        { fitMap = true, lat = this.latitude, lng = this.longitude }
    ): void {
        const faces: Face[] = response.data!.map((face: any) => this.formatterToFace(face));
        const facesGroupedByUnitId = groupBySorted(faces, 'unit.id');

        this.resultLength.emit(response.meta?.total ?? faces.length);

        if (response.meta?.total > this.pagination.limit || faces.length > this.pagination.limit) {
            const lastKey = Array.from(facesGroupedByUnitId.keys()).pop();
            if (lastKey) {
                facesGroupedByUnitId.delete(lastKey);
            }
        } else {
            this.allUnitsFounded = true;
        }

        if (this.markers && this.markers?.length > 0) {
            this.markers.forEach((marker) => marker.setMap(null));
        }

        if (response.data.length === 0) {
            this.markers = [];
            this.loading = false;

            return;
        }

        this.thresholdDistance = this.computeThresholdDistance(Array.from(facesGroupedByUnitId.values()), lat, lng);

        this.markers = this.generateMarkers(facesGroupedByUnitId);
        new MarkerClusterer({ markers: this.markers, map: this.map });

        if (fitMap) this.fitMap(this.markers);
        this.loading = false;
    }

    unselect(face: Face): void {
        this.mapSelectedFaces.unselectFace(face);
    }

    /**
     * Checks if a given point is inside a polyline defined by an array of LatLng points.
     * @param lat The latitude of the point to check.
     * @param lng The longitude of the point to check.
     * @param points An array of LatLng points defining the polyline.
     * @returns A boolean indicating whether the point is inside the polyline.
     */
    private checkIfPointIsInPolyline(
        lat: number | undefined,
        lng: number | undefined,
        points: google.maps.LatLng[]
    ): boolean {
        if (!lat || !lng) {
            return false;
        }

        const polygon = new google.maps.Polygon({ paths: points });
        return google.maps.geometry.poly.containsLocation(new google.maps.LatLng(lat, lng), polygon);
    }

    /**
     * Check if there is a rectangle selection, check lat and lang are not null and check if the point is in the rectangle.
     * @param lat : number - The latitude of the marker.
     * @param lng : number - The longitude of the marker.
     * @param rectangle : google.maps.Rectangle | null - The rectangle selection.
     * @returns boolean - True if the point is in the rectangle, false otherwise.
     */
    private checkIfPointIsInRectangle(lat?: number, lng?: number, rectangle?: google.maps.Rectangle): boolean {
        if (!lat || !lng) {
            return false;
        }
        return (rectangle && this.isPointInRectangle(lat, lng, rectangle.getBounds())) ?? false;
    }

    /**
     * Computes the threshold distance between the center point and the furthest unit on the map.
     * @param faces - The faces of the units on the map.
     * @param centerLat - The latitude of the center point.
     * @param centerLng - The longitude of the center point.
     * @returns The threshold distance between the center point and the furthest unit on the map.
     */
    private computeThresholdDistance(faces: Face[][], centerLat: number, centerLng: number): number {
        const centerlatLng = new google.maps.LatLng(centerLat, centerLng);
        const [furthestLat, furthestLng] = faces[faces.length - 1][0].unit?.coordinates as number[];

        const furthestUnitLatLang = new google.maps.LatLng(furthestLat, furthestLng);
        return google.maps.geometry.spherical.computeDistanceBetween(centerlatLng, furthestUnitLatLang);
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
     * Generates an array of Google Maps markers based on the provided unit faces.
     * @param unitFaces - A dictionary of unit faces, where each key is a unit ID and each value is an array of faces associated with that unit.
     * @returns An array of Google Maps markers.
     */
    private generateMarkers(unitFaces: Map<string, Face[]>): google.maps.Marker[] {
        const markers: google.maps.Marker[] = [];

        Array.from(unitFaces.values()).forEach((faces) => {
            const [lat, lng] = faces[0].unit!.coordinates! as number[];

            const icon = this.selectedFaces.some((face) => face.unit!.id === faces[0].unit!.id)
                ? {
                      ...this.markerSymbolDefault,
                      fillColor: '#00C875',
                  }
                : this.markerSymbolDefault;

            const marker = new google.maps.Marker({
                position: new google.maps.LatLng(lat, lng),
                map: this.map,
                title: faces[0].unit!.name,
                label: faces.length.toString(),
                icon: icon,
            });

            marker.set('data', faces);

            marker.addListener('click', () => {
                this.openInfoWindows(marker);
            });

            markers.push(marker);
        });

        return markers;
    }

    /**
     * Handles the selection of a marker on the map.
     * @param marker - The selected marker.
     * @returns void
     */
    private handleMarkerSelection(marker: google.maps.Marker): void {
        const faces = marker.get('data') as Face[];

        this.mapSelectedFaces.handleFaceSelection(faces.slice(0, Number(this.selectableFaces)));

        if (!this.markersSelected.has(marker)) {
            marker.setIcon({
                ...this.markerSymbolDefault,
                fillColor: '#00C875',
            });

            this.markersSelected.add(marker);
        } else {
            marker.setIcon(this.markerSymbolDefault);
            this.markersSelected.delete(marker);
        }
    }

    /**
     * Initialize the drawing manager and add the listeners to the rectanglecomplete and overlaycomplete events.
     */
    private initDrawingManager() {
        if (!this.map) return;

        this.drawingManager = new google.maps.drawing.DrawingManager({
            drawingMode: null,
            drawingControl: true,
            drawingControlOptions: {
                position: google.maps.ControlPosition.TOP_CENTER,
                drawingModes: [google.maps.drawing.OverlayType.RECTANGLE, google.maps.drawing.OverlayType.POLYLINE],
            },
        });
        this.drawingManager.setMap(this.map);
        google.maps.event.addListener(this.drawingManager, 'drawingmode_changed', () => {
            if (this.drawingManager.getDrawingMode() !== null && this.infoWindowsOpened) {
                this.infoWindow.close();
                this.infoWindowTemplate.clear();
                this.infoWindowsOpened = undefined;
            }
        });

        google.maps.event.addListener(
            this.drawingManager,
            'overlaycomplete',
            (event: google.maps.drawing.OverlayCompleteEvent) => {
                if (event.type === google.maps.drawing.OverlayType.RECTANGLE) {
                    const newRectangle = event.overlay as google.maps.Rectangle;

                    this.markers?.forEach((marker) => {
                        const lat = marker.getPosition()?.lat();
                        const lng = marker.getPosition()?.lng();
                        if (this.checkIfPointIsInRectangle(lat, lng, newRectangle)) {
                            this.handleMarkerSelection(marker);
                        }
                    });

                    newRectangle.setMap(null);
                }

                if (event.type === google.maps.drawing.OverlayType.POLYLINE) {
                    const polyline = event.overlay as google.maps.Polyline;
                    const path = polyline.getPath();
                    const points: google.maps.LatLng[] = [];

                    path.forEach((point) => {
                        points.push(point);
                    });

                    this.markers?.forEach((marker) => {
                        const lat = marker.getPosition()?.lat();
                        const lng = marker.getPosition()?.lng();

                        if (this.checkIfPointIsInPolyline(lat, lng, points)) {
                            this.handleMarkerSelection(marker);
                        }
                    });

                    polyline.setMap(null);
                }
            }
        );
    }

    /**
     * Initialize the info window.
     */
    private initInfoWindow(): void {
        this.infoWindow = new google.maps.InfoWindow();
    }

    /**
     * Initialize the map with all the markers, the zoom, the drawing manager
     * and the theme observer.
     */
    private initMap(): void {
        this.markerSymbolDefault = {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 17,
            fillColor: '#FFFFFF',
            fillOpacity: 1,
            strokeWeight: 1,
            strokeColor: '#FFFFFF',
        };

        const latLng = new google.maps.LatLng(this.latitude, this.longitude);

        const mapOptions: google.maps.MapOptions = {
            // changeable options
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
            ...this.mapOptions,
            // non-changeable options
            center: latLng,
            zoom: 17,
            styles: this.themeService.isDarkTheme ? MAP_WITHOUT_POI.concat(MAP_DARK_STYLE) : MAP_WITHOUT_POI,
        };

        this.map = new google.maps.Map(document.getElementById('map') as HTMLElement, mapOptions);

        this.map.addListener('drag', () => {
            if (this.allUnitsFounded) return;
            const currentlatLng = this.map?.getCenter();
            if (!currentlatLng) return;

            const previoustlatLng = new google.maps.LatLng(this.latitude, this.longitude);
            const distance = google.maps.geometry.spherical.computeDistanceBetween(previoustlatLng, currentlatLng);

            if (distance > this.thresholdDistance) {
                this.getNearestUnitDebounce(currentlatLng.lat(), currentlatLng.lng(), false);
                this.latitude = currentlatLng.lat();
                this.longitude = currentlatLng.lng();
            }
        });

        if (!this.infoWindowsSettings?.readonly) {
            this.initDrawingManager();
        }

        this.themeService.themeChange.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            if (!this.map) {
                return;
            }
            this.map.set('styles', this.themeService.isDarkTheme ? MAP_DARK_STYLE : []);
        });

        this.getNearestUnits(this.latitude, this.longitude, true);
    }

    /**
     * Check if the point is in the rectangle selection.
     * @param lat : number - The latitude of the marker.
     * @param lng : number - The longitude of the marker.
     * @param bounds : google.maps.LatLngBounds | null - The bounds of the rectangle.
     * @returns
     */
    private isPointInRectangle(lat: number, lng: number, bounds: google.maps.LatLngBounds | null): boolean {
        if (!bounds) {
            return false;
        }
        const sw = bounds.getSouthWest();
        const ne = bounds.getNorthEast();

        return lat >= sw.lat() && lat <= ne.lat() && lng >= sw.lng() && lng <= ne.lng();
    }

    /**
     * Opens an info window for the given marker, displaying information about the associated face(s).
     * If the info window is already open for the same unit, it will be closed instead.
     * @param marker - The marker for which to open the info window.
     */
    private openInfoWindows(marker: google.maps.Marker) {
        if (this.infoWindowsOpened && this.infoWindowsOpened === marker.get('data')[0].unit?.id) {
            this.infoWindowsOpened = undefined;
            this.infoWindow.close();
            this.infoWindowTemplate.clear();
            return;
        }

        const el = this.infoWindowTemplate.createComponent(InfoWindowComponent);

        el.instance.faces = marker.get('data');
        el.instance.type = this.infoWindowsSettings?.type ?? 'assigned';
        el.instance.readonly = this.infoWindowsSettings?.readonly ?? false;
        el.instance.startDate =
            this.infoWindowsSettings?.rangeDatesAvailability?.start ?? Dates.format(new Date(), DateFormat.DATETIME_01);
        el.instance.endDate =
            this.infoWindowsSettings?.rangeDatesAvailability?.end ?? Dates.format(new Date(), DateFormat.DATETIME_01);
        el.instance.showAvailability = this.infoWindowsSettings?.showAvailability ?? true;
        el.instance.showLock = this.infoWindowsSettings?.showLock ?? false;
        el.instance.availabilityType = this.availabilityType ?? AvailabilityType.PARTIAL;

        el.instance.changeLockStatus.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            this.changeLockStatus.emit(value);
        });

        el.instance.id = this.infoWindowsSettings?.id;

        this.infoWindow.setContent(el.location.nativeElement);
        this.infoWindow.open(this.map, marker);

        this.infoWindow.addListener('closeclick', () => {
            this.infoWindowsOpened = undefined;
            this.infoWindowTemplate.clear();
        });
        this.markerWithInfoWindowOpened = marker;
        this.infoWindowsOpened = marker.get('data')[0].unit?.id;
    }

    /**
     * Unselect all the markers selected.
     */
    public unselectAll(): void {
        for (const marker of Array.from(this.markersSelected.values())) {
            marker.setIcon(this.markerSymbolDefault);
        }

        this.markersSelected.clear();
        this.mapSelectedFaces.clearSelectedFaces();

        this.infoWindow.close();
        this.infoWindowTemplate.clear();
        this.infoWindowsOpened = undefined;
        this.markerWithInfoWindowOpened = undefined;
    }
}
