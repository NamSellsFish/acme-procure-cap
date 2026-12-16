import UIComponent from "sap/ui/core/UIComponent";

/**
 * Root UI5 component for the ACME Procurement Orders application.
 *
 * @namespace acme.procure.orders
 */
export default class Component extends UIComponent {
  public static metadata = {
    manifest: "json",
    interfaces: ["sap.ui.core.IAsyncContentCreation"]
  };

  /**
   * Initializes the component and starts the SAPUI5 router.
   */
  public override init(): void {
    super.init();
    this.getRouter().initialize();
  }
}
