import { existsSync } from "node:fs";
import { join } from "node:path";
import cds from "@sap/cds";
import { PurchaseOrder, ApprovalHistory } from "#cds-models/OrderService";
import { validateApprovalThreshold } from "./lib/approval-validator";

type RiskHandlerFn = (
  this: cds.ApplicationService,
  srv: cds.ApplicationService
) => void | Promise<void>;

interface RiskHandlerModule {
  default?: RiskHandlerFn;
  registerRiskHandlers?: RiskHandlerFn;
  registerSupplierRiskHandlers?: RiskHandlerFn;
}

/**
 * OData V4 service implementation for ACME procurement orders and approvals.
 */
export class OrderService extends cds.ApplicationService {
  async init(): Promise<void> {
    this.on(PurchaseOrder.actions.approveOrder, PurchaseOrder.name, async (req) => {
      const orderId = (req.params[0] as { ID?: string } | undefined)?.ID;
      if (!orderId) {
        req.reject(400, "PurchaseOrder ID parameter is required.");
        return;
      }

      const order = await SELECT.one.from(PurchaseOrder).where({ ID: orderId });
      if (!order) {
        req.reject(404, `PurchaseOrder '${orderId}' was not found.`);
        return;
      }

      const amount = Number(order.totalAmount ?? 0);
      const currency = order.currency ?? "EUR";
      const check = validateApprovalThreshold(amount, currency);
      if (!check.allowed) {
        req.reject(400, check.reason ?? "Approval threshold exceeded.");
        return;
      }

      const now = new Date().toISOString();
      const approver = req.user?.id || "anonymous";
      const comment = req.data.comment ?? "Approved via OrderService";

      await UPDATE(PurchaseOrder)
        .set({
          status: "APPROVED",
          approvedBy: approver,
          approvedAt: now
        })
        .where({ ID: orderId });

      await INSERT.into(ApprovalHistory).entries({
        ID: cds.utils.uuid(),
        order_ID: orderId,
        approver,
        decision: "APPROVED",
        comment,
        decidedAt: now
      });

      const updated = await SELECT.one.from(PurchaseOrder).where({ ID: orderId });
      if (!updated) {
        req.reject(404, `PurchaseOrder '${orderId}' was not found after approval.`);
        return;
      }
      return updated;
    });

    const riskTsPath = join(__dirname, "risk-service.ts");
    const riskJsPath = join(__dirname, "risk-service.js");
    if (existsSync(riskTsPath) || existsSync(riskJsPath)) {
      const riskModulePath = existsSync(riskTsPath) ? riskTsPath : riskJsPath;
      const riskModule = require(riskModulePath) as RiskHandlerModule;
      const register =
        riskModule.registerRiskHandlers ??
        riskModule.registerSupplierRiskHandlers ??
        riskModule.default;
      if (typeof register === "function") {
        await register.call(this, this);
      }
    }

    await super.init();
  }
}

export default OrderService;
