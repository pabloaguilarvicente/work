/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { DateFormat } from '@invian/pipes/dates/dates.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { CampaignArt } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.model';
import { CampaignsArtsService } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.service';
import { CampaignsFacesService } from '@modules/admin/cms/campaigns/campaigns-elements/faces/campaigns-faces.service';
import { CampaignFace } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { Playlist } from '@modules/admin/cms/playlist/playlist.model';
import { PlaylistService } from '@modules/admin/cms/playlist/playlist.service';
import { SortDirection } from '@shared/models/query-params';
import { chunk, map as mapLodash, padStart } from 'lodash-es';
import { Observable, catchError, concat, concatMap, map, tap } from 'rxjs';

interface Report {
    date: string;
    licence: number;
    arts: ReportArt[];
}

interface ReportArt {
    media_id: string;
    art_id?: number;
    reproductions: number;
}

@Component({
    selector: 'app-temporary-report',
    templateUrl: './temporary-report.component.html',
    imports: [InvianNumbersPipe],
})
export class PlaylistTemporaryReportComponent implements OnInit {
    public formGroup = new FormGroup({
        campaign_id: new FormControl<number | null>(97444),
        dates: new FormControl<string[]>([
            // '2025-02-05',
            // '2025-02-06',
            // '2025-02-07',
            // '2025-02-08',
            // '2025-02-09',
            // '2025-02-10',
            // '2025-02-11',
            // '2025-02-12',
            // '2025-02-13',
            // '2025-02-14',
            // '2025-02-15',
            // '2025-02-16',
            // '2025-02-17',
            // '2025-02-18',
            // '2025-02-19',
            // '2025-02-20',
            // '2025-02-21',
            // '2025-02-22',
            // '2025-02-23',
            // '2025-02-24',
            // '2025-02-25',
            // '2025-02-26',
            // '2025-02-27',
            // '2025-02-28',
            // '2025-03-01',
            // '2025-03-02',
            // '2025-03-03',
            // '2025-03-04',
            // '2025-03-05',
            // '2025-03-06',
            // '2025-03-07',
            // '2025-03-08',
            // '2025-03-09',
            // '2025-03-10',
            // '2025-03-11',
            // '2025-03-12',
            // '2025-03-13',
            // '2025-03-14',
            // '2025-03-15',
            // '2025-03-16',
            // '2025-03-17',
        ]),
        licences: new FormControl<number[]>([
            // 63441, 63442, 63432, 63437, 63436, 63440, 63439, 63443, 63430, 63434, 63438, 63433, 63435, 63414, 63431,
            // 63427, 63428, 63411, 63415, 63426, 63429, 63412, 63425, 63413,
        ]),
    });

    public report: Report[] = [];

    public loading = false;

    public artsMediaId = new Map<string, CampaignArt>();
    public artsId = new Map<number, CampaignArt>();

    public licences = new Map<number, CampaignFace>();

    /**
     * Constructor
     */
    constructor(
        private campaignsService: CampaignsService,
        private playlistService: PlaylistService,
        private campaignsArtsService: CampaignsArtsService,
        private campaignFaceService: CampaignsFacesService
    ) {}

    ngOnInit(): void {
        this.getCampaignsArts();
    }

    private campaign(): void {
        if (!this.formGroup.controls['campaign_id'].value) return;

        this.loading = true;

        this.campaignsService.find(this.formGroup.controls['campaign_id'].value).subscribe({
            next: (response) => {
                console.log(response);
            },
        });
    }

    private getCampaignsArts(): void {
        if (!this.formGroup.controls['campaign_id'].value) return;

        this.loading = true;

        const params = {
            fields: [],
            sort: { id: SortDirection.ASC },
            paginate: false,
            campaigns: this.formGroup.controls['campaign_id'].value,
        };

        this.campaignsArtsService.get(params).subscribe({
            next: (response) => {
                response.data.forEach((item: CampaignArt) => {
                    if (item.art.media_id) {
                        this.artsMediaId.set(item.art.media_id, item);
                    }

                    if (item.art.id) {
                        this.artsId.set(item.art.id, item);
                    }
                });

                this.getCampaignsUnitsFaces();
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private getCampaignsUnitsFaces(): void {
        if (!this.formGroup.controls['campaign_id'].value) return;

        this.loading = true;

        const params = {
            fields: [],
            sort: { id: SortDirection.DESC },
            paginate: false,
            campaigns: this.formGroup.controls['campaign_id'].value,
        };

        this.campaignFaceService.getCampaignsUnitsFaces(params).subscribe({
            next: (response) => {
                response.data.forEach((item: CampaignFace) => {
                    this.licences.set(item.face.id, item);
                });

                this.getPlaylog();
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private getPlaylog(): void {
        // Array of requests
        const observables: Observable<any>[] = [];

        const dates = this.formGroup.get('dates')?.value;
        const licences = this.formGroup.get('licences')?.value;

        licences?.forEach((licence: number) => {
            dates?.forEach((date: string) => {
                this.report.push({
                    date: date,
                    licence: licence,
                    arts: [],
                });

                for (let hour = 0; hour <= 23; hour++) {
                    observables.push(
                        this.playlistService
                            .getPlaylog(
                                new Date(date + DateFormat.START_HOUR),
                                licence,
                                padStart(hour.toString(), 2, '0')
                            )
                            .pipe(
                                concatMap((response) => this.readFile(response.body as Blob)),
                                map((result) => this.parseStringToPlaylist(result)),
                                tap((result) => {
                                    const report = this.report.find(
                                        (report) => report.date === date && report.licence === licence
                                    );

                                    if (!report) return;

                                    result.forEach((playlist) => {
                                        const art = report.arts.find((art) => art.media_id === playlist.media_id);

                                        if (art) {
                                            art.reproductions++;
                                        } else {
                                            report.arts.push({
                                                media_id: playlist.media_id,
                                                reproductions: 1,
                                            });
                                        }
                                    });
                                }),
                                catchError(() => [])
                            )
                    );
                }
            });
        });

        // Concat all the requests and subscribe to it
        concat(...observables).subscribe({
            complete: () => {
                this.loading = false;
            },
        });
    }

    private readFile(file: Blob): Observable<string> {
        return new Observable((observer) => {
            const reader = new FileReader();
            reader.readAsText(file);
            reader.onload = () => {
                observer.next(reader.result as string);
                observer.complete();
            };
        });
    }

    /**
     * Converts the character to FileTypes
     * @param character : string - Character to be converted to FileTypes
     * @returns : FileTypes - FileTypes
     */
    private parseCharacterToFileType(character: 'v' | 'i' | 'h'): FileTypes {
        switch (character) {
            case 'v':
                return FileTypes.video;
            case 'i':
                return FileTypes.image;
            case 'h':
                return FileTypes.html;
            default:
                return FileTypes.image;
        }
    }

    /**
     * Converts the character to DistributionType
     * @param character : string - Character to be converted to DistributionType
     * @returns : string - DistributionType
     */
    private parseCharacterToDistributionType(character: string): string | null {
        switch (character) {
            case 'd':
                return 'deletable';
            case 'i':
                return 'immutable';
            case 'e':
                return 'editable';
            default:
                return null;
        }
    }

    /**
     * Converts the playlist string to an array of Playlist
     * @param playlist : string - Playlist in string format
     * @returns  Playlist[] - Array of Playlist
     */
    private parseStringToPlaylist(playlist: string): Playlist[] {
        if (playlist.trim().length === 0) return [];

        const lines = playlist
            .split('\n')
            .map((line) => line.trim())
            .filter((line) => line.length > 0);

        if (lines.length === 0) return [];

        const isHeaderPresent = new RegExp(/^[a-zA-Z_]+(,[a-zA-Z_]+)*$/).test(lines[0]);

        let headers: string[] = [];
        let dataLines = lines;

        if (isHeaderPresent) {
            headers = lines[0].split(',');
            dataLines = lines.slice(1);
        }

        const parsedPlaylist: Playlist[] = [];

        dataLines.forEach((line) => {
            const values = line.split(',');
            const dataMap: Record<string, string> = {};

            if (isHeaderPresent) {
                headers.forEach((key, index) => {
                    dataMap[key] = values[index] || '';
                });
            } else {
                [
                    dataMap['media_id'],
                    dataMap['art_type'],
                    dataMap['duration'],
                    dataMap['start_time'],
                    dataMap['auto_adjust'],
                    dataMap['distribution_type'],
                    dataMap['is_default_art'],
                    dataMap['loop_index'],
                    dataMap['campaign_id'],
                ] = values;
            }

            if (
                !dataMap['media_id'] ||
                (!dataMap['art_type'] && !dataMap['format']) ||
                !dataMap['duration'] ||
                (!dataMap['start_time'] && !dataMap['time_start']) ||
                !dataMap['distribution_type'] ||
                !dataMap['is_default_art']
            ) {
                return;
            }

            parsedPlaylist.push({
                art_id: dataMap['art_id'] && dataMap['art_id'] !== '0' ? parseInt(dataMap['art_id']) : null,
                media_id: dataMap['media_id'],
                art_type: dataMap['art_type']
                    ? this.parseCharacterToFileType(dataMap['art_type'] as 'v' | 'i' | 'h')
                    : this.parseCharacterToFileType(dataMap['format'] as 'v' | 'i' | 'h'),
                duration: parseInt(dataMap['duration']),
                start_time: dataMap['start_time']
                    ? mapLodash(chunk(dataMap['start_time'].split(''), 2), (value) => value.join('')).join(':')
                    : mapLodash(chunk(dataMap['time_start'].split(''), 2), (value) => value.join('')).join(':'),
                auto_adjust: dataMap['auto_adjust']
                    ? dataMap['auto_adjust'] === '1' || dataMap['auto_adjust'] === 'True'
                    : dataMap['autoadjust']
                      ? dataMap['autoadjust'] === '1' || dataMap['autoadjust'] === 'True'
                      : true,
                distribution_type: this.parseCharacterToDistributionType(dataMap['distribution_type']),
                is_default_art: dataMap['is_default_art'] === '1' || dataMap['is_default_art'] === 'True',
                campaign_id:
                    dataMap['campaign_id'] && dataMap['campaign_id'] !== '0' ? parseInt(dataMap['campaign_id']) : null,
                third_party_id:
                    dataMap['third_party_id'] && dataMap['third_party_id'] !== '0'
                        ? parseInt(dataMap['third_party_id'])
                        : null,
                reproduced: false,
                programmed: false,
                monetization: null,
            });
        });

        return parsedPlaylist;
    }
}
