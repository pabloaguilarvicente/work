import { NgClass, NgStyle } from '@angular/common';
import { Component, ElementRef, EventEmitter, OnInit, Output, ViewChild } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianBaseUrlPipe } from '@invian/pipes/base-url/base-url.pipe';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import {
    LimitedPagination,
    SelectionProofChecking,
} from '@modules/admin/apps/pop_old/proofs/checking/checking.component';
import { CheckingLicence, ProofImage } from '@modules/admin/apps/pop_old/proofs/checking/proof-checking.model';
import { ProofCheckingService } from '@modules/admin/apps/pop_old/proofs/checking/proof-checking.service';
import { Template } from '@modules/admin/settings/general/templates/templates.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ServiceId } from '@shared/models/services.model';
import { cloneDeep, get, isNull, set } from 'lodash-es';

@Component({
    selector: 'pop-v1-proofs-checking-units',
    templateUrl: './units.component.html',
    imports: [
        NgClass,
        NgStyle,
        MatIconModule,
        MatTooltipModule,
        MatExpansionModule,
        MatCardModule,
        TranslateModule,
        InvianFilterSimpleMenusComponent,
        InvianFilterDateComponent,
        InvianBaseUrlPipe,
        InvianDatesPipe,
        InvianTimeAgoPipe,
    ],
})
export class UnitsComponent implements OnInit {
    private licenceImagesMap = new Map<number, ProofImage[]>();
    /**
     * Map to store the current offset of the images of each licence and the total of images
     * key: licence id
     * value: LimitedPagination
     */
    private licenceImagesPaginationMap: Map<number, LimitedPagination> = new Map<number, LimitedPagination>();
    private observer?: IntersectionObserver;
    private previousHoursSelected: number[] = [];

    @Output() rangeDateChange: EventEmitter<DateRange<Date> | null> = new EventEmitter<DateRange<Date> | null>();
    @Output() selectedImagesChange: EventEmitter<SelectionProofChecking> = new EventEmitter<SelectionProofChecking>();
    @Output() templateChange: EventEmitter<number | null> = new EventEmitter<number | null>();
    @ViewChild('scrollTrigger', {
        static: false,
    })
    scrollTrigger!: ElementRef;

    public activeLicence: CheckingLicence | null = null;
    public dataSource: CheckingLicence[] = [];
    public formGroup: FormGroup;
    public hoursSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'value',
        },
        dataSource: [
            { key: 24, value: 'day.all_day' },
            { key: 0, value: '00:00 am' },
            { key: 1, value: '01:00 am' },
            { key: 2, value: '02:00 am' },
            { key: 3, value: '03:00 am' },
            { key: 4, value: '04:00 am' },
            { key: 5, value: '05:00 am' },
            { key: 6, value: '06:00 am' },
            { key: 7, value: '07:00 am' },
            { key: 8, value: '08:00 am' },
            { key: 9, value: '09:00 am' },
            { key: 10, value: '10:00 am' },
            { key: 11, value: '11:00 am' },
            { key: 12, value: '12:00 pm' },
            { key: 13, value: '01:00 pm' },
            { key: 14, value: '02:00 pm' },
            { key: 15, value: '03:00 pm' },
            { key: 16, value: '04:00 pm' },
            { key: 17, value: '05:00 pm' },
            { key: 18, value: '06:00 pm' },
            { key: 19, value: '07:00 pm' },
            { key: 20, value: '08:00 pm' },
            { key: 21, value: '09:00 pm' },
            { key: 22, value: '10:00 pm' },
            { key: 23, value: '11:00 pm' },
        ],
    };
    public images: ProofImage[] = [];
    public licenceSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => `${row.unit.name} | ${row.face.type_face.name}`,
        },
        serviceParams: {
            route: 'checking/licences',
            params: {
                fields: ['id', 'unit', 'face'],
                contains: { fields: ['name'] },
                sort: { id: SortDirection.DESC },
            },
        },
    };
    public params: QueryParams = {
        show_counts: false,
        contains: { fields: ['unit.name'] },
        paginate: false,
        ranges: {
            start: `${Dates.format(new Date(), DateFormat.DATE_01)}`,
            end: `${Dates.format(new Date(), DateFormat.DATE_01)}`,
        },
    };

    public columnsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'key',
        },
        dataSource: [{ key: 1 }, { key: 2 }, { key: 3 }, { key: 4 }, { key: 5 }, { key: 6 }],
    };

    /**
     * Active licence id.
     * There can be only one expanded panel at a time
     */
    public resultLength: Map<number, number> = new Map<number, number>();
    /**
     * Map to store the selected images
     * key: image id
     * value: ProofImage
     */
    public selectedImages: Map<number, ProofImage> = new Map<number, ProofImage>();
    public templateSelector: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row) => `${this.translateService.instant('instructions.label')}: ${row.instructions}`,
            settings: {
                image: {
                    value: 'options.preview_images[0].path',
                    hidden: (row: Template | null) => !get(row, 'options.preview_images[0].path'),
                },
            },
        },
        serviceParams: {
            route: 'templates',
            params: {
                fields: ['id', 'name', 'reference', 'file_types', 'options', 'instructions'],
                contains: { fields: ['name'] },
                sort: { id: SortDirection.DESC },
                default: true,
                services: [ServiceId.CHECKING],
            },
        },
    };
    public imagesLoading = false;

    /**
     * Constructor
     */
    constructor(
        private translateService: TranslateService,
        private proofChecking: ProofCheckingService
    ) {
        this.formGroup = new FormGroup({
            templates: new FormControl(null),
            hours: new FormControl(null),
            columns: new FormControl(4),
            licences: new FormControl(null),
        });

        this.formGroup.controls['hours'].valueChanges.subscribe((value: number[] | null) => {
            if (isNull(value)) {
                this.previousHoursSelected = [];
                return;
            }

            if (value.includes(24) && !this.previousHoursSelected.includes(24)) {
                this.previousHoursSelected = value;
                setTimeout(() => {
                    this.formGroup.controls['hours'].setValue(
                        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24],
                        {
                            emitEvent: false,
                        }
                    );
                    this.formGroup.controls['hours'].updateValueAndValidity();
                });
                return;
            }

            if (value.includes(24) && value.length <= 24) {
                this.previousHoursSelected = value.filter((hour) => hour !== 24);
                setTimeout(() => {
                    this.formGroup.controls['hours'].setValue(
                        value.filter((hour) => hour !== 24),
                        {
                            emitEvent: false,
                        }
                    );
                    this.formGroup.controls['hours'].updateValueAndValidity();
                });

                return;
            }

            if (!value.includes(24) && this.previousHoursSelected.includes(24)) {
                this.previousHoursSelected = value;
                setTimeout(() => {
                    this.formGroup.controls['hours'].setValue([], {
                        emitEvent: false,
                    });
                    this.formGroup.controls['hours'].updateValueAndValidity();
                });
                return;
            }
        });
    }

    ngOnInit(): void {
        this.getCheckingLicences();
    }

    // --------------------------------------------------------------------------------------------
    // @ Private methods
    // --------------------------------------------------------------------------------------------

    private getCheckingLicences(): void {
        if (!this.params['ranges'] || !this.params['licences'] || this.params['licences']?.length === 0) {
            return;
        }
        this.proofChecking.getCheckingLicences(this.params).subscribe((response) => {
            this.dataSource = response.data;
            this.selectedImages.clear();
            this.listenIntersection();
        });
    }

    private listenIntersection(): void {
        setTimeout(() => {
            if (!this.scrollTrigger) return;
            this.observer?.disconnect();
            this.observer = new IntersectionObserver(
                (entries) => {
                    if (entries[0].isIntersecting && this.activeLicence) {
                        const offset = this.licenceImagesPaginationMap.get(this.activeLicence.id)?.offset || 0;
                        const total = this.licenceImagesPaginationMap.get(this.activeLicence.id)?.total || 0;

                        if (offset * 20 > total) return;

                        this.getImages(this.activeLicence, offset + 1);
                    }
                },
                {
                    root: null,
                    rootMargin: '10px 0px 0px 0px',
                    threshold: 0,
                }
            );

            this.observer.observe(this.scrollTrigger.nativeElement);
        });
    }
    // --------------------------------------------------------------------------------------------
    // @ Public methods
    // --------------------------------------------------------------------------------------------

    public getImages(licence: CheckingLicence, requiredOffset = 1): void {
        if (licence.id !== this.activeLicence?.id) {
            this.images = [];
            this.activeLicence = licence;
        }
        if (
            this.licenceImagesMap.has(licence.id) &&
            requiredOffset <= this.licenceImagesPaginationMap.get(licence.id)!.offset
        ) {
            this.images = this.licenceImagesMap.get(licence.id)!;
            this.listenIntersection();
            return;
        }

        this.imagesLoading = true;

        const params = {
            licences: [licence.id],
            offset: requiredOffset,
            limit: 20,
            sort: { id: SortDirection.DESC },
            ranges: this.params['ranges'],
            arts: this.params['arts'],
        };

        this.proofChecking.getCheckingImages(params).subscribe({
            next: (response) => {
                this.resultLength.set(licence.id, response.meta.total);

                this.images.push(...response.data);

                this.imagesLoading = false;

                this.licenceImagesPaginationMap.set(licence.id, {
                    offset: requiredOffset,
                    total: response.meta.total,
                });

                this.licenceImagesMap.set(licence.id, this.images);
                this.listenIntersection();
            },
            error: () => {
                this.imagesLoading = false;
            },
        });
    }

    public onHourChange($event: number[] | null): void {
        this.params = cloneDeep(set(this.params, 'hours', $event));
        this.getCheckingLicences();
    }

    public onLicenceChange(licences: CheckingLicence[] | null): void {
        this.params = cloneDeep(
            set(
                this.params,
                'licences',
                licences?.map((licence) => licence.id)
            )
        );
        this.getCheckingLicences();
    }

    public onRangeDatesChange($event: DateRange<Date> | null): void {
        if (!$event) {
            this.params = cloneDeep(set(this.params, 'ranges', undefined));
        } else {
            this.params = cloneDeep(
                set(this.params, 'ranges', {
                    start: `${Dates.format($event.start, DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
                    end: `${Dates.format($event.end, DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
                })
            );
        }
        this.rangeDateChange.emit($event);
        this.getCheckingLicences();
    }

    public selectImage(image: ProofImage): void {
        if (this.selectedImages.has(image.id)) {
            this.selectedImages.delete(image.id);
        } else {
            this.selectedImages.set(image.id, image);
        }
        const images = Array.from(this.selectedImages.values()).filter(
            (img) => img.licence?.id === this.activeLicence?.id
        );

        this.selectedImagesChange.emit({
            licence: this.activeLicence!,
            images,
        });
    }
}
