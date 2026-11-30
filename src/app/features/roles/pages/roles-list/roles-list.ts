import { Component, inject, OnInit } from '@angular/core';
import { RolesFacade } from '../../state/roles.facade';

@Component({
  selector: 'lw-roles-list',
  styleUrl: './roles-list.scss',
  templateUrl: './roles-list.html',
})
export class RolesList implements OnInit {
  protected readonly vm = inject(RolesFacade);

  ngOnInit(): void {
    void this.vm.load();
  }
}
