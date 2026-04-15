/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import {
    AfterViewInit,
    Component,
    ElementRef,
    EventEmitter,
    HostListener,
    Input,
    NgZone,
    OnChanges,
    OnDestroy,
    OnInit,
    Output,
    SimpleChanges,
    viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
    latLongCountries,
    MAP_DARK_STYLE,
    MAP_WITHOUT_POI,
    Ubication,
} from '@invian/components/google-map/google-map.model';
import { LoaderService } from '@invian/components/google-map/loader.service';
import { TranslateModule } from '@ngx-translate/core';
import { ThemeService } from '@shared/services/theme.service';
import { cloneDeep, set, throttle } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'invian-google-map',
    templateUrl: './google-map.component.html',
    imports: [NgClass, MatButtonModule, MatIconModule, MatTooltipModule, TranslateModule],
})
export class InvianGoogleMapComponent implements OnInit, OnChanges, AfterViewInit, OnDestroy {
    private currentMapOptions?: google.maps.MapOptions;
    private map?: google.maps.Map;
    private marker?: google.maps.Marker;
    private onDestroy = new Subject<void>();

    private handleZoom = throttle((event: WheelEvent) => {
        const currentZoom = this.map?.getZoom();
        const maxZoom = this.mapOptions?.maxZoom ?? 19;
        const minZoom = this.mapOptions?.minZoom ?? 13;

        if (!currentZoom) return;
        if (event.deltaY > 0 && currentZoom >= minZoom) {
            //Scroll down
            if (this.currentMapOptions)
                this.currentMapOptions = cloneDeep(set(this.currentMapOptions, 'zoom', currentZoom - 1));
            this.map?.setZoom(currentZoom - 1);
        } else if (event.deltaY < 0 && currentZoom <= maxZoom) {
            //Scroll up
            if (this.currentMapOptions)
                this.currentMapOptions = cloneDeep(set(this.currentMapOptions, 'zoom', currentZoom + 1));
            this.map?.setZoom(currentZoom + 1);
        }
    }, 200);

    public poiActive = false;

    @Input() countryCode?: string;
    @Input() latitude = 0;
    @Input() longitude = 0;
    @Input() disabled = false;
    @Input() mapOptions?: google.maps.MapOptions;
    @Input() zoom = 8;
    @Input() draggable = true;

    @Output() mapClick = new EventEmitter<Ubication>();

    @HostListener('wheel', ['$event'])
    handleScroll = (event: WheelEvent) => {
        event.preventDefault();
        this.handleZoom(event);
    };

    protected mapElement = viewChild<ElementRef>('map');

    /**
     * Constructor
     */
    constructor(
        private themeService: ThemeService,
        private loaderService: LoaderService,
        private ngZone: NgZone
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges): void {
        if (!this.map || !this.marker) {
            return;
        }

        if (changes['countryCode'] && changes['countryCode'].currentValue && !changes['countryCode'].firstChange) {
            const latLang = latLongCountries[changes['countryCode'].currentValue];
            if (!latLang) return;

            this.latitude = latLang.latitude;
            this.longitude = latLang.longitude;

            this.moveMarkerAndMap(latLang.latitude, latLang.longitude);
        }

        if (
            changes['latitude'] &&
            changes['longitude'] &&
            !changes['latitude'].firstChange &&
            !changes['longitude'].firstChange
        ) {
            this.moveMarkerAndMap(changes['latitude'].currentValue, changes['longitude'].currentValue);
            return;
        }

        if (changes['latitude']) {
            this.moveMarkerAndMap(changes['latitude'].currentValue, this.longitude);
        }

        if (changes['longitude']) {
            this.moveMarkerAndMap(this.latitude, changes['longitude'].currentValue);
        }
    }

    ngOnInit(): void {
        if (this.countryCode) {
            const latLang = latLongCountries[this.countryCode];
            if (latLang) {
                this.latitude = latLang.latitude;
                this.longitude = latLang.longitude;
            }
        }
    }

    ngAfterViewInit(): void {
        this.loaderService.load().then(() => {
            this.initMap();
        });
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
     * Keep longitude inside [-180, 180] to avoid unwrapped values while dragging.
     */
    private normalizeLongitude(longitude: number): number {
        return ((((longitude + 180) % 360) + 360) % 360) - 180;
    }

    /**
     * Emit the current location of the marker
     */
    private emitLocation(): void {
        if (!this.marker) {
            return;
        }
        const latLng = this.marker.getPosition();

        if (!latLng) {
            return;
        }

        const location: Ubication = {
            latitude: latLng.lat(),
            longitude: this.normalizeLongitude(latLng.lng()),
        };

        this.ngZone.run(() => {
            this.mapClick.emit(location);
        });
    }

    /**
     * Initialize the map and the marker, and add the listeners to dragend, iddle,
     * click and center_changed events. Also, add subscription to themeChange event.
     */
    private initMap(): void {
        if (this.mapElement() === undefined) {
            return;
        }

        const latLng = new google.maps.LatLng(this.latitude, this.longitude);

        const mapOptions = {
            // changeable options
            disableDoubleClickZoom: true,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
            maxZoom: 19,
            minZoom: 13,
            ...this.mapOptions,
            // non-changeable options
            center: latLng,
            zoom: this.zoom,
            scrollwheel: false,
            styles: this.themeService.isDarkTheme ? MAP_WITHOUT_POI.concat(MAP_DARK_STYLE) : MAP_WITHOUT_POI,
        };
        this.currentMapOptions = mapOptions;
        this.map = new google.maps.Map(this.mapElement()?.nativeElement as HTMLElement, mapOptions);

        this.marker = new google.maps.Marker({
            position: latLng,
            map: this.map,
            draggable: false,
        });

        google.maps.event.addListener(this.marker, 'dragend', () => {
            this.emitLocation();
        });

        google.maps.event.addListener(this.map, 'click', (event: google.maps.MapMouseEvent) => {
            if (!this.marker || !event.latLng) {
                return;
            }

            this.marker.setPosition(
                new google.maps.LatLng(event.latLng.lat(), this.normalizeLongitude(event.latLng.lng()))
            );

            this.emitLocation();
        });

        if (this.draggable) {
            // Update the marker position when the map is dragged
            this.map.addListener('drag', () => {
                const latLng = this.map?.getCenter();

                if (!latLng) return;

                this.marker?.setPosition(new google.maps.LatLng(latLng.lat(), this.normalizeLongitude(latLng.lng())));
            });
        }

        this.map.addListener('dragend', () => {
            this.emitLocation();
        });

        this.themeService.themeChange.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            if (!this.map) {
                return;
            }

            this.map.set('styles', this.themeService.isDarkTheme ? MAP_DARK_STYLE : []);
        });
    }

    /**
     * Move marker and map to the given latitude and longitude
     * @param latitude : number - Latitude of the marker
     * @param longitude : number - Longitude of the marker
     * @returns
     */
    private moveMarkerAndMap(latitude: number, longitude: number): void {
        if (!this.map || !this.marker) {
            return;
        }

        const latLng = new google.maps.LatLng(latitude, longitude);
        this.map.panTo(latLng);
        this.marker.setPosition(latLng);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Toggles the points of interest (POI) on the Google Map.
     * @param $event - The event object.
     * @returns void
     */
    public togglePOI($event: any): void {
        $event.stopPropagation();
        if (!this.map) {
            return;
        }

        this.poiActive = !this.poiActive;
        let styles = [];

        if (this.poiActive) {
            styles = this.themeService.isDarkTheme ? MAP_DARK_STYLE : [];
        } else {
            styles = this.themeService.isDarkTheme ? MAP_WITHOUT_POI.concat(MAP_DARK_STYLE) : MAP_WITHOUT_POI;
        }

        this.map!.set('styles', styles);
    }
}
