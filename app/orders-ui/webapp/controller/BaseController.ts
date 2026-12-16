import Controller from "sap/ui/core/mvc/Controller";
import Router from "sap/ui/core/routing/Router";
import Model from "sap/ui/model/Model";
import ResourceModel from "sap/ui/model/resource/ResourceModel";
import ResourceBundle from "sap/base/i18n/ResourceBundle";
import AppComponent from "../Component";

/**
 * Shared base controller providing typed access to the owner component, router, and models.
 *
 * @namespace acme.procure.orders.controller
 */
export default class BaseController extends Controller {
  /**
   * Returns the strongly typed root AppComponent instance.
   */
  public override getOwnerComponent(): AppComponent {
    return super.getOwnerComponent() as AppComponent;
  }

  /**
   * Returns the application router configured in manifest.json.
   */
  public getRouter(): Router {
    return this.getOwnerComponent().getRouter();
  }

  /**
   * Returns a named or default model attached to the current view or component.
   */
  public getModel(name?: string): Model | undefined {
    return this.getView()?.getModel(name) ?? this.getOwnerComponent().getModel(name);
  }

  /**
   * Resolves the ResourceBundle from the i18n ResourceModel.
   */
  public async getResourceBundle(): Promise<ResourceBundle | undefined> {
    const model = this.getOwnerComponent().getModel("i18n") as ResourceModel | undefined;
    if (!model) {
      return undefined;
    }
    return model.getResourceBundle();
  }
}
