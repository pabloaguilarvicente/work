import { NgClass } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { ActionsLogService } from '@modules/admin/settings/users/actions-logs/actions-log.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { ProfileService } from '@shared/services/profile.service';
import { cloneDeep, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'action-logs-request-list',
    templateUrl: './request-list.component.html',
    imports: [
        NgClass,
        TranslateModule,
        MatButtonModule,
        MatChipsModule,
        MatButtonModule,
        MatSelectModule,
        MatInputModule,
        MatTooltipModule,
        MatIconModule,
        MatTabsModule,
        InvianCallbackPipe,
        InvianTableComponent,
    ],
})
export class RequestListComponent implements OnInit, OnDestroy {
    public sort: Sort = { active: 'start_time', direction: SortDirection.DESC };
    public columns: Columns[] = [
        {
            header: { key: 'user.name', label: 'users.label' },
            cell: 'user.name',
            type: 'avatar',
            sortable: true,
            hide: { label: 'users.label', visible: true },
            settings: {
                tooltip: (row) => {
                    if (!row.user) return null;
                    return row.user.name + ' ' + row.user.lastname;
                },
                avatar: (row) => {
                    if (!row.user) return null;
                    return {
                        id: row.user.id,
                        name: row.user.name,
                        lastname: row.user.lastname,
                        avatar_url:
                            row.user.avatar_url === 'invian-sources/images/profile.png'
                                ? undefined
                                : row.user.avatar_url,
                    };
                },
            },
        },
        {
            header: { key: 'resource', label: 'resource.label' },
            cell: 'resource',
            type: 'text',
            sortable: true,
            hide: { label: 'resource.label', visible: true },
        },
        {
            header: { key: 'method', label: 'method.label' },
            cell: 'method',
            type: 'text',
            sortable: true,
            hide: { label: 'method.label', visible: true },
        },
        {
            header: { key: 'response_code', label: 'response_code.label' },
            cell: 'response_code',
            type: 'template',
            sortable: true,
            hide: { label: 'response_code.label', visible: true },
        },
        {
            header: { key: 'device_type', label: 'actions_log.device_type' },
            cell: 'device_type',
            type: 'template',
            sortable: true,
            hide: { label: 'actions_log.device_type', visible: true },
        },

        {
            header: { key: 'browser', label: 'browser.label' },
            cell: 'browser',
            type: 'text',
            sortable: true,
            hide: { label: 'browser.label', visible: true },
        },
        {
            header: { key: 'platform', label: 'platform.label' },
            cell: 'platform',
            type: 'text',
            sortable: true,
            hide: { label: 'platform.label', visible: true },
        },
        {
            header: { key: 'ip', label: 'ip.label' },
            cell: 'ip',
            type: 'text',
            sortable: true,
            hide: { label: 'ip.label', visible: true },
        },
        {
            header: { key: 'start_time', label: 'start_time.label' },
            cell: 'start_time',
            type: 'template',
            sortable: true,
            hide: { label: 'start_time.label', visible: true },
        },
    ];

    public timeZone = '';

    public serviceParams: ServiceParams = {
        route: 'logger/custom/logs',
        params: {
            fields: ['user', 'resource', 'method', 'device_type', 'browser', 'platform', 'id', 'start_time', 'ip'],
            clients: this.profileService.profile.client?.id,
        },
    };

    private onDestroy = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private actionsLogService: ActionsLogService,
        private profileService: ProfileService
    ) {
        this.actionsLogService.filterChange$.pipe(takeUntil(this.onDestroy)).subscribe({
            next: (filters) => {
                this.serviceParams = cloneDeep(set(this.serviceParams, 'params', filters));
                this.serviceParams = cloneDeep(
                    set(this.serviceParams, 'params.clients', this.profileService.profile.client?.id)
                );
            },
        });
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params', this.actionsLogService.filters$));
        this.serviceParams = cloneDeep(
            set(this.serviceParams, 'params.clients', this.profileService.profile.client?.id)
        );
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.profileService.profile$.subscribe((profile) => {
            if (profile.client?.settings?.timezone.offset) this.timeZone = profile.client.settings.timezone.offset;
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public Hooks methods
    // -----------------------------------------------------------------------------------------------------

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public getParseTime(time: string, timezone: string): string {
        const timeDate = new Date(time);

        const timeZoneHour = Number(timezone.split(':')[0]);
        const correctTime = new Date(
            timeDate.getFullYear(),
            timeDate.getMonth(),
            timeDate.getDate(),
            timeDate.getHours() + timeZoneHour,
            timeDate.getMinutes(),
            timeDate.getSeconds()
        );

        return Dates.format(correctTime, DateFormat.DATETIME_06);
    }

    private getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }
}
