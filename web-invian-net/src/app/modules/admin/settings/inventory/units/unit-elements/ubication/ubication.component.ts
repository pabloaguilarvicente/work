import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Ubication } from '@invian/components/google-map/google-map.model';
import { InvianGoogleMapComponent } from '@invian/components/google-map/invian-google-map/google-map.component';
import { Country } from '@invian/pipes/numbers/numbers.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { InvianValidators } from '@invian/validators/validators';
import { CitiesService } from '@modules/admin/settings/general/cities/cities.service';
import { FullFilled, Unit, UnitRequest } from '@modules/admin/settings/inventory/units/unit.model';
import { UnitsService } from '@modules/admin/settings/inventory/units/units.service';
import { TranslateModule } from '@ngx-translate/core';
import { CancelationService } from '@shared/services/cancelation.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'unit-ubication',
    templateUrl: './ubication.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianGoogleMapComponent,
    ],
})
export class UbicationComponent implements OnDestroy, OnChanges {
    private onDestroy = new Subject<void>();

    public countryCode?: string;
    public formGroup!: FormGroup;
    public isLoading = false;
    public latitude = -76.0;
    public longitude = -10.0;

    public mapOptions: google.maps.MapOptions = {
        minZoom: 2,
    };

    @Input() mode: 'create' | 'update' = 'create';
    @Input() unitId: number | null = null;

    @Output() goBack = new EventEmitter<boolean>();
    @Output() isFullfilled = new EventEmitter<FullFilled>();

    /**
     * Constructor
     */
    constructor(
        private formBuilder: FormBuilder,
        private unitsService: UnitsService,
        private invianMessages: InvianMessagesService,
        private citiesService: CitiesService,
        private cancelationService: CancelationService
    ) {
        this.formGroup = this.formBuilder.group({
            location: ['', [Validators.required, InvianValidators.googleMapsPointValidator()]],
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['unitId']?.currentValue) {
            this.getSelectedUnit();
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get the location of the unit
     */
    private getSelectedUnit(): void {
        this.isLoading = true;

        this.unitsService
            .getSelectedUnit()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((unit: Unit | null) => {
                if (unit && unit.coordinates) {
                    if (this.mode === 'create' && unit.city?.id) {
                        this.getCountry(unit.city.id);
                    }
                    [this.latitude, this.longitude] = unit.coordinates as number[];

                    this.isLoading = false;
                    this.formGroup.get('location')?.setValue(`${this.latitude}, ${this.longitude}`);
                    this.formGroup.markAsPristine();
                }
            });
    }

    /**
     * Get the country of the city
     * @param id : Id of the city
     */
    private getCountry(id: number) {
        const params = {
            fields: ['country'],
        };
        this.citiesService.get(id, params).subscribe({
            next: (response) => {
                this.countryCode = response.data?.country?.abbr ?? Country.PE.toString();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Add the unit to the database
     * @param unit : Body of the request to create the unit
     * @param integration : Integration selected
     * @param emit : If true, emit the event to go to the next step
     */
    public onCancelOrGoBack(): void {
        this.cancelationService
            .onCancel(true, this.formGroup.dirty, '/settings/inventory/units', () => {
                this.getSelectedUnit();
            })
            .subscribe((markAsPristine: boolean) => {
                if (markAsPristine) {
                    this.formGroup.markAsPristine();
                    this.goBack.emit(this.mode === 'create');
                }
            });
    }

    /**
     * Handle the event of the input to get coordinates
     */
    public onChangeUbication(event: Event) {
        const target = event.target as HTMLInputElement;
        const value = target.value;
        const [latitude, longitude] = value.split(',');
        this.latitude = Number(latitude);
        this.longitude = Number(longitude);
        this.formGroup.markAsDirty();
    }

    /**
     * Save the unit recently edited or create the unit and go to the next step
     * @param emit : If true, emit the event to go to the next step
     */
    public onSaveOrGoForward() {
        if (!this.unitId || this.formGroup.invalid || !this.formGroup.dirty) {
            return;
        }
        const params: Partial<UnitRequest> = {
            coordinates: [this.latitude, this.longitude],
        };

        this.formGroup.markAsPristine();

        this.unitsService.updateUnit(params, this.unitId).subscribe((response) => {
            this.isFullfilled.emit({
                unitCreated: response.data,
            });

            this.invianMessages.success(response.message);
        });
    }

    /**
     * Handle the event of the map component to get coordinates
     * @param ubication : Ubication of the unit
     */
    public onSetUbication(ubication: Ubication) {
        if (!ubication || !ubication.latitude || !ubication.longitude) {
            return;
        }

        const latitude = Number(ubication.latitude.toFixed(12));
        const longitude = Number(ubication.longitude.toFixed(12));

        if (latitude === this.latitude && longitude === this.longitude) {
            return;
        }

        const location = `${latitude}, ${longitude}`;

        this.formGroup.get('location')?.setValue(location);

        this.latitude = latitude;
        this.longitude = longitude;

        // If the ubication is different to the first ubication, mark the form as dirty
        this.formGroup.markAsDirty();
    }
}
