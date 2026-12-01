import { Component, computed, inject, OnInit } from '@angular/core';
import { buildPermissionMatrix } from '../../models/permission-matrix';
import { RolesFacade } from '../../state/roles.facade';

@Component({
  selector: 'lw-roles-list',
  styleUrl: './roles-list.scss',
  templateUrl: './roles-list.html',
})
export class RolesList implements OnInit {
  protected readonly vm = inject(RolesFacade);
  /** Tableau permissions × rôles (maquette Figma « roles et permissions »). */
  protected readonly matrix = computed(() =>
    buildPermissionMatrix(this.vm.roles(), this.vm.permissions()),
  );

  ngOnInit(): void {
    void this.vm.load();
  }
}
