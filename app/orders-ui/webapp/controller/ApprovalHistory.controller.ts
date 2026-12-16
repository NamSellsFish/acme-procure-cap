import BaseController from "./BaseController";

/**
 * Controller for the ApprovalHistory view listing purchase order approval decisions.
 * Pending full TypeScript modernization in Wave Step 6 (Issue #315).
 *
 * @namespace acme.procure.orders.controller
 */
export default class ApprovalHistory extends BaseController {
  /**
   * Initializes the approval history controller.
   */
  public override onInit(): void {
    // Reserved for OData filter binding initialization
  }

  /**
   * Navigates back to the SupplierList view.
   * TODO(ts-wave): Type event parameter with NavButton$PressEvent if bound directly.
   *
   * @param _event Optional navigation event
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  public onNavBack(_event?: any): void {
    // Return to primary supplier list route
    this.getRouter().navTo("RouteSupplierList");
  }
}
