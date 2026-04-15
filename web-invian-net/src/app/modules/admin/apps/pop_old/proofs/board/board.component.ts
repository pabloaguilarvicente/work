/* eslint-disable @typescript-eslint/no-explicit-any */
import { AsyncPipe, LowerCasePipe, NgClass } from '@angular/common';
import { Component, OnInit, ViewChild } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxChange, MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { PeriodAndSegment } from '@invian/components/filter-menu/filter-date/filter-date.model';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { PreviewConfig } from '@invian/components/previewer-selector/previewer-selector.model';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { ProofBoardService } from '@modules/admin/apps/pop_old/proofs/board/board.service';
import { PopBoardExportComponent } from '@modules/admin/apps/pop_old/proofs/board/export/export.component';
import { ProofBoard } from '@modules/admin/apps/pop_old/proofs/board/proof-board.model';
import { Art } from '@modules/admin/cms/arts/arts.model';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { Segment } from '@modules/admin/settings/general/periods/period.model';
import { Template, TemplateElement } from '@modules/admin/settings/general/templates/templates.models';
import { TemplatesService } from '@modules/admin/settings/general/templates/templates.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { ServiceId } from '@shared/models/services.model';
import { PageSizeService } from '@shared/services/page-size.service';
import { cloneDeep, get, isNil, set } from 'lodash-es';

@Component({
    selector: 'pop-v1-proofs-board',
    templateUrl: './board.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        LowerCasePipe,
        MatButtonModule,
        MatTooltipModule,
        MatIconModule,
        MatBadgeModule,
        MatProgressSpinnerModule,
        MatCheckboxModule,
        MatMenuModule,
        MatPaginatorModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianFilterSimpleMenusComponent,
        InvianFormSelectFieldComponent,
        InvianFilterOptionMenusComponent,
        InvianTableComponent,
        InvianMediaFilesComponent,
        InvianNumbersPipe,
    ],
})
export class PopV1BoardComponent implements OnInit {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    public campaignSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row: Campaign | null) => row?.name + (row?.contract_code ? ` (${row?.contract_code})` : ''),
            captions: (row: Campaign | null) => {
                return `${Dates.formatRange({
                    start: new Date(row?.start_date + DateFormat.START_HOUR),
                    end: new Date(row?.finish_date + DateFormat.END_HOUR),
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
        },
        serviceParams: {
            route: 'board/campaigns',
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
    public columns: Columns[] = [
        {
            header: { key: 'check', label: '' },
            cell: 'check',
            type: 'template',
            sortable: false,
            hide: { label: '', visible: true },
        },
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'type_face.name', label: 'face_type.label' },
            cell: 'type_face.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'city.name', label: 'city.label' },
            cell: 'city.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'id', label: '' },
            cell: 'photo',
            type: 'template',
            sortable: false,
            hide: { label: '', visible: true },
        },
    ];
    /**
     * Current segment data
     * @group Periods and segments
     */
    public currentSegmentData: PeriodAndSegment = {
        periods: null,
        segments: null,
        segmentValue: {
            currentValue: null,
            nextValue: null,
        },
    };
    public dataSource: ProofBoard[] = [];
    public exportMetadata = {
        filters: {},
    };
    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'cities',
            label: 'city.label',
            cleanable: true,
            multiple: true,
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
    ];
    public formGroup: FormGroup;
    public loading = {
        table: true,
        export: false,
    };
    public periodSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row) =>
                ` ${Dates.formatRange({
                    start: new Date(row.start_date + DateFormat.START_HOUR),
                    end: new Date(row.finish_date + DateFormat.END_HOUR),
                })}`,
        },
        serviceParams: {
            route: 'periods',
            params: {
                fields: ['id', 'name', 'start_date', 'finish_date'],
                contains: { fields: ['name'] },
                sort: { id: SortDirection.DESC },
            },
        },
    };
    public isAllPageSelected = false;
    public previewConfig: PreviewConfig = {
        path: 'art.path',
    };
    public resultsLength = 0;
    public search: string | null = null;
    public segmentsFieldConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row) =>
                ` ${Dates.formatRange({
                    start: new Date(row.start_date + DateFormat.START_HOUR),
                    end: new Date(row.finish_date + DateFormat.END_HOUR),
                })}`,
            status: (row) => {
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
        },
        serviceParams: undefined,
    };
    public selectedFaces = new Map<number, Partial<ProofBoard>>();

    public proofQueryParams: QueryParams = {};

    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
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
                services: [ServiceId.BOARD],
                items: ServiceId.BOARD,
            },
        },
    };

    public artSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'art.id',
            labels: (row) => row.art?.name + (row.art?.media_id ? ` (${row.art.media_id})` : ''),
            captions: (row) => this.translateService.instant(row.art?.type + '.label'),
            settings: {
                image: { value: 'art.path' },
            },
        },
        serviceParams: {
            route: 'board/campaigns/arts',
            params: {
                fields: ['id', 'art'],
                contains: { fields: ['name'] },
                sort: { id: SortDirection.DESC },
            },
        },
    };

    private selectedCampaign: Campaign | null = null;

    /**
     * Constructor
     */
    constructor(
        private invianFiltersService: InvianFiltersService,
        private translateService: TranslateService,
        private matDialog: MatDialog,
        private templatesService: TemplatesService,
        private boardService: ProofBoardService,
        public pageSizeService: PageSizeService
    ) {
        this.formGroup = new FormGroup({
            templates: new FormControl(null),
            campaign_id: new FormControl(null),
            periods: new FormControl(null),
            segments: new FormControl(null),
            arts: new FormControl(null),
        });
    }

    ngOnInit(): void {
        this.recoverFilters();
        this.getProofs(false);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private recoverFilters(): void {
        const savedFilters = this.invianFiltersService.getAll();

        if (!savedFilters) return;

        if (savedFilters.advancedFilter) {
            this.proofQueryParams = cloneDeep(set(this.proofQueryParams, 'cities', savedFilters.advancedFilter.cities));
        }

        if (savedFilters.simpleFilterTemplates) {
            this.formGroup.controls['templates'].setValue(savedFilters.simpleFilterTemplates.id);
        }

        if (savedFilters.simpleFilter) {
            this.formGroup.controls['campaign_id'].setValue(savedFilters.simpleFilter.id);
            this.proofQueryParams = cloneDeep(set(this.proofQueryParams, 'campaigns', [savedFilters.simpleFilter.id]));
            this.artSelectorConfig = cloneDeep(
                set(this.artSelectorConfig, 'serviceParams.params.campaigns', [savedFilters.simpleFilter.id])
            );
            this.selectedCampaign = savedFilters.simpleFilter;
        }

        if (savedFilters.simpleFilterArts) {
            this.formGroup.controls['arts'].setValue(savedFilters.simpleFilterArts);
            this.proofQueryParams = cloneDeep(
                set(
                    this.proofQueryParams,
                    'versions',
                    savedFilters.simpleFilterArts.map((art: Art) => art.id)
                )
            );
        }

        if (savedFilters.currentSegmentData?.periods && savedFilters.currentSegmentData?.segments) {
            this.currentSegmentData = savedFilters.currentSegmentData;
            this.formGroup.controls['periods'].setValue(this.currentSegmentData.periods);
            this.segmentsFieldConfig = cloneDeep(
                set(
                    this.segmentsFieldConfig,
                    'serviceParams.route',
                    `periods/${this.currentSegmentData.periods}/segments`
                )
            );
            this.proofQueryParams = cloneDeep(
                set(this.proofQueryParams, 'segments', savedFilters.currentSegmentData.segments)
            );

            this.campaignSelectorConfig = cloneDeep(
                set(
                    this.campaignSelectorConfig,
                    'serviceParams.params.segments',
                    savedFilters.currentSegmentData.segments
                )
            );
            this.formGroup.controls['segments'].setValue(this.currentSegmentData.segments);
        }
    }

    private getProofs(reloadPagination = true, loadTemplate = true): void {
        if (!this.formGroup.controls['templates'].value || !this.formGroup.controls['campaign_id'].value) {
            this.isAllPageSelected = this.dataSource.every((element) => this.selectedFaces.has(element.face.id));
            this.loading.table = false;
            return;
        }

        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading.table = true;

        if (loadTemplate) {
            const params = {
                templates: [this.formGroup.get('templates')?.value],
            };
            this.templatesService.getTemplateElements(params).subscribe({
                next: (templateElement) => {
                    this.getProofBoard(templateElement);
                },
            });
            return;
        }

        this.getProofBoard();
    }

    private getProofBoard(templateElement?: any): void {
        const queryParams: QueryParams = {
            fields: [
                'image_url',
                'verified_at',
                'face',
                'type_face',
                'unit',
                'city',
                'art',
                'campaign',
                'segments',
                'type_unit',
            ],
            contains: {
                fields: ['unit.name'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
            ...this.proofQueryParams,
        };

        this.boardService.get(queryParams).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.resultsLength = response.meta.total;

                if (templateElement) {
                    this.setTemplateHeader(templateElement);
                }

                this.isAllPageSelected = this.dataSource.every((element) => this.selectedFaces.has(element.face.id));
                this.loading.table = false;
            },
        });
    }

    private setTemplateHeader(response: ResponseI<TemplateElement[]>): void {
        const photoColumn = this.columns.findIndex((column) => column.cell === 'photo');
        if (photoColumn === -1) return;

        const element = response.data[0].item.name;
        set(this.columns, `${photoColumn}.header.key`, 'photo');
        set(this.columns, `${photoColumn}.header.label`, element);
        set(this.columns, `${photoColumn}.hide.label`, element);
        set(this.columns, `${photoColumn}.hide.visible`, true);
        this.columns = cloneDeep(this.columns);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onToggleAll(event: MatCheckboxChange): void {
        if (!event.checked) {
            this.dataSource.forEach((row) => {
                this.selectedFaces.delete(row.face.id);
            });
            this.isAllPageSelected = false;
        } else {
            this.dataSource.forEach((row) => {
                this.selectedFaces.set(row.face.id, row);
            });
            this.isAllPageSelected = true;
        }
    }

    /**
     * Get current columns of the table
     * @param value : Colums[] - columns of the table
     */
    public getColumns(value: Columns[]): void {
        this.columns = value;
    }

    /**
     * Handle event when filter selection
     * @param values : any - filter values
     */
    public getFilters(values: any): void {
        this.proofQueryParams = cloneDeep(set(this.proofQueryParams, 'cities', values.cities));
        this.getProofs();
    }

    public onPageChange(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);
        this.getProofs(false);
    }

    public getSearch(value: string | null): void {
        this.search = value;
        this.getProofs();
    }

    public getSort(value: Sort): void {
        this.sort = value;
    }

    /**
     * Handle event when accept button is clicked
     * @group Periods and segments
     */
    public onAcceptSegment(): void {
        if (!this.formGroup.value.segments) {
            this.formGroup.controls['segments'].setValue(null);
            this.formGroup.controls['segments'].markAsPristine();
            this.formGroup.controls['periods'].setValue(null);
            this.formGroup.controls['periods'].markAsPristine();
            this.currentSegmentData = {
                periods: null,
                segments: null,
                segmentValue: {
                    currentValue: null,
                    nextValue: null,
                },
            };
            this.invianFiltersService.set('currentSegmentData', this.currentSegmentData);
            return;
        }

        this.proofQueryParams = cloneDeep(set(this.proofQueryParams, 'segments', this.formGroup.value.segments));

        this.campaignSelectorConfig = cloneDeep(
            set(this.campaignSelectorConfig, 'serviceParams.params.segments', this.formGroup.value.segments)
        );

        this.formGroup.controls['campaign_id'].setValue(null);
        this.currentSegmentData = {
            ...this.currentSegmentData,
            periods: this.formGroup.value.periods,
            segments: this.formGroup.value.segments,
        };

        set(this.currentSegmentData, 'segmentValue.currentValue', this.currentSegmentData.segmentValue.nextValue);

        this.invianFiltersService.set('currentSegmentData', this.currentSegmentData);
        this.formGroup.markAsPristine();
        this.getProofs();
    }

    public onArtChange(event: any[]): void {
        if (!event.length) return;
        this.proofQueryParams = cloneDeep(
            set(
                this.proofQueryParams,
                'versions',
                event.map((art: Art) => art.id)
            )
        );
        this.getProofs();
    }

    public onCampaignChange(value: Campaign | null): void {
        this.selectedCampaign = value;
        if (!value) {
            this.proofQueryParams = cloneDeep(set(this.proofQueryParams, 'campaigns', []));
            this.artSelectorConfig = cloneDeep(set(this.artSelectorConfig, 'serviceParams.params.campaigns', []));
            this.getProofs();
            return;
        }

        this.proofQueryParams = cloneDeep(set(this.proofQueryParams, 'campaigns', [value.id]));
        this.artSelectorConfig = cloneDeep(set(this.artSelectorConfig, 'serviceParams.params.campaigns', [value.id]));
        this.getProofs();
    }

    /**
     * Handle event when cancel button is clicked
     * @group Periods and segments
     */
    public onCancelSegment(): void {
        if (isNil(this.currentSegmentData.periods)) {
            this.formGroup.controls['periods'].setValue(null);
        } else {
            this.formGroup.controls['periods'].reset(this.currentSegmentData?.periods);
        }

        if (isNil(this.currentSegmentData.segments)) {
            this.formGroup.controls['segments'].setValue(null);
        } else {
            this.formGroup.controls['segments'].reset(this.currentSegmentData?.segments);
        }

        this.formGroup.markAsPristine();
        set(this.currentSegmentData, 'segmentValue.nextValue', this.currentSegmentData.segmentValue.currentValue);
    }

    /**
     * Handle event when period change
     * @group Periods and segments
     * @param id : number - Period id
     */
    public onPeriodChange(id: number): void {
        if (!isNil(id) && id !== 0) {
            this.segmentsFieldConfig = cloneDeep(
                set(this.segmentsFieldConfig, 'serviceParams', {
                    route: `/periods/${id}/segments`,
                    params: {
                        fields: ['id', 'name', 'start_date', 'finish_date'],
                        contains: { fields: ['name'] },
                        sort: { id: Dates.isAfterMidYear() ? SortDirection.DESC : SortDirection.ASC },
                    },
                })
            );
        } else {
            this.formGroup.controls['segments'].markAsDirty();
        }

        this.formGroup.controls['segments'].setValue(null);

        set(this.currentSegmentData, 'segmentValue.nextValue', null);
    }

    /**
     * Handle event when segment change
     * @group Periods and segments
     * @param value : Segment - segment value
     */
    public onSegmentChange(value: Segment): void {
        set(this.currentSegmentData, 'segmentValue.nextValue', value);
    }

    public onSelectRow(data: MatCheckboxChange, row: ProofBoard): void {
        if (data.checked) {
            this.selectedFaces.set(row.face.id, row);
        } else {
            this.selectedFaces.delete(row.face.id);
        }
    }

    public onTemplateChange(value: Template): void {
        const params = {
            templates: [value.id],
        };
        this.templatesService.getTemplateElements(params).subscribe({
            next: (response) => {
                const photoColumn = this.columns.findIndex((column) => column.cell === 'photo');
                if (photoColumn === -1) return;

                const element = response.data[0].item.name;
                this.columns = cloneDeep(set(this.columns, `${photoColumn}.header.key`, 'photox'));
                setTimeout(() => {
                    this.columns = cloneDeep(set(this.columns, `${photoColumn}.header.key`, 'photo'));
                    this.columns = cloneDeep(set(this.columns, `${photoColumn}.header.label`, element));
                });

                this.setTemplateHeader(response);

                this.getProofs(true, false);
            },
        });
    }

    public openDialogToExport(): void {
        const campaign = {
            ...this.selectedCampaign,
            id: this.selectedCampaign?.campaign_id,
        };

        this.matDialog.open(PopBoardExportComponent, {
            data: {
                selected: this.transformToData(),
                campaign: campaign,
                template: this.formGroup.get('templates')?.value,
                segment: this.currentSegmentData.segmentValue.currentValue,
            },
            width: '100%',
            maxWidth: '540px',
            autoFocus: false,
        });
    }

    private transformToData(): any[] {
        const data: any[] = [];

        Array.from(this.selectedFaces.values()).forEach((proof: any) => {
            const item = {
                unit: {
                    id: proof.unit.id,
                    name: proof.unit.name,
                    address: proof?.unit?.address,
                    city: proof.city,
                    coordinates: proof.unit?.coordinates,
                    type_element: proof.unit.type_element,
                    face: {
                        id: proof.face.id,
                        type: {
                            id: proof.type_face.id,
                            name: proof.type_face.name,
                        },
                        image_url: proof.face.image_url,
                        measure: {
                            id: proof.face!.type_measure!.id,
                            width: proof.face!.type_measure!.width,
                            height: proof.face!.type_measure!.height,
                            unit: proof.face!.type_measure!.unit,
                        },
                    },
                    type: {
                        id: proof.type_unit.id,
                        name: proof.type_unit.name,
                    },
                },
                files: [
                    {
                        captured: {
                            date: Dates.format(proof.verified_at, DateFormat.DATETIME_01),
                            timestamp: Dates.format(proof.verified_at, DateFormat.DATETIME_01),
                        },
                        path: proof.image_url ? BaseUrl.format(proof.image_url) : '',
                        art: proof.art,
                    },
                ],
            };
            data.push(item);
        });
        return data;
    }
}
