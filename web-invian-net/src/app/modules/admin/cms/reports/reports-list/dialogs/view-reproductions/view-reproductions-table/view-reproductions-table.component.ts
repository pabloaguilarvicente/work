import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { Playlog } from '@modules/admin/apps/smart_player/services/playlogs/playlogs.model';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep } from 'lodash-es';

interface Reproductions {
    date_at: string;
    hour?: number;
    total: number;
}

@Component({
    selector: 'app-view-reproductions-table',
    templateUrl: './view-reproductions-table.component.html',
    imports: [MatButtonModule, MatIconModule, TranslateModule, InvianTableComponent, InvianCallbackPipe],
})
export class ViewReproductionsTableComponent implements OnChanges {
    public dataSource: Reproductions[] = [];
    public columns: Columns[] = [
        {
            header: { key: 'date_at', label: 'date.label' },
            cell: 'date_at',
            type: 'text',
            sortable: true,
            hide: { label: 'date.label', visible: true },
        },
        {
            header: { key: 'total', label: 'total.label' },
            cell: 'total',
            type: 'text',
            sortable: true,
            hide: { label: 'total.label', visible: true },
        },
    ];
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    @Input() artId!: number;
    @Input() viewType!: 'days' | 'hours';
    @Input() reproductions: Playlog[] = [];

    @Output() totalReproductions = new EventEmitter<number>();

    ngOnChanges(changes: SimpleChanges): void {
        if ('viewType' in changes) {
            this.setColumns();
            this.setDataSource();
        }

        if ('reproductions' in changes) {
            this.getTotalReproductions();
        }
    }

    // --------------------------------------------------------------------------------------------
    // @ Private methods
    // --------------------------------------------------------------------------------------------

    private setColumns(): void {
        if (this.viewType === 'days') {
            if (this.columns.find((column) => column.cell === 'hour')) {
                this.columns = this.columns.filter((column) => column.cell !== 'hour');
            }
        } else {
            if (!this.columns.find((column) => column.cell === 'hour')) {
                this.columns.splice(1, 0, {
                    header: { key: 'hour', label: 'hour.label' },
                    cell: 'hour',
                    type: 'template',
                    sortable: true,
                    hide: { label: 'hour.label', visible: true },
                });
            }
        }

        this.columns = cloneDeep(this.columns);
    }

    private getTotalReproductions(): void {
        const total = this.reproductions.reduce((acc, item) => {
            if (item.art.id !== this.artId) return acc;
            return acc + item.total;
        }, 0);

        this.totalReproductions.emit(total);
    }

    private setDataSource(): void {
        let dataSource: Reproductions[] = [];

        this.reproductions.forEach((item) => {
            if (item.art.id !== this.artId) return;

            if (this.viewType === 'days') {
                if (dataSource.find((data) => data.date_at === item.date_at)) {
                    dataSource = dataSource.map((data) => {
                        if (data.date_at === item.date_at) {
                            return {
                                ...data,
                                total: data.total + item.total,
                            };
                        }
                        return data;
                    });
                } else {
                    dataSource.push({
                        date_at: item.date_at,
                        total: item.total,
                    });
                }
            } else {
                dataSource.push({
                    date_at: item.date_at,
                    hour: item.hour,
                    total: item.total,
                });
            }
        });

        this.dataSource = cloneDeep(dataSource);
    }

    // --------------------------------------------------------------------------------------------
    // @ Public methods
    // --------------------------------------------------------------------------------------------

    public getHourLabel(hour: number): string {
        return hour.toString().padStart(2, '0');
    }
}
