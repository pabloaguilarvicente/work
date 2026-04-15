import { Component } from '@angular/core';
import { AppsLinksComponent } from '@modules/pages/home/apps-links/apps-links.component';
import { RoadmapComponent } from '@modules/pages/home/roadmap/roadmap.component';

@Component({
    selector: 'app-home',
    templateUrl: './home.component.html',
    imports: [AppsLinksComponent, RoadmapComponent],
})
export class LandingHomeComponent {}
