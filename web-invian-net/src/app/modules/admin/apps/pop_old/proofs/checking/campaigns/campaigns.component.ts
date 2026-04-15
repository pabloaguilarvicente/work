import { NgClass } from '@angular/common';
import { AfterViewInit, Component, ElementRef, EventEmitter, OnInit, Output, ViewChild } from '@angular/core';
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
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import {
    LimitedPagination,
    SelectionProofChecking,
} from '@modules/admin/apps/pop_old/proofs/checking/checking.component';
import { CheckingProofLicence, ProofImage } from '@modules/admin/apps/pop_old/proofs/checking/proof-checking.model';
import { ProofCheckingService } from '@modules/admin/apps/pop_old/proofs/checking/proof-checking.service';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { CampaignArt } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.model';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { Template } from '@modules/admin/settings/general/templates/templates.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ServiceId } from '@shared/models/services.model';
import { cloneDeep, get, set } from 'lodash-es';

@Component({
    selector: 'pop-v1-proofs-checking-campaigns',
    templateUrl: './campaigns.component.html',
    imports: [
        NgClass,
        MatIconModule,
        MatTooltipModule,
        MatExpansionModule,
        MatCardModule,
        TranslateModule,
        InvianFilterSimpleMenusComponent,
        InvianFilterDateComponent,
        InvianFileDecorationPipe,
        InvianBaseUrlPipe,
        InvianDatesPipe,
        InvianTimeAgoPipe,
    ],
})
export class CampaignsComponent implements OnInit, AfterViewInit {
    /**
     * Map to store the images of each licence
     * key: licence id
     * value: array of ProofImage
     */
    private licenceImagesMap: Map<number, ProofImage[]> = new Map<number, ProofImage[]>();
    /**
     * Map to store the current offset of the images of each licence and the total of images
     * key: licence id
     * value: LimitedPagination
     */
    private licenceImagesPaginationMap: Map<number, LimitedPagination> = new Map<number, LimitedPagination>();
    private observer?: IntersectionObserver;

    @Output() campaignChange: EventEmitter<Campaign | null> = new EventEmitter<Campaign | null>();
    @Output() selectedImagesChange: EventEmitter<SelectionProofChecking> = new EventEmitter<SelectionProofChecking>();
    @Output() templateChange: EventEmitter<number | null> = new EventEmitter<number | null>();
    @Output() rangeDateChange: EventEmitter<DateRange<Date> | null> = new EventEmitter<DateRange<Date> | null>();

    @ViewChild('scrollTrigger', {
        static: false,
    })
    scrollTrigger!: ElementRef;

    /**
     * Active licence id.
     * There can be only one expanded panel at a time
     */
    public activeLicence: CheckingProofLicence | null = null;
    public advertiserSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row: Advertiser | null) => {
                if (row?.is_agency) {
                    return this.translateService.instant('agency.media');
                } else {
                    return row?.agency
                        ? this.translateService.instant('by.label') + ' ' + row.agency?.name
                        : this.translateService.instant('advertiser.label');
                }
            },
            settings: {
                image: {
                    value: 'icon_url',
                    hidden: (row: Advertiser | null) => !row?.icon_url,
                },
                icon: {
                    value: (row: Advertiser | null) =>
                        row?.is_agency ? 'heroicons_outline:building-office' : 'heroicons_outline:user',
                    hidden: (row: Advertiser | null) => Boolean(row?.icon_url),
                },
            },
            tooltip: (row: Advertiser | null) =>
                !row?.enabled ? this.translateService.instant('advertiser.disabled.label') : null,
            disable: (row: Advertiser | null) => !row?.enabled,
        },
        serviceParams: {
            route: 'advertisers',
            params: {
                fields: ['id', 'name', 'icon_url', 'is_agency', 'agency', 'enabled'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: true,
                type: 'all',
            },
        },
    };
    public artsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'art.id',
            labels: (row) => row.art?.name + (row.art?.media_id ? ` (${row.art.media_id})` : ''),
            captions: (row) => this.translateService.instant(row.art?.type + '.label'),
            settings: {
                image: { value: 'art.path' },
            },
        },
        serviceParams: {
            route: 'campaigns/arts',
            params: {
                fields: ['id', 'art'],
                contains: { fields: ['name'] },
                sort: { id: SortDirection.DESC },
            },
        },
    };
    public campaignSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row: Campaign | null) => row?.name + (row?.contract_code ? ` (${row?.contract_code})` : ''),
            captions: (row: Campaign | null) => {
                if (!row?.start_date || !row?.finish_date) return '';

                return `${Dates.formatRange({
                    start: new Date(row.start_date + DateFormat.START_HOUR),
                    end: new Date(row.finish_date + DateFormat.END_HOUR),
                })} `;
            },
            status: (row: Campaign | null) => {
                if (!row?.start_date || !row?.finish_date) return null;

                const today = new Date();
                const start = new Date(row.start_date + DateFormat.START_HOUR);
                const end = new Date(row.finish_date + DateFormat.END_HOUR);

                if (today > end) {
                    return 'gray';
                }

                if (today > start && today < end) {
                    return 'success';
                }

                return 'slate';
            },
            tooltip: (row: Campaign | null) =>
                !row?.start_date || !row?.finish_date
                    ? this.translateService.instant('campaign.without_date_range')
                    : null,
            disable: (row: Campaign | null) => !row?.start_date || !row?.finish_date,
        },
        serviceParams: {
            route: 'campaigns',
            params: {
                fields: [
                    'id',
                    'name',
                    'contract_code',
                    'start_date',
                    'advertiser',
                    'finish_date',
                    'responsable',
                    'campaign_id',
                ],
                contains: { fields: ['name', 'contract_code'] },
                sort: { id: SortDirection.DESC },
            },
        },
    };
    public dataSource: CheckingProofLicence[] = [];
    public formGroup: FormGroup;
    /**
     * Array of images to display in the infinite scroll
     */
    public images: ProofImage[] = [];
    public params: QueryParams = {
        show_counts: false,
        contains: { fields: ['unit.name'] },
        paginate: false,
        sort: {
            id: SortDirection.DESC,
        },
    };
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
        private proofChecking: ProofCheckingService,
        private translateService: TranslateService,
        private filterService: InvianFiltersService
    ) {
        this.formGroup = new FormGroup({
            templates: new FormControl(null),
            advertiser: new FormControl(null),
            campaign_id: new FormControl(null),
            arts: new FormControl(null),
            start_date: new FormControl(null),
            finish_date: new FormControl(null),
        });
    }

    ngOnInit(): void {
        this.recoverFilters();
        this.getCheckingProofLicences();
    }

    ngAfterViewInit(): void {
        this.listenIntersection();
    }

    // --------------------------------------------------------------------------------------------
    // @ Private methods
    // --------------------------------------------------------------------------------------------

    private recoverFilters(): void {
        const filters = this.filterService.getAll();

        if (!filters) return;

        if (filters.simpleFilterTemplates) {
            this.formGroup.controls['templates'].setValue(filters.simpleFilterTemplates.id);
            this.templateChange.emit(filters.simpleFilterTemplates.id);
        }

        if (filters.simpleFilterAdvertiser) {
            this.formGroup.controls['advertiser'].setValue(filters.simpleFilterAdvertiser.id);
            this.campaignSelectorConfig = cloneDeep(
                set(this.campaignSelectorConfig, 'serviceParams.params.advertisers', filters.simpleFilterAdvertiser.id)
            );
        }

        if (filters.simpleFilterCampaign) {
            this.formGroup.controls['campaign_id'].setValue(filters.simpleFilterCampaign.id);
            this.artsSelectorConfig = cloneDeep(
                set(this.artsSelectorConfig, 'serviceParams.params.campaigns', [filters.simpleFilterCampaign.id])
            );
            this.params = cloneDeep(set(this.params, 'campaigns', filters.simpleFilterCampaign.id));
            this.onRangeDatesChange({
                start: new Date(filters.simpleFilterCampaign.start_date + DateFormat.START_HOUR),
                end: new Date(filters.simpleFilterCampaign.finish_date + DateFormat.END_HOUR),
            });
            this.campaignChange.emit(filters.simpleFilterCampaign);
        }

        if (filters.simpleFilterArts) {
            this.formGroup.controls['arts'].setValue(filters.simpleFilterArts.map((art: CampaignArt) => art.art.id));
            this.params = cloneDeep(
                set(
                    this.params,
                    'arts',
                    filters.simpleFilterArts.map((art: CampaignArt) => art.art.id)
                )
            );
        }

        this.formGroup.patchValue(filters);
    }

    private getCheckingProofLicences(): void {
        if (
            !this.params['arts'] ||
            this.params['arts'].length === 0 ||
            !this.params['ranges'] ||
            !this.params['campaigns']
        ) {
            return;
        }

        this.proofChecking.getCheckingProofLicences(this.params).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.selectedImages.clear();
                this.listenIntersection();
            },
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

    public getImages(licence: CheckingProofLicence, requiredOffset = 1): void {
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

    public onAdvertiserChange($event: Advertiser | null): void {
        this.campaignSelectorConfig = cloneDeep(
            set(this.campaignSelectorConfig, 'serviceParams.params.advertisers', $event?.id)
        );
        this.formGroup.controls['campaign_id'].setValue(null);
        this.formGroup.controls['arts'].setValue(null);
    }

    public onArtChange($event: CampaignArt[] | null): void {
        if (!$event) {
            this.params = cloneDeep(set(this.params, 'arts', undefined));
            this.dataSource = [];
            return;
        }

        this.params = cloneDeep(
            set(
                this.params,
                'arts',
                $event.map((art) => art.art.id)
            )
        );
        this.getCheckingProofLicences();
    }

    public onCampaignChange($event: Campaign | null): void {
        this.campaignChange.emit($event);
        // Clean arts

        this.onArtChange(null);
        this.formGroup.controls['arts'].setValue(null);

        if (!$event) {
            this.params = cloneDeep(set(this.params, 'campaigns', undefined));
            this.artsSelectorConfig = cloneDeep(
                set(this.artsSelectorConfig, 'serviceParams.params.campaigns', undefined)
            );
            this.onRangeDatesChange(null);
            return;
        }

        this.params = cloneDeep(set(this.params, 'campaigns', $event?.id));
        this.artsSelectorConfig = cloneDeep(
            set(this.artsSelectorConfig, 'serviceParams.params.campaigns', [$event?.id])
        );

        this.onRangeDatesChange({
            start: new Date($event?.start_date + DateFormat.START_HOUR),
            end: new Date($event?.finish_date + DateFormat.END_HOUR),
        });
    }

    public onRangeDatesChange($event: DateRange<Date> | null): void {
        if (!$event) {
            this.params = cloneDeep(set(this.params, 'ranges', undefined));
        } else {
            this.params = cloneDeep(
                set(this.params, 'ranges', {
                    start: `${Dates.format($event.start, DateFormat.DATE_01)}`,
                    end: `${Dates.format($event.end, DateFormat.DATE_01)}`,
                })
            );
        }
        this.rangeDateChange.emit($event);
        this.getCheckingProofLicences();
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
