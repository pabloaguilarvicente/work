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
import { FilesHistoryComponent } from '@modules/admin/apps/pop/files/files-table/files-history/files-history.component';
import {
    FilesFactory,
    IDynamicTableColumn,
    ITableFileContent,
    ITableLicence,
    ITableSelectedLicences,
} from '@modules/admin/apps/pop/files/files-table/files-table.model';
import { Filters, INFORMATION_TYPES } from '@modules/admin/apps/pop/files/files.model';
import { FilesService } from '@modules/admin/apps/pop/files/files.service';
import { TemplateInstruction } from '@modules/admin/settings/general/templates/instructions.models';
import { InstructionsTemplatesService } from '@modules/admin/settings/general/templates/templates-details/instructions-templates/instructions-templates.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { cloneDeep, orderBy } from 'lodash-es';
import { Subject, filter, finalize, forkJoin, takeUntil } from 'rxjs';

const DEFAULT_COLUMNS = [
    'select',
    'unit.name',
    'unit.face.type.name',
    'unit.type.name',
    'unit.face.type_element',
    'unit.face.measure',
    'unit.city.name',
    'unit.address',
];

@Component({
    selector: 'app-files-table',
    templateUrl: 'files-table.component.html',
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
        MatCheckboxModule,
        MatIconModule,
        MatPaginatorModule,
        MatSortModule,
        MatTooltipModule,
        TranslateModule,
        InvianDatesPipe,
        InvianFileDecorationPipe,
        InvianMediaFilesComponent,
        FilesHistoryComponent,
    ],
})
export class FilesTableComponent implements OnInit, OnChanges, AfterViewInit, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;
    @ViewChild(MatSort, { static: true }) matSort!: MatSort;

    public dataSource = new MatTableDataSource<ITableLicence>([]);
    public displayedColumns: string[] = DEFAULT_COLUMNS;
    public dynamicColumns: IDynamicTableColumn[] = [];
    public instructions: TemplateInstruction[] = [];
    public isAllPageSelected = false;
    public pageSize!: number;
    public selectedHistory: ITableSelectedLicences = {};
    public resultsLength = 0;
    public loading = false;
    public fileTypes: typeof FileTypes = FileTypes;

    private file = FilesFactory.make();
    private onDestroy = new Subject<void>();

    @Input() filters!: Filters;
    @Input() searchText: string | null = null;

    @Output() selectedLicences = new EventEmitter<ITableSelectedLicences>();
    @Output() readonly totalChange = new EventEmitter<number>();

    /**
     * Constructor
     */
    constructor(
        private filesService: FilesService,
        private instructionsService: InstructionsTemplatesService,
        public pageSizeService: PageSizeService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit() {
        this.getPageSize();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['filters'] && Object.keys(changes['filters'].currentValue ?? {}).length > 0) {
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
        if (Object.keys(this.filters).length === 0) {
            return;
        }

        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading = true;

        forkJoin({
            files: this.filesObs(this.filters.information_type),
            instructions: this.instructionsObs(this.filters.template),
        })
            .pipe(
                takeUntil(this.onDestroy),
                finalize(() => (this.loading = false))
            )
            .subscribe({
                next: (response) => {
                    this.instructions = response.instructions.data;
                    this.dynamicColumns = this.setDynamicColumns(this.instructions);
                    this.dataSource.data = this.setDynamicValues(
                        this.instructions,
                        (response.files.data as unknown[]).map((file) => this.file.formatData(file))
                    );
                    this.setDisplayedColumns(this.dynamicColumns);
                    this.resultsLength = response.files.meta.total;
                    this.totalChange.emit(this.resultsLength);
                    this.verifySelectedLicences();
                    this.verifyIFAllPageSelected();
                },
            });
    }

    private filesObs(type: keyof typeof INFORMATION_TYPES) {
        this.file = FilesFactory.make(type);

        return this.file.setService(this.filesService).getServiceObs(this.getParams());
    }

    private getParams(): QueryParams {
        const defaultParams: QueryParams = {
            fields: this.file.getFields(),
            contains: {
                fields: this.file.getSearchFields(),
                text: this.searchText,
            },
            sort: { [this.matSort.active || 'id']: (this.matSort.direction as SortDirection) || SortDirection.DESC },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        const params = {
            template: this.filters.template,
            campaigns: this.filters.campaign ?? [this.filters.campaign],
            arts: this.filters.arts,
            ranges: {
                start: this.filters.start,
                end: this.filters.end,
            },
            licences: this.filters.licences,
            users: this.filters.users,
            hours: this.filters.hours,
            face_element_types: this.filters.face_element_types,
            unit_types: this.filters.unit_types,
            face_types: this.filters.face_types,
            cities: this.filters.cities,
        };

        return setParams(defaultParams, params);
    }

    private instructionsObs(templateId: number) {
        const params = {
            fields: ['id', 'instruction.id', 'instruction.name', 'instruction.type'],
            sort: { id: SortDirection.DESC },
            paginate: false,
            default: true,
            templates: templateId,
        };
        return this.instructionsService.all(params);
    }

    private setDynamicColumns(instructions: TemplateInstruction[]): IDynamicTableColumn[] {
        return orderBy(
            instructions.map((instruction) => {
                return {
                    key: instruction.instruction.id,
                    value: instruction.instruction.name,
                };
            }),
            'id',
            'asc'
        );
    }

    private setDynamicValues(instructions: TemplateInstruction[], tableData: ITableLicence[]): ITableLicence[] {
        return tableData.map((row) => {
            instructions.forEach((instruction) => {
                if (!row.files[instruction.instruction.id]) {
                    row.files[instruction.instruction.id] = {
                        id: 0,
                        instruction: {
                            id: instruction.instruction.id,
                            name: instruction.instruction.name,
                        },
                        art: {
                            id: 0,
                            name: '',
                            description: '',
                            media_id: '',
                            path: '',
                            type: FileTypes.image,
                            size: 0,
                            duration: 0,
                        },
                        captured_at: '',
                        path: '',
                    };
                }
            });

            return row;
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

    public onManageLicenceSomeFiles(element: ITableLicence, files: ITableFileContent[]) {
        this.onManageLicence(element, files.length > 0, files, true);
    }

    public onOpenHistory(element: ITableLicence): void {
        element.expanded = element.expanded === null ? true : !element.expanded;
    }

    public onSelectAll(event: MatCheckboxChange) {
        this.dataSource.data.forEach((element) => {
            this.onManageLicence(element, event.checked);
        });

        this.verifyIFAllPageSelected();
    }
}
