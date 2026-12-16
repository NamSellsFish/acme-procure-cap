import MessageToast from "sap/m/MessageToast";
import type { Button$PressEvent } from "sap/m/Button";
import type { ListBase$SelectionChangeEvent } from "sap/m/ListBase";
import BaseController from "./BaseController";

/**
 * Controller for the SupplierList view displaying active procurement suppliers.
 * Pending full TypeScript modernization in Wave Step 5 (Issue #315).
 *
 * @namespace acme.procure.orders.controller
 */
export default class SupplierList extends BaseController {
  /**
   * Initializes the supplier list controller.
   */
  public override onInit(): void {
    // Keep lifecycle hook ready for route pattern matching
  }

  /**
   * Handles row selection changes in the supplier table.
   * Uses ListBase$SelectionChangeEvent, inherited by sap.m.Table.
   *
   * @param event UI5 selectionChange event payload
   */
  public onSupplierSelectionChange(event: ListBase$SelectionChangeEvent): void {
    // Capture selected row context for downstream inspection
    const selectedItem = event.getParameter("listItem");
    if (selectedItem) {
      const supplierName = selectedItem.getBindingContext()?.getProperty("name");
      if (supplierName) {
        MessageToast.show(String(supplierName));
      }
    }
  }

  /**
   * Inspects the currently selected supplier in the supplier table.
   * TODO(ts-wave): Replace `as any` control cast with `import Table from "sap/m/Table"`.
   *
   * @param _event Button press event
   */
  public onInspectSupplier(_event: Button$PressEvent): void {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const table = this.byId("supplierTable") as any;
    const selectedItem = table?.getSelectedItem?.();
    if (!selectedItem) {
      MessageToast.show("Select a supplier row first.");
      return;
    }
    const name = selectedItem.getBindingContext()?.getProperty("name");
    MessageToast.show(`Selected supplier: ${String(name ?? "")}`);
  }

  /**
   * Navigates to the ApprovalHistory view.
   */
  public onNavigateApprovals(): void {
    this.getRouter().navTo("RouteApprovalHistory");
  }
}
