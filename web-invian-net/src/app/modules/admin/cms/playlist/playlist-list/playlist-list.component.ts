/* eslint-disable @typescript-eslint/no-explicit-any */
import { AsyncPipe, NgClass, UpperCasePipe } from '@angular/common';
import { AfterViewInit, Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort, filterPredicate } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileFormatPipe } from '@invian/pipes/file-format/file-format.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { CampaignsDialogComponent } from '@modules/admin/cms/arts/arts-list/campaigns-dialog/campaigns-dialog.component';
import { ViewArtsSameTimeDialogComponent } from '@modules/admin/cms/playlist/dialogs/view-arts-same-time/view-arts-same-time.component';
import { ArtPlaylist, CampaignPlaylist, Playlist } from '@modules/admin/cms/playlist/playlist.model';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { isFuture, isPast, isToday } from 'date-fns';
import { cloneDeep } from 'lodash-es';
import { Subject, filter, takeUntil } from 'rxjs';

interface Filters {
    hours?: string[] | null;
    exhibition?: string | null;
    programming?: string | null;
    fileType?: FileTypes[] | null;
    origin?: string[] | null;
    monetization?: string[] | null;
    distribution_type?: string | null;
}

@Component({
    selector: 'app-playlist-list',
    templateUrl: './playlist-list.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        UpperCasePipe,
        RouterLink,
        MatPaginatorModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        TranslateModule,
        InvianTableComponent,
        InvianMediaFilesComponent,
        InvianFileDecorationPipe,
        InvianFileFormatPipe,
        InvianFileSizesPipe,
        InvianDurationPipe,
        InvianCallbackPipe,
    ],
})
export class PlaylistListComponent implements OnInit, OnChanges, AfterViewInit, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    public sort: Sort = { active: 'start', direction: SortDirection.ASC };
    public matTableDataSource = new MatTableDataSource<Playlist>();
    public pageSize: number = this.pageSizeService.pageSize;

    private onDestroy = new Subject<void>();

    // Stores data in cache avoiding differences with the summary
    private currentTimeData = {
        hours: new Date().getHours(),
        minutes: new Date().getMinutes(),
    };

    @Input() columns: Columns[] = [];
    @Input() playlist: Playlist[] = [];
    @Input() playlog: Playlist[] = [];
    @Input() artList = new Map<number, ArtPlaylist | null>();
    @Input() campaigns = new Map<number, CampaignPlaylist | null>();
    @Input() date: Date | null = null;
    @Input() filters: Filters = {};
    @Input() loading = false;
    @Input() search: string | null = null;

    /**
     * Constructor
     */
    constructor(
        private matDialog: MatDialog,
        public pageSizeService: PageSizeService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if ('playlist' in changes) {
            // Update the current time data
            this.currentTimeData = {
                hours: new Date().getHours(),
                minutes: new Date().getMinutes(),
            };
        }

        if ('playlist' in changes || 'filters' in changes) {
            this.matPaginator.firstPage();
            this.filterData();
        }

        if ('search' in changes) {
            this.getSearch();
        }
    }

    ngOnInit(): void {
        this.getPageSize();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    ngAfterViewInit(): void {
        this.addAccessorsFilteredDataSource();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getPageSize(): void {
        this.pageSizeService
            .getPageSize()
            .pipe(
                takeUntil(this.onDestroy),
                filter((pageSize) => pageSize !== this.pageSize)
            )
            .subscribe((pageSize) => {
                this.pageSize = pageSize;
                this.matPaginator._changePageSize(this.pageSize);
            });
    }

    private filterData(): void {
        let filteredData = cloneDeep(this.playlist);

        // Filter by hours
        if (this.filters.hours && this.filters.hours.length > 0) {
            filteredData = filteredData.filter((item) => {
                return this.filters.hours?.includes(item.start_time.split(':')[0]);
            });
        }

        // Filter by exhibition
        if (this.filters.exhibition) {
            switch (this.filters.exhibition) {
                case 'exhibited':
                    filteredData = filteredData.filter((item) => {
                        return item.reproduced;
                    });
                    break;
                case 'not_exhibited':
                    filteredData = filteredData.filter((item) => {
                        return !item.reproduced && !this.isInTheFuture(item.start_time);
                    });
                    break;
                default:
                    filteredData = filteredData.filter((item) => {
                        return this.isInTheFuture(item.start_time);
                    });
                    break;
            }
        }

        // Filter by fileType
        if (this.filters.fileType && this.filters.fileType.length > 0) {
            filteredData = filteredData.filter((item) => {
                return this.filters.fileType?.includes(item.art_type);
            });
        }

        // Filter by origin
        if (this.filters.origin && this.filters.origin.length > 0) {
            filteredData = filteredData.filter((item) => {
                return this.filters.origin?.includes(item.origin ?? '');
            });
        }

        // Filter by monetization
        if (this.filters.monetization && this.filters.monetization.length > 0) {
            filteredData = filteredData.filter((item) => {
                return this.filters.monetization?.includes(item.monetization ?? '');
            });
        }

        // Filter by distribution_type
        if (this.filters.distribution_type) {
            filteredData = filteredData.filter((item) => {
                return item.distribution_type === this.filters.distribution_type;
            });
        }

        this.matTableDataSource.data = filteredData.sort((a: Record<string, any>, b: Record<string, any>) => {
            if (!(this.sort.active in a && this.sort.active in b)) {
                return 0;
            }
            if (this.sort.direction === SortDirection.ASC) {
                return a[this.sort.active] > b[this.sort.active] ? 1 : -1;
            } else {
                return a[this.sort.active] < b[this.sort.active] ? 1 : -1;
            }
        });
    }

    /**
     * add accessors to filteredDataSource
     */
    private addAccessorsFilteredDataSource(): void {
        if (this.matPaginator) {
            this.matTableDataSource.paginator = this.matPaginator;
        }

        this.matTableDataSource.filterPredicate = (data: any, filter: string) => {
            return filterPredicate(data, filter, 'include', ['media_id', 'art.name', 'campaign.name']);
        };
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(): void {
        this.matPaginator.firstPage();
        this.matTableDataSource.filter = this.search ?? '';
    }

    public getSort(sort: Sort): void {
        this.sort = sort;
        this.matPaginator.firstPage();
        this.filterData();
    }

    public setPageSize(event: PageEvent): void {
        if (event.pageSize === this.pageSize) return;
        this.pageSize = event.pageSize;
        this.pageSizeService.setPageSize(event.pageSize);
    }

    public isInTheFuture(start_time: string): boolean {
        if (!this.date) return false;

        if (isPast(this.date) && !isToday(this.date)) return false;

        if (isFuture(this.date)) return true;

        const currentHour = this.currentTimeData.hours;
        const currentMinute = this.currentTimeData.minutes;

        return (
            parseInt(start_time.split(':')[0]) > currentHour ||
            (parseInt(start_time.split(':')[0]) === currentHour && parseInt(start_time.split(':')[1]) > currentMinute)
        );
    }

    public openDialogToViewCampaigns(row?: ArtPlaylist | null): void {
        if (!row) return;

        this.matDialog.open(CampaignsDialogComponent, {
            width: '100%',
            maxWidth: '700px',
            maxHeight: '90vh',
            autoFocus: false,
            data: {
                title: row.name,
                artId: row.id,
            },
        });
    }

    public getExtension(path?: string | null): string {
        if (!path) return '';

        const last = path.lastIndexOf('.');

        return path.substring(last + 1, path.length);
    }

    public onHoursChange(): void {
        this.matPaginator.firstPage();
        this.filterData();
    }

    public onExhibitionChange(): void {
        this.matPaginator.firstPage();
        this.filterData();
    }

    public viewArtsFromSameTime(row: Playlist): void {
        this.matDialog.open(ViewArtsSameTimeDialogComponent, {
            width: '100%',
            maxWidth: '700px',
            autoFocus: false,
            data: {
                type: 'playlist',
                item: row,
                art: row.art_id ? this.artList.get(row.art_id) : null,
                arts: this.artList,
                list: this.playlog,
            },
        });
    }

    public getSaleTooltip(distribution_type: string | null, is_sale: boolean | undefined): string {
        if (distribution_type === 'deletable') {
            return is_sale ? 'playlist.deletable.sold' : 'playlist.deletable.unsold';
        } else {
            return is_sale ? 'playlist.immutable.sold' : 'playlist.immutable.unsold';
        }
    }
}
