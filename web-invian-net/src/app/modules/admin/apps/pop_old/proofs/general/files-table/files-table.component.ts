/* eslint-disable @typescript-eslint/no-explicit-any */
import { animate, state, style, transition, trigger } from '@angular/animations';
import { NgClass } from '@angular/common';
import {
    AfterViewInit,
    Component,
    EventEmitter,
    Input,
    OnChanges,
    OnDestroy,
    OnInit,
    Output,
    SimpleChanges,
    ViewChild,
} from '@angular/core';
import { MatCheckboxChange, MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import {
    IDynamicTableColumn,
    ITableFileContent,
    ITableLicence,
    ITableSelectedLicences,
} from '@modules/admin/apps/pop/files/files-table/files-table.model';
import { FilesHistoryComponent } from '@modules/admin/apps/pop_old/proofs/general/files-history/files-history.component';
import {
    PopV1CustomProof,
    PopV1Filters,
    PopV1Licence,
} from '@modules/admin/apps/pop_old/proofs/general/proof-general.model';
import { ProofGeneralService } from '@modules/admin/apps/pop_old/proofs/general/proof-general.service';
import { TemplateElement } from '@modules/admin/settings/general/templates/templates.models';
import { TemplatesService } from '@modules/admin/settings/general/templates/templates.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { PageSizeService } from '@shared/services/page-size.service';
import { cloneDeep, groupBy, orderBy, set } from 'lodash-es';
import { Observable, Subject, filter, finalize, forkJoin, takeUntil } from 'rxjs';

const DEFAULT_COLUMNS = ['select', 'unit.name', 'unit.face.type.name', 'unit.city.name'];

@Component({
    selector: 'pop-v1-files-table',
    templateUrl: './files-table.component.html',
    animations: [
        trigger('detailExpand', [
            state('collapsed,void', style({ height: '0px', minHeight: '0' })),
            state('expanded', style({ height: '*' })),
            transition('expanded <=> collapsed', animate('225ms cubic-bezier(0.4, 0.0, 0.2, 1)')),
        ]),
    ],
    imports: [
        NgClass,
        MatTableModule,
        MatSortModule,
        MatCheckboxModule,
        MatTooltipModule,
        MatIconModule,
        MatPaginatorModule,
        TranslateModule,
        InvianDatesPipe,
        InvianMediaFilesComponent,
        InvianFileDecorationPipe,
        FilesHistoryComponent,
    ],
})
export class FilesTableComponent implements OnInit, OnChanges, AfterViewInit, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;
    @ViewChild(MatSort, { static: true }) matSort!: MatSort;

    public dataSource = new MatTableDataSource<ITableLicence>([]);
    public displayedColumns: string[] = DEFAULT_COLUMNS;
    public dynamicColumns: IDynamicTableColumn[] = [];
    public templateElements: TemplateElement[] = [];
    public isAllPageSelected = false;
    public pageSize!: number;
    public selectedHistory: ITableSelectedLicences = {};
    public resultsLength = 0;
    public loading = false;
    public fileTypes: typeof FileTypes = FileTypes;

    private onDestroy = new Subject<void>();

    @Input() filters!: PopV1Filters;
    @Input() searchText: string | null = null;

    @Output() selectedLicences = new EventEmitter<ITableSelectedLicences>();

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private proofGeneralService: ProofGeneralService,
        private templatesService: TemplatesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit() {
        this.getPageSize();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['filters'] && Object.keys(changes['filters'].currentValue ?? {}).length >= 3) {
            if (Object.keys(changes['filters'].currentValue ?? {}).length === 0) return;

            this.filters = changes['filters'].currentValue;
            this.cleanTable();
            this.getData(true);
        }

        if (
            changes['searchText'] &&
            Object.keys(this.filters ?? {}).length > 0 &&
            (changes['searchText'].currentValue || changes['searchText'].previousValue)
        ) {
            this.cleanTable();
            this.getData(true);
        }
    }

    ngAfterViewInit(): void {
        this.initEvents();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // --------------------------------------------------------------------------------------------
    // @ Private methods
    // --------------------------------------------------------------------------------------------

    private getPageSize(): void {
        this.pageSizeService
            .getPageSize()
            .pipe(
                takeUntil(this.onDestroy),
                filter((pageSize) => pageSize !== this.pageSize)
            )
            .subscribe((pageSize) => {
                this.pageSize = pageSize;
            });
    }

    private cleanTable(): void {
        this.dataSource.data = [];
        this.selectedHistory = {};
    }

    private getData(reloadPagination?: boolean): void {
        if (!this.filters.template) {
            return;
        }

        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading = true;

        forkJoin({
            elements: this.getTemplateElements$(),
            proofs: this.getProofs$(),
        })
            .pipe(
                takeUntil(this.onDestroy),
                finalize(() => (this.loading = false))
            )
            .subscribe({
                next: (response) => {
                    this.templateElements = response.elements.data;
                    this.dataSource.data = this.setDynamicValues(this.templateElements, response.proofs.data);

                    this.dynamicColumns = this.setDynamicColumns(this.templateElements);

                    this.setDisplayedColumns(this.dynamicColumns);
                    this.resultsLength = response.proofs.meta.total;
                    this.verifySelectedLicences();
                    this.verifyIFAllPageSelected();
                },
            });
    }

    private getTemplateElements$(): Observable<ResponseI<TemplateElement[]>> {
        const params: QueryParams = {
            fields: ['id', 'item.id', 'item.name', 'item.description', 'instruction'],
            sort: { id: SortDirection.ASC },
            templates: [this.filters.template],
        };
        return this.templatesService.getTemplateElements(params).pipe(takeUntil(this.onDestroy));
    }

    private getProofs$(): Observable<PaginatedResponse<PopV1Licence[]>> {
        return this.proofGeneralService.getPopProofs(this.getParams()).pipe(takeUntil(this.onDestroy));
    }

    private getParams(): object {
        const defaultParams: QueryParams = {
            fields: ['unit', 'city', 'proofs'],
            sort: {
                [this.matSort.active || 'unit.face.id']:
                    (this.matSort.direction as SortDirection) || SortDirection.DESC,
            },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        const params = {
            template: this.filters.template,
            campaigns: this.filters.campaign,
            arts: this.filters.arts,
            ranges: {
                start: this.filters.start,
                end: this.filters.end,
            },
            users: this.filters.users,
        };

        if (this.searchText) {
            set(defaultParams, 'contains.fields', ['unit.name']);
            set(defaultParams, 'contains.text', this.searchText);
        }

        return setParams(defaultParams, params);
    }

    private setDynamicColumns(instructions: TemplateElement[]): IDynamicTableColumn[] {
        const groupByInstruction = groupBy(instructions, 'instruction.id');

        return orderBy(
            Object.values(groupByInstruction).map((instruction) => {
                return {
                    key: instruction[0].instruction.id,
                    value: instruction[0].item?.name ?? instruction[0].instruction.name,
                };
            }),
            'id',
            'asc'
        );
    }

    private setDynamicValues(instructions: TemplateElement[], tableData: any[]): ITableLicence[] {
        return tableData.map((row) => {
            const groupByInstruction = groupBy(row.proofs, 'instruction.id');

            instructions.forEach((instruction) => {
                if (!row.files) {
                    row.files = {};
                }

                const oneProof: PopV1CustomProof = groupByInstruction[instruction.instruction.id]?.[0];

                row.files[instruction.instruction.id] = {
                    id: oneProof?.id ?? 0,
                    instruction: {
                        id: instruction.instruction.id,
                        name: instruction.instruction.name,
                    },
                    art: oneProof?.art,
                    captured_at: oneProof?.captured_at,
                    path: oneProof?.image_url,
                };
            });

            row.unique = `${row.unit.face.id}`;

            row.unit.city = row.city;

            return {
                ...row,
                id: 0,
            };
        });
    }

    private setDisplayedColumns(dynamicColumns: IDynamicTableColumn[]): void {
        this.displayedColumns = cloneDeep(DEFAULT_COLUMNS);

        dynamicColumns.forEach((column) => this.displayedColumns.push(column.key.toString()));
    }

    private verifySelectedLicences(): void {
        this.dataSource.data.forEach((element) => {
            if (this.selectedHistory[element.unique]) {
                const files = Object.values(element.files).filter((f) => f.id);
                element.selected =
                    files.every((file) => {
                        return this.selectedHistory[element.unique].files.map((f) => f.id).includes(file.id);
                    }) && files.length === this.selectedHistory[element.unique].files.length;
            }
        });
    }

    private verifyIFAllPageSelected(): void {
        this.isAllPageSelected = this.dataSource.data.every((element) => element.selected);
    }

    private initEvents(): void {
        this.matSort.sortChange.subscribe(() => this.getData(true));

        this.matPaginator.page.subscribe(() => this.getData());
    }

    // --------------------------------------------------------------------------------------------
    // @ Public methods
    // --------------------------------------------------------------------------------------------

    public onManageLicence(
        element: ITableLicence,
        action: boolean,
        files: ITableFileContent[] = [],
        fromHistory = false
    ): void {
        const elementFiles = Object.values(element.files);
        const validElementFiles = elementFiles.filter((f) => f.id);

        if (fromHistory) {
            element.selected =
                files.every((file) => elementFiles.map((f) => f.id).includes(file.id)) &&
                files.length === validElementFiles.length;
        } else {
            element.selected = action;
        }

        if (action) {
            element.selected_files = files.length > 0 ? files : validElementFiles;
            this.selectedHistory[element.unique] = {
                files: element.selected_files,
                unit: element.unit,
            };
        } else {
            element.selected_files = [];
            delete this.selectedHistory[element.unique];
        }

        this.selectedLicences.emit(this.selectedHistory);
        this.verifyIFAllPageSelected();
    }

    public onManageLicenceSomeFiles(element: ITableLicence, files: ITableFileContent[]): void {
        this.onManageLicence(element, files.length > 0, files, true);
    }

    public onOpenHistory(element: ITableLicence): void {
        element.expanded = element.expanded === null ? true : !element.expanded;
    }

    public onSelectAll(event: MatCheckboxChange): void {
        this.dataSource.data.forEach((element) => {
            this.onManageLicence(element, event.checked);
        });

        this.verifyIFAllPageSelected();
    }
}
