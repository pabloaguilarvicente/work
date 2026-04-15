/* eslint-disable @typescript-eslint/no-explicit-any */
import { AsyncPipe, NgClass } from '@angular/common';
import { AfterViewInit, Component, OnDestroy, ViewChild, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Files, allTypes } from '@invian/components/media-files/media-files.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort, sortDataSource } from '@invian/components/table/table.models';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianFileTypePipe } from '@invian/pipes/file-type/file-type.pipe';
import { CampaignDivisionService } from '@modules/admin/cms/campaigns/campaign-division/campaign-division.service';
import { TranslateModule } from '@ngx-translate/core';
import { randomId } from '@shared/functions/randomId';
import { SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-campaign-division-reports',
    templateUrl: './campaign-division-reports.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatPaginatorModule,
        TranslateModule,
        InvianTableComponent,
        InvianUploadComponent,
        InvianFileSizesPipe,
        InvianFileDecorationPipe,
        InvianFileTypePipe,
    ],
})
export class CampaignDivisionReportsComponent implements AfterViewInit, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private onDestroy = new Subject<void>();
    private campaignReportsMap = new Map<number, any[]>();

    public matTableDataSource = new MatTableDataSource<any>();
    public sort: Sort = { active: 'captured_at', direction: SortDirection.DESC };
    public pageSize: number = this.pageSizeService.pageSize;

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'type', label: 'type.label' },
            cell: 'type',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'size', label: 'size.label' },
            cell: 'size',
            type: 'template',
            sortable: true,
            hide: { label: 'size.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
            settings: {
                delete_modal: false,
            },
        },
    ];

    public allowedTypes = [...allTypes];

    public campaign = input<any>(null);

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private campaignDivisionService: CampaignDivisionService
    ) {}

    ngAfterViewInit(): void {
        setTimeout(() => {
            this.getCampaignReportsMap();

            // add accessors to the data source
            this.addAccessorsFilteredDataSource();
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getCampaignReportsMap(): void {
        this.campaignDivisionService
            .getCampaignReportsMap()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                if (!this.campaign()) return;
                this.campaignReportsMap = data;
                this.matTableDataSource.data = this.campaignReportsMap.get(this.campaign().id) || [];
            });
    }

    private addAccessorsFilteredDataSource(): void {
        if (this.matPaginator) {
            this.matTableDataSource.paginator = this.matPaginator;
        }

        // sort the data
        this.matTableDataSource.data = sortDataSource(this.matTableDataSource.data, this.sort);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Sort table
     * @param sort : Sort - sort object
     */
    public getSort(value: Sort): void {
        this.sort = value;
        this.matPaginator.firstPage();
        this.matTableDataSource.data = sortDataSource(this.matTableDataSource.data, this.sort);
    }

    public onPageChange(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);
    }

    public onFileChange(files: File[]): void {
        if (!this.campaign() || files.length === 0) return;

        const campaignReports = this.campaignReportsMap.get(this.campaign().id) || [];

        files.forEach((file) => {
            const report = {
                id: randomId(),
                name: Files.getFilename(file.name),
                type: file.type,
                size: file.size,
                file: file,
                captured_at: Dates.format(new Date(), DateFormat.DATETIME_01),
            };

            campaignReports.push(report);
        });

        this.campaignReportsMap.set(this.campaign().id, campaignReports);
        this.campaignDivisionService.setCampaignReportsMap(this.campaignReportsMap);
    }

    public onDeleteRow(data: number): void {
        if (!this.campaign()) return;

        const campaignReports = this.campaignReportsMap.get(this.campaign().id) || [];
        const index = campaignReports.findIndex((report) => report.id === data);

        if (index !== -1) {
            campaignReports.splice(index, 1);

            this.campaignReportsMap.set(this.campaign().id, campaignReports);
            this.campaignDivisionService.setCampaignReportsMap(this.campaignReportsMap);
        }
    }
}
