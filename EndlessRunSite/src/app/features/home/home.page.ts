import { Component } from '@angular/core';
import { Characters } from './characters/characters';
import { Contact } from './contact/contact';
import { Finale } from './finale/finale';
import { Practice } from './practice/practice';
import { Ranking } from './ranking/ranking';
import { Stage } from './stage/stage';
import { Team } from './team/team';

@Component({
  selector: 'app-home-page',
  imports: [Stage, Characters, Practice, Ranking, Team, Contact, Finale],
  template: `
    <app-stage />
    <app-characters />
    <app-practice />
    <app-ranking />
    <app-team />
    <app-contact />
    <app-finale />
  `,
})
export class HomePage {}
