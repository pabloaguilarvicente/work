import { NgClass } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { RoadmapItem } from '@modules/pages/home/roadmap/roadmap.model';
import { RoadmapService } from '@modules/pages/home/roadmap/roadmap.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'app-roadmap',
    templateUrl: './roadmap.component.html',
    imports: [NgClass, MatIconModule, TranslateModule, InvianDatesPipe],
})
export class RoadmapComponent implements OnInit {
    public roadmap: RoadmapItem[] = [];
    public isLoading = true;

    /**
     * constructor
     */
    constructor(private roadmapService: RoadmapService) {}

    ngOnInit(): void {
        this.getRoadmap();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get roadmap
     */
    private getRoadmap(): void {
        const params = {
            sort: { ['id']: SortDirection.DESC },
            offset: 1,
            limit: 20,
        };
        this.roadmapService.getRoadmap(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.roadmap = response.data;
                }

                this.isLoading = false;
            },
            error: () => {
                this.isLoading = false;
            },
        });
    }
}
