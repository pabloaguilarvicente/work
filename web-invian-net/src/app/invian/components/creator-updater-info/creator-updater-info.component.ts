import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
    CreatorUpdaterInfo,
    CreatorUpdaterMap,
} from '@invian/components/creator-updater-info/creator-updater-info.model';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { User } from '@modules/admin/settings/users/users/users.model';
import { UsersService } from '@modules/admin/settings/users/users/users.service';
import { TranslateModule } from '@ngx-translate/core';
import { isEqual } from 'date-fns';
import { cloneDeep, uniq } from 'lodash-es';

@Component({
    selector: 'invian-creator-updater-info',
    templateUrl: './creator-updater-info.component.html',
    imports: [MatTooltipModule, TranslateModule, InvianDatesPipe, InvianMediaFilesComponent, InvianTimeAgoPipe],
})
export class InvianCreatorUpdaterInfoComponent implements OnChanges {
    @Input() creatorUpdater: CreatorUpdaterMap | null = null;

    public loading = false;

    /**
     * Contructor
     */
    constructor(private userService: UsersService) {}

    ngOnChanges(changes: SimpleChanges) {
        if (changes['creatorUpdater']?.currentValue) {
            this.loading = true;
            this.initUserList(changes['creatorUpdater']?.currentValue);
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initUserList(creatorUpdaterMap: CreatorUpdaterMap) {
        const idUsers = [
            creatorUpdaterMap.creator.id,
            creatorUpdaterMap.updater?.id,
            creatorUpdaterMap.last_password_reset?.id,
        ];

        if (!creatorUpdaterMap.creator.id) {
            creatorUpdaterMap.creator = this.setDefaultUser(creatorUpdaterMap.creator);
        }

        if (!creatorUpdaterMap.updater!.id) {
            creatorUpdaterMap.updater = this.setDefaultUser(creatorUpdaterMap.updater!);
        }

        if (creatorUpdaterMap.last_password_reset && !creatorUpdaterMap.last_password_reset.id) {
            creatorUpdaterMap.last_password_reset = this.setDefaultUser(creatorUpdaterMap.last_password_reset);
        }

        const idUsersFiltered = idUsers.filter((id) => id !== null && id !== undefined) as number[];

        if (idUsersFiltered.length === 0) {
            this.loading = false;
            return;
        }

        this.getUsers(uniq(idUsersFiltered), creatorUpdaterMap);
    }

    private getUsers(idUsers: number[], creatorUpdaterMap: CreatorUpdaterMap): void {
        this.userService.getUsers({ users: idUsers }).subscribe((results) => {
            if (!results.data) return;

            results.data.forEach((user: User) => {
                if (!user.user) return;

                if (creatorUpdaterMap.creator.id === user.user.id) {
                    creatorUpdaterMap.creator = {
                        id: user.user.id,
                        name: `${user.name} ${user.lastname}`,
                        date: creatorUpdaterMap.creator.date,
                        avatar_url: user.avatar_url,
                    };
                }

                if (creatorUpdaterMap.updater!.id === user.user.id) {
                    creatorUpdaterMap.updater = {
                        id: user.user.id,
                        name: `${user.name} ${user.lastname}`,
                        date: creatorUpdaterMap.updater!.date,
                        avatar_url: user.avatar_url,
                    };
                }

                if (creatorUpdaterMap.last_password_reset?.id === user.user.id) {
                    creatorUpdaterMap.last_password_reset = {
                        id: user.user.id ?? null,
                        name: `${user.name} ${user.lastname}`,
                        date: creatorUpdaterMap.last_password_reset?.date,
                        avatar_url: user.avatar_url,
                    };
                }
            });

            if (!creatorUpdaterMap.creator.name) {
                creatorUpdaterMap.creator = this.setDeletedUser(creatorUpdaterMap.creator);
            }

            if (isEqual(new Date(creatorUpdaterMap.creator.date!), new Date(creatorUpdaterMap.updater!.date!))) {
                creatorUpdaterMap.updater = undefined;
            }

            if (creatorUpdaterMap.updater && !creatorUpdaterMap.updater.name) {
                creatorUpdaterMap.updater = this.setDeletedUser(creatorUpdaterMap.updater);
            }

            if (creatorUpdaterMap.last_password_reset && !creatorUpdaterMap.last_password_reset?.name) {
                creatorUpdaterMap.last_password_reset = this.setDeletedUser(creatorUpdaterMap.last_password_reset);
            }

            this.creatorUpdater = cloneDeep(creatorUpdaterMap);

            this.loading = false;
        });
    }

    private setDefaultUser(info: CreatorUpdaterInfo): CreatorUpdaterInfo {
        return {
            id: 0,
            name: 'Invian',
            date: info.date,
            avatar_url: '/invian-sources/images/profile.png',
        };
    }

    private setDeletedUser(info: CreatorUpdaterInfo): CreatorUpdaterInfo {
        return {
            id: -1,
            name: '',
            date: info.date,
            avatar_url: 'no_image/no_image_xs.png',
        };
    }
}
