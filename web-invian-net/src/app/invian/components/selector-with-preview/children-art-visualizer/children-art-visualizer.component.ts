import { NgClass } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { DomSanitizer } from '@angular/platform-browser';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { ImageSizes, Images } from '@invian/pipes/images/images.models';
import { OpportunitiesArtsService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/arts/opportunities-arts.service';
import { ChildrenArt } from '@modules/admin/cms/arts/arts.model';
import { ArtsService } from '@modules/admin/cms/arts/arts.service';
import { OpportunitiesArtsService as OpportunitiesArtsNucService } from '@modules/nucleooh/opportunities/opportunities-elements/arts/opportunities-arts.service';
import { TranslateModule } from '@ngx-translate/core';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { get, set } from 'lodash-es';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'invian-children-art-visualizer',
    templateUrl: './children-art-visualizer.component.html',
    imports: [NgClass, MatButtonModule, MatIconModule, MatProgressSpinnerModule, TranslateModule],
})
export class ChildrenArtVisualizerComponent implements OnChanges {
    protected childrenArts: ChildrenArt[] = [];
    protected fileTypes = FileTypes;

    @Input() parentArtId?: number;
    @Input() artServiceType: 'art' | 'nucleooh_art' | 'temporary_v2' | 'nucleooh_temporary_v2' = 'art';
    @Input() childrenArtsSaved?: ChildrenArt[];

    @Output() childrenArtLoaded = new EventEmitter<ChildrenArt[]>();

    public currentArtIndex = 0;
    public loading = false;

    /**
     * Constructor
     */
    constructor(
        private artService: ArtsService,
        private domSanitizer: DomSanitizer,
        private opportunityArtsService: OpportunitiesArtsService,
        private opportunityArtsNucService: OpportunitiesArtsNucService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['parentArtId']?.currentValue && !this.childrenArtsSaved) {
            this.loading = true;

            this.getChildrenArts(changes['parentArtId']?.currentValue).subscribe({
                next: (childrenArts) => {
                    this.childrenArts = childrenArts;
                    this.childrenArtLoaded.emit(childrenArts);
                    this.loading = false;
                },
                error: () => {
                    this.loading = false;
                },
            });
        }

        if (changes['childrenArtsSaved']?.currentValue) {
            this.childrenArts = changes['childrenArtsSaved'].currentValue;
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getChildrenArts(parentArtId: number): Observable<ChildrenArt[]> {
        const params: QueryParams = {
            sort: { position: SortDirection.ASC },
            parent_arts: parentArtId,
        };

        if (this.artServiceType === 'art' || this.artServiceType === 'nucleooh_art') {
            params['parent_arts'] = parentArtId;
        } else {
            params['parent_arts_temporary'] = [parentArtId];
        }

        return this.getArtsObservable(params);
    }

    private transformArtResponse(arts: ChildrenArt[]): ChildrenArt[] {
        return arts.map((art) => {
            switch (art.art.type) {
                case FileTypes.image:
                    set(art, 'art.path', BaseUrl.format(Images.resize(get(art, 'art.path'), ImageSizes.m)));
                    break;

                case FileTypes.video:
                    set(art, 'art.path', BaseUrl.format(get(art, 'art.path')));
                    break;

                case FileTypes.html:
                    set(
                        art,
                        'art.path',
                        this.domSanitizer.bypassSecurityTrustResourceUrl(BaseUrl.format(get(art, 'art.path')))
                    );
                    break;
            }

            return art;
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public nextArt(): void {
        if (this.currentArtIndex === this.childrenArts.length - 1) return;
        this.currentArtIndex = this.currentArtIndex + 1;
    }

    public previousArt(): void {
        if (this.currentArtIndex === 0) return;
        this.currentArtIndex = this.currentArtIndex - 1;
    }

    public selectArt(index: number): void {
        this.currentArtIndex = index;
    }

    public getArtsObservable(params?: QueryParams): Observable<ChildrenArt[]> {
        switch (this.artServiceType) {
            case 'art':
                return this.artService.getGroupedArts(params).pipe(
                    map((obj) => {
                        return obj.data;
                    }),
                    map((arts) => this.transformArtResponse(arts))
                );

            case 'temporary_v2':
                return this.opportunityArtsService.getTemporaryGroupedArts(params).pipe(
                    map((obj) => {
                        return obj.data.map((item) => {
                            return {
                                ...item,
                                art: item.art_temporary,
                                parent: item.parent_temporary,
                            };
                        });
                    }),
                    map((arts) => this.transformArtResponse(arts))
                );

            case 'nucleooh_temporary_v2':
                return this.opportunityArtsNucService.getTemporaryGroupedArts(params).pipe(
                    map((obj) => {
                        return obj.data.map((item) => {
                            return {
                                ...item,
                                art: item.art_temporary,
                                parent: item.parent_temporary,
                            };
                        });
                    }),
                    map((arts) => this.transformArtResponse(arts))
                );
            case 'nucleooh_art':
                return this.artService.getNucleoohFilesArts(params).pipe(
                    map((obj) => {
                        return obj.data;
                    }),
                    map((arts) => this.transformArtResponse(arts))
                );
        }
    }
}
